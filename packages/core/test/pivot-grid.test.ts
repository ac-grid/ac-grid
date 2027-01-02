import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import * as exportUtils from "../src/utils/export";
import { createGrid } from "../src/utils/create-grid";
import type { CreateGridOptions } from "../src/utils/create-grid";

beforeAll(async () => {
    await import("../src/components/Grid.wsx");
});

afterEach(() => {
    document.body.innerHTML = "";
    vi.restoreAllMocks();
});

type Sale = { userId?: string; region: string; year: number; sales: number };

const data: Sale[] = [
    { region: "East", year: 2024, sales: 5 },
    { region: "East", year: 2025, sales: 30 },
    { region: "West", year: 2025, sales: 7 },
];

const columns = [
    { accessorKey: "region", header: "Region", pin: "left" as const },
    { accessorKey: "year", header: "Year", pivot: true },
    { accessorKey: "sales", header: "Sales", aggFunc: "sum" as const, pin: "right" as const },
];

const mount = (options: Partial<CreateGridOptions<Sale>> = {}) =>
    createGrid<Sale>({
        data,
        columns,
        pinning: { enabled: true },
        grouping: { enabled: true, initialGrouping: ["region"] },
        pivot: { pivotMode: true },
        container: document.body,
        ...options,
    }) as any;

const headers = (grid: any): string[] => grid.table.getVisibleLeafColumns().map((c: any) => c.columnDef.header);
const values = (grid: any): unknown[][] =>
    grid.table.getRowModel().rows.map((row: any) => row.getVisibleCells().map((cell: any) => cell.getValue()));

const exportCsv = (grid: any): string => {
    const download = vi.spyOn(exportUtils, "downloadFile").mockImplementation(() => {});
    grid.exportToCSV();
    return download.mock.calls.at(-1)![0];
};

