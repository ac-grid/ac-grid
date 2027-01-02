import type { IServerSideDatasource, IServerSideLoadResult, IServerSideRequest } from "../types/server-side";

export type ServerSideQuery = Omit<IServerSideRequest, "startRow" | "endRow" | "groupKeys">;

export interface ServerSideStoreOptions<TData> {
  datasource: IServerSideDatasource<TData>;
  blockSize: number;
  query: () => ServerSideQuery;
  /** Called after a response has changed the rows. */
  onChange: () => void;
  isGroup?: (row: TData) => boolean;
  getGroupKey?: (row: TData) => string;
}

export interface ServerSideRowInfo {
  id: string;
  depth: number;
  label: string;
  group: boolean;
  expanded: boolean;
  placeholder: boolean;
  failed: boolean;
}

interface Level {
  keys: string[];
  rows: object[];
  requested: Set<number>;
  failed: Set<number>;
  /** Total rows, once the server has told or a short block has shown it. */
  count?: number;
  /** An empty block past the loaded rows: the total is at most its start. */
  atMost?: number;
  loadedEnd: number;
}

interface Slot {
  level: Level;
  index: number;
}

const PLACEHOLDER = Symbol("serverSidePlaceholder");

/** True for the stand-in of a row that has not arrived. */
export function isServerSidePlaceholder(row: unknown): boolean {
  return Boolean((row as { [PLACEHOLDER]?: boolean } | null)?.[PLACEHOLDER]);
}

/**
 * Block cache behind the server-side row model (RFC-0031). Each tree level has its own blocks;
 * `rows()` flattens the open levels, with a placeholder wherever a row has not arrived.
 *
 * ponytail: one array entry per server row and no block eviction, fine to about 100k rows.
 * Beyond that, give the table a window of rows plus an offset.
 */
export class ServerSideStore<TData extends object = object> {
  pivotResultFields?: string[];
  private levels = new Map<string, Level>();
  private readonly open = new Set<string>();
  private generation = 0;
  private pending = 0;
  private flat?: object[];
  private slots: Slot[] = [];
  /** Never cleared: a table built before a response still asks about its own rows. */
  private readonly infos = new WeakMap<object, ServerSideRowInfo>();

  constructor(private readonly options: ServerSideStoreOptions<TData>) {}

  get isInitialLoading(): boolean {
    // A pending request means the root level exists.
    return this.pending > 0 && this.levels.get("[]")!.loadedEnd === 0;
  }

  /** Forgets every block. Open groups stay open and reload when they come into view. */
  reset(): void {
    this.generation += 1;
    this.pending = 0;
    this.levels = new Map();
    this.flat = undefined;
    this.pivotResultFields = undefined;
  }

  rows(): object[] {
    if (this.flat) return this.flat;
    this.flat = [];
    this.slots = [];
    this.append([]);
    return this.flat;
  }

  info(row: object): ServerSideRowInfo | undefined {
    return this.infos.get(row);
  }

  /** Requests the blocks behind the flat rows `first`..`last`, plus one block ahead. */
  load(first: number, last: number): void {
    const rows = this.rows();
    const slots = this.slots;
    const end = Math.min(rows.length - 1, last + this.options.blockSize);
    const root = this.level([]);
    // A page past everything loaded so far, while the total is unknown: ask for it directly.
    // Once such a block has come back empty, walk forward from the loaded rows to find the end.
    if (first >= rows.length && root.count === undefined) {
      const { blockSize } = this.options;
      const from = first < (root.atMost ?? Infinity) ? first : root.loadedEnd;
      this.request(root, Math.floor(from / blockSize));
    }
    for (let i = Math.max(0, first); i <= end; i += 1) {
      const { level, index } = slots[i]!;
      this.request(level, Math.floor(index / this.options.blockSize));
    }
  }

  toggle(row: object): void {
    const index = this.rows().indexOf(row);
    if (index < 0) return;
    const slot = this.slots[index]!;
    const id = JSON.stringify([...slot.level.keys, this.infos.get(row)!.label]);
    if (!this.open.delete(id)) this.open.add(id);
    this.flat = undefined;
  }

  /** Keeps a row edited at flat position `index` until its block is reloaded. */
  replaceRow(index: number, next: object): void {
    this.rows();
    const slot = this.slots[index];
    if (!slot) return;
    slot.level.rows[slot.index] = next;
    this.flat = undefined;
  }

  private level(keys: string[]): Level {
    const id = JSON.stringify(keys);
    let level = this.levels.get(id);
    if (!level) {
      level = { keys, rows: [], requested: new Set(), failed: new Set(), loadedEnd: 0 };
      this.levels.set(id, level);
    }
    return level;
  }

  private append(keys: string[]): void {
    const level = this.level(keys);
    const { isGroup, getGroupKey, blockSize } = this.options;
    // While the total is unknown, one trailing placeholder asks for the next block.
    const length = level.count ?? level.loadedEnd + 1;
    for (let index = 0; index < length; index += 1) {
      const loaded = level.rows[index];
      const failed = !loaded && level.failed.has(Math.floor(index / blockSize));
      const row = loaded ?? { [PLACEHOLDER]: true };
      const data = loaded as (TData & { userId?: unknown; id?: unknown }) | undefined;
      const group = Boolean(data && isGroup?.(data));
      const label = data && getGroupKey ? getGroupKey(data) : "";
      const childKeys = [...keys, label];
      const expanded = group && this.open.has(JSON.stringify(childKeys));
      const own = data?.userId ?? data?.id;
      this.infos.set(row, {
        id: own !== undefined && own !== "" ? String(own) : `ssrm:${JSON.stringify([...keys, index])}`,
        depth: keys.length,
        label,
        group,
        expanded,
        placeholder: !loaded,
        failed,
      });
      this.flat!.push(row);
      this.slots.push({ level, index });
      if (expanded) this.append(childKeys);
    }
  }

  private request(level: Level, block: number): void {
    if (level.requested.has(block)) return;
    level.requested.add(block);
    const { blockSize, datasource, query, onChange } = this.options;
    const startRow = block * blockSize;
    const generation = this.generation;
    let answered = false;
    const settle = (apply: () => void) => {
      if (answered || generation !== this.generation) return;
      answered = true;
      this.pending -= 1;
      apply();
      this.flat = undefined;
      onChange();
    };
    const success = (result: IServerSideLoadResult<TData>) =>
      settle(() => {
        const rows = result.rowData.slice(0, blockSize);
        rows.forEach((row, offset) => {
          level.rows[startRow + offset] = row;
        });
        // An empty block after a gap only bounds the total; any other short block ends the rows.
        const gap = rows.length === 0 && startRow > level.loadedEnd;
        if (gap) level.atMost = Math.min(startRow, level.atMost ?? startRow);
        else level.loadedEnd = Math.max(level.loadedEnd, startRow + rows.length);
        if (result.rowCount !== undefined) level.count = result.rowCount;
        else if (rows.length < blockSize && !gap) level.count = startRow + rows.length;
        if (level.count === undefined && level.loadedEnd >= (level.atMost ?? Infinity)) level.count = level.atMost;
        if (result.pivotResultFields) this.pivotResultFields = result.pivotResultFields;
      });
    const fail = () => settle(() => level.failed.add(block));

    this.pending += 1;
    try {
      datasource.getRows({
        request: { ...query(), startRow, endRow: startRow + blockSize, groupKeys: level.keys },
        success,
        fail,
      });
    } catch (error) {
      console.error("[AC Grid] serverSideDatasource.getRows threw", error);
      fail();
    }
  }
}
