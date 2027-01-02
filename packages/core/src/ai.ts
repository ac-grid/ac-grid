/**
 * `@ac-grid/core/ai` (RFC-0032): turn a natural-language request into sort and filter suggestions.
 * The host supplies the model call. Nothing here touches the network.
 */
import type { SortingState } from "@tanstack/table-core";
import type { ColumnDef } from "./types/column";
import type { FilterCondition, FilterOperator, GridFilteringConfig } from "./types/filtering";
import type { GridState, GridStatePatch } from "./types/grid-state";
import type { GridPivotConfig } from "./types/pivot";
import { resolveColumnFilter } from "./utils/filter-functions";

/**
 * The part of a grid element the toolkit reads and writes. `createGrid` returns a `GridElement`,
 * which does not declare `columns` or `data`, so both are optional here.
 */
export interface AiGrid {
  columns?: ColumnDef<any, any>[];
  data?: any[];
  sortingConfig?: { enabled?: boolean; multiColumn?: boolean };
  filteringConfig?: GridFilteringConfig;
  pivotConfig?: GridPivotConfig;
  treeData?: boolean;
  getState(): GridState;
  setState(patch: GridStatePatch): void;
}

export interface AiColumn {
  id: string;
  header: string;
  type: "text" | "number" | "date";
  sortable: boolean;
  /** Empty when the column cannot be filtered. */
  operators: FilterOperator[];
}

export interface AiRequest {
  question: string;
  columns: AiColumn[];
  /** `false` allows at most one sort item. */
  multiSort: boolean;
  /** Present only with `includeRowData: true`. */
  rows?: unknown[];
}

/** An omitted field keeps the current state; an empty one clears it. */
export interface AiSuggestion {
  sorting?: SortingState;
  columnFilters?: Record<string, FilterCondition>;
}

/** Calls the host's model. The result is treated as untrusted. */
export type AiProvider = (request: AiRequest) => Promise<unknown>;

const OPERATORS: Record<AiColumn["type"], FilterOperator[]> = {
  text: ["contains", "notContains", "equals", "notEqual", "startsWith", "endsWith", "blank", "notBlank"],
  number: ["equals", "greaterThan", "lessThan", "inRange"],
  date: ["equals", "greaterThan", "lessThan", "inRange"],
};

function describeColumns(grid: AiGrid, columns = grid.columns ?? []): AiColumn[] {
  return columns.flatMap((column): AiColumn[] => {
    const { id, accessorKey, accessorFn, header, columns: children } = column as {
      id?: string;
      accessorKey?: string;
      accessorFn?: unknown;
      header?: unknown;
      columns?: ColumnDef<any, any>[];
    };
    if (children) return describeColumns(grid, children);
    // Same id rule as TanStack. A column without an accessor has nothing to sort or filter.
    const columnId = id ?? accessorKey?.replace(/\./g, "_");
    if (!columnId || (accessorKey === undefined && !accessorFn)) return [];
    const filter = resolveColumnFilter(column);
    const filterable =
      grid.filteringConfig?.enabled !== false &&
      column.enableColumnFilter !== false &&
      !column.filterFn &&
      !filter.component &&
      filter.kind === filter.base;
    return [{
      id: columnId,
      header: typeof header === "string" ? header : columnId,
      type: filter.base,
      sortable: grid.sortingConfig?.enabled !== false && column.enableSorting !== false,
      operators: filterable ? [...OPERATORS[filter.base]] : [],
    }];
  });
}

function fail(reason: string): never {
  throw new Error(`AI suggestion rejected: ${reason}`);
}

/** `keys: null` accepts any key; the caller checks them. */
function asObject(value: unknown, keys: readonly string[] | null, name: string): Record<string, unknown> {
  const prototype = value && typeof value === "object" ? Object.getPrototypeOf(value) : undefined;
  if (prototype !== Object.prototype && prototype !== null) fail(`${name} must be a plain object`);
  const record = value as Record<string, unknown>;
  const unknownKey = keys && Object.keys(record).find((key) => !keys.includes(key));
  if (unknownKey) fail(`unknown key "${unknownKey}" in ${name}`);
  return record;
}

function isValue(type: AiColumn["type"], value: string): boolean {
  if (type === "number") return value.trim() !== "" && Number.isFinite(Number(value));
  if (type === "text") return value !== "";
  const time = /^\d{4}-\d{2}-\d{2}$/.test(value) ? Date.parse(value) : NaN;
  // Round-tripping rejects days that roll over, such as 30 February.
  return !Number.isNaN(time) && new Date(time).toISOString().startsWith(value);
}

