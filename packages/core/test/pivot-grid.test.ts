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
