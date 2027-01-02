import type { ColumnPinningState, VisibilityState } from "@tanstack/table-core";
import type { ColumnDef } from "../types/column";
import type { GridPivotConfig } from "../types/pivot";
import { resolveColumnId } from "./column-sizing";

export interface PivotResult {
    columns: ColumnDef<any, any>[];
    rows: Array<Record<string, unknown>>;
    /** Id of each row, built from its dimension values so it survives data changes. */
    rowIds: string[];
    /** Value column id to the ids of the columns generated from it. */
    sources: Map<string, string[]>;
}

const readValue = (column: any, row: any, index: number): unknown =>
    column.accessorFn
        ? column.accessorFn(row, index)
        : String(column.accessorKey)
              .split(".")
              .reduce((value: any, key) => value?.[key], row);

const aggregate = (column: any, values: unknown[]): unknown => {
    // TanStack-style (columnId, leafRows) callbacks need a table, so they are not usable here.
    const { aggregationFn } = column;
    const fallback = typeof aggregationFn === "function" && aggregationFn.length >= 2 ? undefined : aggregationFn;
    const aggFunc = column.aggFunc ?? fallback ?? "sum";
    if (typeof aggFunc === "function") return aggFunc(values);
    if (aggFunc === "count") return values.length;
    const numbers = values.filter((value): value is number => Number.isFinite(value));
    const sum = numbers.reduce((total, value) => total + value, 0);
    if (aggFunc === "sum") return sum;
    if (numbers.length === 0) return null;
    if (aggFunc === "avg") return sum / numbers.length;
    return numbers.reduce((best, value) => (aggFunc === "min" ? Math.min(best, value) : Math.max(best, value)));
};

const headerText = (column: any, id: string): string =>
    typeof column.header === "string" ? column.header : id;

/** Every id the user declared, including columns nested in header groups. */
export function userColumnIds(columns: any[]): Set<string> {
    return new Set(columns.flatMap((c) => [resolveColumnId(c)!, ...userColumnIds(c.columns ?? [])]));
}

/** Keeps the column's look while reading from the flat pivot row. */
const pivotColumn = (column: any, id: string, extra?: object): ColumnDef<any, any> => {
    const { accessorKey: _key, aggregationFn: _aggregation, ...rest } = column;
    return { ...rest, ...extra, id, accessorFn: (row: any) => row[id], enableEditing: false };
};

/**
 * Pivots flat records (RFC-0024): one row per distinct `rowKeys` combination and one column per
 * pivot key path and value column.
 * ponytail: only top-level columns take part and headers are a single level.
 */
