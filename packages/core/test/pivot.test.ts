import { describe, expect, it } from "vitest";
import { collapsePivotPinning, expandPivotPinning, pivotData } from "../src/utils/pivot";
import type { ColumnDef } from "../src/types/column";

const data = [
    { region: "East", year: 2025, sales: 10, units: 1, meta: { q: "Q1" } },
    { region: "East", year: 2024, sales: 5, units: 2, meta: { q: "Q2" } },
    { region: "East", year: 2025, sales: 20, units: 3, meta: { q: "Q1" } },
    { region: "West", year: 2024, sales: "n/a", units: 4, meta: undefined },
];

const columns: ColumnDef<any, any>[] = [
    { accessorKey: "region", header: "Region", pin: "left" },
    { accessorKey: "year", header: "Year", pivot: true },
    { accessorKey: "sales", header: "Sales", aggFunc: "sum", pin: "right" },
];

const id = (...path: string[]) => `pivot:${JSON.stringify(path)}`;

describe("pivotData", () => {
    it("turns pivot key values into sorted columns and aggregates per row group", () => {
        const result = pivotData(data, columns, ["region"], { pivotMode: true });

        expect(result.columns.map((column) => column.id)).toEqual([
            "region",
            id("2024", "sales"),
            id("2025", "sales"),
        ]);
        expect(result.columns.map((column) => column.header)).toEqual(["Region", "2024 · Sales", "2025 · Sales"]);
        expect(result.rows).toEqual([
            { region: "East", [id("2024", "sales")]: 5, [id("2025", "sales")]: 30 },
            { region: "West", [id("2024", "sales")]: 0, [id("2025", "sales")]: null },
        ]);
        expect((result.columns[0] as any).accessorFn(result.rows[0])).toBe("East");
        expect((result.columns[2] as any).accessorFn(result.rows[0])).toBe(30);
    });

    it("keeps row column pins, passes value pins to generated columns and stays read-only", () => {
        const result = pivotData(data, columns, ["region"], { pivotMode: true });

        expect(result.columns.map((column) => column.pin)).toEqual(["left", "right", "right"]);
        expect(result.columns.every((column) => column.enableEditing === false)).toBe(true);
        expect(result.sources.get("sales")).toEqual([id("2024", "sales"), id("2025", "sales")]);
    });

    it("supports every aggregation, custom functions, dot paths and accessorFn", () => {
        const cols: ColumnDef<any, any>[] = [
            { accessorKey: "meta.q", id: "q", header: "Quarter" },
            { accessorKey: "units", id: "avg", aggFunc: "avg" },
            { accessorKey: "units", id: "count", aggFunc: "count" },
            { accessorKey: "units", id: "min", aggregationFn: "min" },
            { accessorKey: "units", id: "max", aggregationFn: "max" },
            { accessorKey: "units", id: "custom", aggFunc: (values: any[]) => values.join("+") },
            { accessorFn: (row: any) => row.units * 10, id: "fn", aggregationFn: (values: any[]) => values.length },
            // TanStack-style (columnId, leafRows) callbacks cannot run outside a table: fall back to sum.
            { accessorKey: "units", id: "legacy", aggregationFn: ((_id: string, _rows: unknown) => 99) as any },
            { accessorKey: "sales", id: "none", aggFunc: "avg" },
        ];
        const result = pivotData(data, cols, ["q"], {
            pivotMode: true,
            valueCols: ["avg", "count", "min", "max", "custom", "fn", "legacy", "none", "missing"],
        });

        const value = (row: number, column: string) => result.rows[row][id(column)];
        expect(result.rows.map((row) => row.q)).toEqual(["Q1", "Q2", undefined]);
        expect(["avg", "count", "min", "max", "custom", "fn", "legacy"].map((c) => value(0, c))).toEqual([
            2, 2, 1, 3, "1+3", 2, 4,
        ]);
        expect(value(2, "none")).toBeNull();
        expect(result.columns.map((column) => column.header)).toContain("avg");
    });

    it("honors explicit pivotKeys, skips enablePivot: false and keys that are also row groups", () => {
        const cols: ColumnDef<any, any>[] = [
            { accessorKey: "region", header: "Region" },
            { accessorKey: "year", header: "Year", enablePivot: false },
            { accessorKey: "units", header: () => "Units", aggFunc: "sum" },
        ];
        const result = pivotData(data, cols, ["region", "missing"], {
            pivotMode: true,
            pivotKeys: ["year", "region"],
        });

        expect(result.columns.map((column) => column.header)).toEqual(["East · units", "West · units"]);
        expect(result.rows).toHaveLength(1);
    });
});

describe("pivot pinning", () => {
    const sources = new Map([["sales", ["a", "b"]]]);

    it("pins every generated column of a pinned value column", () => {
        expect(expandPivotPinning({ left: ["region"], right: ["sales"] }, sources)).toEqual({
            left: ["region"],
            right: ["a", "b"],
        });
        expect(expandPivotPinning({}, sources)).toEqual({ left: [], right: [] });
    });

    it("stores the value column again while all its generated columns share a side", () => {
        expect(collapsePivotPinning({ left: ["a", "region", "b"], right: [] }, sources)).toEqual({
            left: ["sales", "region"],
            right: [],
        });
        expect(collapsePivotPinning({ left: ["a"] }, sources)).toEqual({ left: ["a"], right: [] });
    });
});