describe("Grid pivot mode (RFC-0024)", () => {
    it("renders one row per group and one column per pivot value", () => {
        const grid = mount();

        expect(headers(grid)).toEqual(["Region", "2024 · Sales", "2025 · Sales"]);
        expect(values(grid)).toEqual([
            ["East", 5, 30],
            ["West", null, 7],
        ]);
    });

    it("exports the pivoted result", () => {
        expect(exportCsv(mount())).toBe("Region,2024 · Sales,2025 · Sales\nEast,5,30\nWest,,7");
    });

    it("pins generated columns with their value column and keeps the pin after pivot ends", () => {
        const grid = mount();
        const right = () => grid.table.getRightLeafColumns().map((c: any) => c.columnDef.header);
        expect(right()).toEqual(["2024 · Sales", "2025 · Sales"]);

        const [first] = grid.table.getRightLeafColumns();
        grid.unpinColumn(first.id);
        expect(right()).toEqual(["2025 · Sales"]);
        grid.pinColumn(first.id, "right");
        expect(grid.getPinnedColumns()).toEqual({ left: ["region"], right: ["sales"] });

        grid.table.getColumn(first.id).pin("left");
        grid.table.getColumn(first.id).pin("right");
        expect(grid.getPinnedColumns().right).toEqual(["sales"]);

        grid.pivotConfig = { pivotMode: false };
        expect(right()).toEqual(["Sales"]);
    });

    it("pins and unpins by source column id", () => {
        const grid = mount();
        const sides = () =>
            [grid.table.getLeftLeafColumns(), grid.table.getRightLeafColumns()].map((side: any[]) =>
                side.map((c) => c.columnDef.header),
            );

        grid.pinColumn("sales", "left");
        expect(grid.getPinnedColumns()).toEqual({ left: ["region", "sales"], right: [] });
        expect(sides()).toEqual([["Region", "2024 · Sales", "2025 · Sales"], []]);

        grid.unpinColumn("sales");
        expect(grid.getPinnedColumns()).toEqual({ left: ["region"], right: [] });
        expect(sides()).toEqual([["Region"], []]);
    });

    it("drops leftover generated pins when the source column is repinned", () => {
        const grid = mount();
        const [first] = grid.table.getRightLeafColumns();
        grid.unpinColumn(first.id);

        grid.pinColumn("sales", "left");

        expect(grid.getPinnedColumns()).toEqual({ left: ["region", "sales"], right: [] });
    });

    it.each(["pivot:x", "pivot:[x"])("pins and unpins an ordinary column with the id %s", (id) => {
        const grid = mount({ columns: [{ accessorKey: id, header: "X" }], pivot: { pivotMode: false } });

        grid.pinColumn(id, "left");
        grid.pinColumn(id, "right");
        expect(grid.getPinnedColumns()).toEqual({ left: [], right: [id] });

        grid.unpinColumn(id);
        expect(grid.getPinnedColumns()).toEqual({ left: [], right: [] });
    });

    it("keeps a user column pin whose id equals a generated pivot id", () => {
        const id = 'pivot:["sales"]';
        const grid = mount({ columns: [...columns, { accessorKey: id, header: "X" }] });
        grid.pinColumn(id, "left");

        grid.unpinColumn("sales");

        expect(grid.getPinnedColumns()).toEqual({ left: ["region", id], right: [] });
    });

    it("generates ids that do not collide with user column ids", () => {
        const id = 'pivot:["sales"]';
        // No pivot keys, so the id generated for "sales" would be exactly the user's id.
        const grid = mount({
            columns: [...columns, { accessorKey: id, header: "X" }],
            pivot: { pivotMode: true, pivotKeys: [] },
            grouping: { enabled: true, initialGrouping: [id] },
        });
        const ids = grid.table.getAllLeafColumns().map((c: any) => c.id);
        expect(new Set(ids).size).toBe(ids.length);

        grid.pinColumn(id, "left");
        grid.unpinColumn("sales");

        expect(grid.getPinnedColumns()).toEqual({ left: ["region", id], right: [] });
    });

    it("keeps the selected group selected when data is replaced", () => {
        const grid = mount({ selection: { enabled: true, mode: "single" } });
        grid.selectRow(grid.table.getRowModel().rows[1].id);

        grid.data = [...data].reverse();

        // West moved from row 1 to row 0, so an index-based row id would now select East.
        expect(values(grid).map(([region]) => region)).toEqual(["West", "East"]);

        expect(grid.getSelectedRows().map((row: any) => row.original.region)).toEqual(["West"]);
    });

    it("keeps a hidden value column hidden in the pivot result", () => {
        const grid = mount({ pivot: { pivotMode: false } });
        grid.table.getColumn("sales").toggleVisibility(false);

        grid.pivotConfig = { pivotMode: true };
        expect(headers(grid)).toEqual(["Region"]);

        grid.pivotConfig = { pivotMode: false };
        expect(headers(grid)).toEqual(["Region", "Year"]);
    });

    it("lets one generated column be shown again and hidden as a whole", () => {
        const grid = mount();
        const generated = grid.table.getAllLeafColumns().filter((c: any) => c.id.startsWith("pivot:"));
        const toggle = (index: number, visible: boolean) =>
            grid.table.getColumn(generated[index].id).toggleVisibility(visible);

        toggle(0, false);
        toggle(1, false);
        grid.pivotConfig = { pivotMode: false };
        expect(headers(grid)).toEqual(["Region", "Year"]);

        grid.pivotConfig = { pivotMode: true };
        toggle(0, true);
        expect(headers(grid)).toEqual(["Region", "2024 · Sales"]);
    });

    it("ignores paste", async () => {
        const grid = mount({ clipboard: { enabled: true } });
        grid.editingConfig = { enabled: true };
        const row = grid.table.getRowModel().rows[0];
        grid.activeClipboardCell = { rowId: row.id, columnId: "region" };

        await grid.handleClipboardPaste({ preventDefault() {}, clipboardData: { getData: () => "North" } });

        expect(values(grid)[0]).toEqual(["East", 5, 30]);
        expect(data[0]).toEqual({ region: "East", year: 2024, sales: 5 });
    });

    it("ignores column drag reordering", () => {
        const grid = mount();

        grid.handleColumnDragEnd("sales", "region");
        grid.pivotConfig = { pivotMode: false };

        expect(headers(grid)).toEqual(["Region", "Year", "Sales"]);
    });

    it("does not write aggregates back into the source records", () => {
        const onEditStart = vi.fn();
        const grid = mount();
        grid.editingConfig = { enabled: true, onEditStart };
        const row = grid.table.getRowModel().rows[0];

        grid.startEdit(row.id, "region");

        expect(onEditStart).not.toHaveBeenCalled();
    });

    it("restores the flat, grouped grid when pivot mode is off", () => {
        const grid = mount();

        grid.pivotConfig = { pivotMode: false };

        expect(headers(grid)).toEqual(["Region", "Year", "Sales"]);
        expect(grid.table.getRowModel().rows[0].getIsGrouped()).toBe(true);
    });

    it("ignores pivot when tree data is on", () => {
        const grid = mount({ treeData: true, getDataPath: (row) => [row.region, String(row.year)], grouping: undefined });

        expect(headers(grid)).toEqual(["Region", "Year", "Sales"]);
    });
});