export function pivotData(
    data: any[],
    columns: ColumnDef<any, any>[],
    rowKeys: string[],
    config: GridPivotConfig,
): PivotResult {
    const byId = new Map<string, any>(columns.map((column) => [resolveColumnId(column)!, column]));
    const known = (ids: string[]) => ids.filter((id) => byId.has(id));
    const idsWhere = (test: (column: any) => unknown) => [...byId].filter(([, c]) => test(c)).map(([id]) => id);

    const pivotKeys = known(config.pivotKeys ?? idsWhere((c) => c.pivot)).filter(
        (id) => byId.get(id).enablePivot !== false,
    );
    const valueCols = known(config.valueCols ?? idsWhere((c) => c.aggFunc));
    const dimensions = known(rowKeys).filter((id) => !pivotKeys.includes(id));

    const paths = new Map<string, string[]>();
    const groups = new Map<string, { values: unknown[]; cells: Map<string, any[]> }>();
    data.forEach((record, index) => {
        const values = dimensions.map((id) => readValue(byId.get(id), record, index));
        const groupKey = JSON.stringify(values);
        const group = groups.get(groupKey) ?? { values, cells: new Map<string, any[]>() };
        groups.set(groupKey, group);

        const path = pivotKeys.map((id) => String(readValue(byId.get(id), record, index)));
        const pathKey = JSON.stringify(path);
        paths.set(pathKey, path);
        const cell = group.cells.get(pathKey) ?? [];
        cell.push({ record, index });
        group.cells.set(pathKey, cell);
    });

    const taken = userColumnIds(columns);
    /** A generated id must never equal a user column id, so it gains a prefix until it is free. */
    const generatedId = (parts: string[]) => {
        let id = `pivot:${JSON.stringify(parts)}`;
        while (taken.has(id)) id = `pivot:${id}`;
        return id;
    };

    const sortedPaths = [...paths].sort(([, a], [, b]) =>
        a.join("\u0000").localeCompare(b.join("\u0000"), undefined, { numeric: true }),
    );

    const generated = sortedPaths.flatMap(([pathKey, path]) =>
        valueCols.map((valueId) => ({
            id: generatedId([...path, valueId]),
            pathKey,
            path,
            valueId,
        })),
    );

    const rows = [...groups.values()].map(({ values, cells }) => {
        const row: Record<string, unknown> = {};
        dimensions.forEach((id, i) => {
            row[id] = values[i];
        });
        for (const { id, pathKey, valueId } of generated) {
            const column = byId.get(valueId);
            const cell = cells.get(pathKey);
            row[id] = cell
                ? aggregate(column, cell.map(({ record, index }) => readValue(column, record, index)))
                : null;
        }
        return row;
    });

    const sources = new Map<string, string[]>();
    const valueColumns = generated.map(({ id, path, valueId }) => {
        const column = byId.get(valueId);
        sources.set(valueId, [...(sources.get(valueId) ?? []), id]);
        return pivotColumn(column, id, {
            header: [...path, headerText(column, valueId)].join(" · "),
            filterType: column.filterType ?? "number",
        });
    });

    return {
        rowIds: [...groups.keys()].map((key) => `pivot-row:${key}`),
        columns: [...dimensions.map((id) => pivotColumn(byId.get(id), id)), ...valueColumns],
        rows,
        sources,
    };
}

/** A pinned value column pins every column generated from it. */
export function expandPivotPinning(
    pinning: ColumnPinningState,
    sources: Map<string, string[]>,
): ColumnPinningState {
    const expand = (ids: string[] = []) => ids.flatMap((id) => sources.get(id) ?? [id]);
    return { left: expand(pinning.left), right: expand(pinning.right) };
}

/** Inverse of `expandPivotPinning`, so a value column keeps its pin after pivot mode ends. */
export function collapsePivotPinning(
    pinning: ColumnPinningState,
    sources: Map<string, string[]>,
): ColumnPinningState {
    const collapse = (ids: string[] = []) => {
        let result = ids;
        for (const [source, generated] of sources) {
            if (!generated.every((id) => result.includes(id))) continue;
            result = result
                .map((id) => (id === generated[0] ? source : id))
                .filter((id) => !generated.includes(id));
        }
        return result;
    };
    return { left: collapse(pinning.left), right: collapse(pinning.right) };
}

/** Removes pins left on columns generated from `sourceId`, including ones no longer in the result. */
export function dropGeneratedPins(
    pinning: ColumnPinningState,
    sourceId: string,
    userIds: Set<string>,
): ColumnPinningState {
    // Matched as text, not parsed: a user column id may start with "pivot:" too.
    const last = `${JSON.stringify(sourceId)}]`;
    const generatedFromSource = (id: string) => {
        const path = userIds.has(id) ? undefined : /^(?:pivot:)+(\[.*)$/s.exec(id)?.[1];
        return path !== undefined && (path === `[${last}` || path.endsWith(`,${last}`));
    };
    const drop = (ids: string[] = []) => ids.filter((id) => !generatedFromSource(id));
    return { left: drop(pinning.left), right: drop(pinning.right) };
}

/** A hidden value column hides every column generated from it. */
export function expandPivotVisibility(visibility: VisibilityState, sources: Map<string, string[]>): VisibilityState {
    const result = { ...visibility };
    for (const [source, generated] of sources) {
        if (visibility[source] === false) for (const id of generated) result[id] = false;
    }
    return result;
}

/** Inverse of `expandPivotVisibility`: the source is hidden only while all its columns are. */
export function collapsePivotVisibility(visibility: VisibilityState, sources: Map<string, string[]>): VisibilityState {
    const result = { ...visibility };
    for (const [source, generated] of sources) {
        delete result[source];
        if (!generated.every((id) => result[id] === false)) continue;
        for (const id of generated) delete result[id];
        result[source] = false;
    }
    return result;
}