function parseCondition(input: unknown, column: AiColumn): FilterCondition {
  const record = asObject(input, ["operator", "value", "valueTo"], `filter "${column.id}"`);
  const { operator: name, value, valueTo } = record;
  const operator = column.operators.find((allowed) => allowed === name);
  if (!operator) fail(`operator "${String(name)}" is not allowed on "${column.id}"`);
  if (typeof value !== "string") fail(`filter "${column.id}" needs a string value`);
  if (operator === "inRange") {
    const to = valueTo === undefined ? "" : valueTo;
    // An empty bound is open, but not both of them.
    const valid = (bound: unknown) => bound === "" || (typeof bound === "string" && isValue(column.type, bound));
    if (typeof to !== "string" || !valid(value) || !valid(to) || (value === "" && to === "")) {
      fail(`invalid range on "${column.id}"`);
    }
    return valueTo === undefined ? { operator, value } : { operator, value, valueTo: to };
  }
  if (valueTo !== undefined) fail(`valueTo is only allowed with inRange on "${column.id}"`);
  if (operator !== "blank" && operator !== "notBlank" && !isValue(column.type, value)) {
    fail(`"${value}" is not a valid ${column.type} for "${column.id}"`);
  }
  return { operator, value };
}

/** Checks the whole response against the grid's current columns and returns a fresh copy. */
function parseSuggestion(grid: AiGrid, input: unknown): AiSuggestion {
  // Pivot mode shows generated columns, so ids cannot be checked against what is on screen.
  if (grid.pivotConfig?.pivotMode && !grid.treeData) fail("the grid is in pivot mode");
  const { sorting, columnFilters } = asObject(input, ["sorting", "columnFilters"], "the response");
  const columns = new Map(describeColumns(grid).map((column) => [column.id, column]));
  const suggestion: AiSuggestion = {};
  if (sorting !== undefined) {
    if (!Array.isArray(sorting)) fail("sorting must be an array");
    const items: SortingState = [];
    const seen = new Set<string>();
    // Read once and check each item as it arrives: a custom iterator can yield more than
    // `length`, or never end. Only unseen sortable ids pass, so reading stops by itself.
    // for...of also visits holes as undefined, which map would skip and keep.
    for (const item of sorting as unknown[]) {
      if (items.length && grid.sortingConfig?.multiColumn === false) fail("only one sort column is allowed");
      const { id, desc } = asObject(item, ["id", "desc"], "a sort item");
      if (typeof id !== "string" || !columns.get(id)?.sortable) fail(`"${String(id)}" is not sortable`);
      if (seen.has(id)) fail(`"${id}" is sorted twice`);
      if (typeof desc !== "boolean") fail(`sort "${id}" needs a boolean desc`);
      seen.add(id);
      items.push({ id, desc });
    }
    suggestion.sorting = items;
  }
  if (columnFilters !== undefined) {
    const entries = Object.entries(asObject(columnFilters, null, "columnFilters"));
    suggestion.columnFilters = Object.fromEntries(entries.map(([id, condition]) => {
      const column = columns.get(id);
      if (!column?.operators.length) fail(`"${id}" is not filterable`);
      return [id, parseCondition(condition, column)];
    }));
  }
  return suggestion;
}

/**
 * Asks the provider for a suggestion and validates it. Does not change the grid.
 * Only the column schema and the question are sent, unless `includeRowData` is set,
 * which sends every field of every row.
 */
export async function askGrid(
  grid: AiGrid,
  question: string,
  provider: AiProvider,
  options: { includeRowData?: boolean } = {},
): Promise<AiSuggestion> {
  const response = await provider({
    question,
    columns: describeColumns(grid),
    multiSort: grid.sortingConfig?.multiColumn !== false,
    ...(options.includeRowData === true && { rows: (grid.data ?? []).map((row) => ({ ...row })) }),
  });
  return parseSuggestion(grid, response);
}

/**
 * Validates again, then applies in one `setState` and returns to the first page.
 * Throws without changing anything if any part is invalid.
 * Like `setState`, it does not call `onSortingChange` or `onFilterChange`.
 */
export function applyGridSuggestion(grid: AiGrid, suggestion: AiSuggestion): void {
  const patch = parseSuggestion(grid, suggestion);
  if (!patch.sorting && !patch.columnFilters) return;
  grid.setState({ ...patch, pagination: { pageIndex: 0, pageSize: grid.getState().pagination.pageSize } });
}
