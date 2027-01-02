import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { waitFor } from "@testing-library/dom";
import "../src/components/Grid.wsx";
import { createGrid } from "../src/utils/create-grid";
import type { IServerSideGetRowsParams } from "../src/types/server-side";

const columns = [
  { accessorKey: "name", header: "Name", editable: true },
  { accessorKey: "age", header: "Age" },
];

describe("Grid server-side row model", () => {
  let container: HTMLElement;
  let calls: IServerSideGetRowsParams<any>[];
  const datasource = { getRows: (params: IServerSideGetRowsParams<any>) => void calls.push(params) };

  beforeEach(() => {
    calls = [];
    container = document.createElement("div");
    document.body.appendChild(container);
  });

  afterEach(() => container.remove());

  const rowTexts = () =>
    Array.from(container.querySelectorAll<HTMLElement>(".grid-body > .grid-row")).map((row) => row.textContent);
  /** WSX ignores state changes until two frames after a render. */
  const settle = () => new Promise((resolve) => setTimeout(resolve, 60));
  const people = (start: number, count: number) =>
    Array.from({ length: count }, (_, i) => ({ userId: `u${start + i}`, name: `P${start + i}`, age: start + i }));

  function makeGrid(options: Record<string, unknown> = {}) {
    return createGrid({
      data: [],
      columns,
      container,
      rowModelType: "serverSide",
      serverSideDatasource: datasource,
      cacheBlockSize: 5,
      pagination: { enabled: true, pageSize: 5 },
      ...options,
    } as any) as any;
  }

  it("shows a loading row, then the first page, and fetches the next page's block", async () => {
    makeGrid();
    await waitFor(() => expect(rowTexts()).toEqual(["Loading..."]));
    expect(calls[0]!.request).toMatchObject({ startRow: 0, endRow: 5, groupKeys: [], sortModel: [], pivotMode: false });

    calls[0]!.success({ rowData: people(0, 5), rowCount: 12 });
    await waitFor(() => expect(rowTexts()).toEqual(["P00", "P11", "P22", "P33", "P44"]));
    await waitFor(() => expect(calls.map((call) => call.request.startRow)).toEqual([0, 5]));
  });

  it("asks the server to sort and filter, and returns to the first page", async () => {
    const grid = makeGrid({ filtering: { enabled: true } });
    await waitFor(() => expect(calls).toHaveLength(1));
    calls[0]!.success({ rowData: people(0, 5), rowCount: 12 });
    await waitFor(() => expect(rowTexts()).toHaveLength(5));
    grid.setPageIndex(1);
    expect(grid.getPaginationState().pageIndex).toBe(1);

    grid.setState({ sorting: [{ id: "age", desc: true }], columnFilters: { name: "P" } });
    expect(grid.getPaginationState().pageIndex).toBe(0);
    const latest = calls.at(-1)!;
    expect(latest.request).toMatchObject({
      startRow: 0,
      sortModel: [{ id: "age", desc: true }],
      filterModel: { name: "P" },
    });
    // The server's order is shown as sent: no client sorting or filtering on top.
    latest.success({ rowData: [{ userId: "a", name: "zed", age: 1 }, { userId: "b", name: "amy", age: 9 }], rowCount: 2 });
    await waitFor(() => expect(rowTexts()).toEqual(["zed1", "amy9"]));
  });

  it("does not select or export rows that have not arrived", async () => {
    const grid = makeGrid({ selection: { enabled: true, mode: "multiple" }, pagination: { enabled: true, pageSize: 10 } });
    await waitFor(() => expect(calls).toHaveLength(1));
    calls[0]!.success({ rowData: people(0, 5), rowCount: 8 });
    await waitFor(() => expect(rowTexts()).toHaveLength(8));
    grid.selectAll();
    expect(grid.getSelectedRowIds()).toEqual(["u0", "u1", "u2", "u3", "u4"]);
  });

  it("shows a failed block and loads it again on refresh", async () => {
    const grid = makeGrid();
    await waitFor(() => expect(calls).toHaveLength(1));
    calls[0]!.fail();
    await waitFor(() => expect(rowTexts()).toEqual(["Failed to load rows"]));
    expect(calls).toHaveLength(1);
    grid.refreshServerSide();
    expect(calls).toHaveLength(2);
  });

  it("keeps an edited value on the loaded row", async () => {
    const saved: unknown[] = [];
    const grid = createGrid({ data: [], columns, container } as any) as any;
    grid.editingConfig = { enabled: true, onEditSave: (...args: unknown[]) => saved.push(args) };
    grid.paginationConfig = { enabled: true, pageSize: 5 };
    grid.serverSideDatasource = datasource;
    grid.rowModelType = "serverSide";
    await waitFor(() => expect(calls).toHaveLength(1));
    calls[0]!.success({ rowData: people(0, 2), rowCount: 2 });
    await waitFor(() => expect(rowTexts()).toHaveLength(2));

    await settle();
    grid.startEdit("u0", "name", "P0");
    await waitFor(() => expect(container.querySelector(".grid-body wsx-ac-cell-editor")).not.toBeNull());
    await settle();
    grid.saveEdit("Renamed");
    await waitFor(() => expect(rowTexts()[0]).toBe("Renamed0"));
    expect(saved).toEqual([["u0", "name", "Renamed"]]);

    await settle();
    grid.rowModelType = "clientSide";
    await waitFor(() => expect(rowTexts()).toEqual([]));
  });

  it("keeps its cache when a framework passes new callbacks or an empty data array", async () => {
    const grid = makeGrid();
    await waitFor(() => expect(calls).toHaveLength(1));
    calls[0]!.success({ rowData: people(0, 5), rowCount: 5 });
    await waitFor(() => expect(rowTexts()).toHaveLength(5));
    grid.isServerSideGroup = () => false;
    grid.getServerSideGroupKey = () => "";
    grid.serverSideDatasource = datasource;
    grid.data = [];
    expect(calls).toHaveLength(1);
    expect(grid.getSelectedRows()).toEqual([]);
    expect(rowTexts()).toHaveLength(5);
  });

  it("virtualizes without pagination and loads the blocks scrolled into view", async () => {
    const height = vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockReturnValue(350);
    makeGrid({ pagination: undefined, cacheBlockSize: undefined });
    await waitFor(() => expect(calls).toHaveLength(1));
    calls[0]!.success({ rowData: people(0, 100), rowCount: 100000 });
    await waitFor(() => expect(rowTexts()).toContain("P00"));
    expect(rowTexts().length).toBeLessThan(100);

    await settle();
    const body = container.querySelector<HTMLElement>(".grid-body")!;
    body.scrollTop = 5000 * 35;
    body.dispatchEvent(new Event("scroll"));
    await waitFor(() => expect(calls.map((call) => call.request.startRow)).toContain(5000));
    // Blocks between the first screen and the new position are never asked for.
    expect(calls.map((call) => call.request.startRow)).not.toContain(2500);
    height.mockRestore();
  });

  it("loads tree children on expand", async () => {
    makeGrid({
      treeData: true,
      isServerSideGroup: (row: any) => Boolean(row.children),
      getServerSideGroupKey: (row: any) => row.name,
    });
    await waitFor(() => expect(calls).toHaveLength(1));
    calls[0]!.success({ rowData: [{ userId: "eng", name: "Eng", age: 0, children: 1 }], rowCount: 1 });
    const toggle = await waitFor(() => {
      const button = container.querySelector<HTMLButtonElement>(".grid-tree-toggle");
      expect(button).not.toBeNull();
      return button!;
    });
    toggle.click();
    await waitFor(() => expect(calls.at(-1)!.request.groupKeys).toEqual(["Eng"]));
    calls.at(-1)!.success({ rowData: [{ userId: "ada", name: "Ada", age: 36 }], rowCount: 1 });
    await waitFor(() => expect(rowTexts()[1]).toBe("Ada36"));
  });

  it("requires the group callbacks for server-side tree data", () => {
    const grid = createGrid({ data: [], columns, rowModelType: "serverSide", serverSideDatasource: datasource } as any) as any;
    expect(() => {
      grid.treeData = true;
    }).toThrow("isServerSideGroup");
  });

  it("builds columns from the server's pivot result fields", async () => {
    makeGrid({
      columns: [
        { accessorKey: "country", header: "Country" },
        { accessorKey: "year", header: "Year", pivot: true },
        { accessorKey: "sales", header: "Sales", aggFunc: "sum" },
      ],
      pivot: { pivotMode: true },
      grouping: { enabled: true },
    });
    const grid = container.querySelector("wsx-ac-grid") as any;
    grid.grouping = ["country"];
    grid.refreshServerSide();
    await waitFor(() => expect(calls.length).toBeGreaterThan(0));
    const latest = calls.at(-1)!;
    expect(latest.request).toMatchObject({
      pivotMode: true,
      rowGroupCols: ["country"],
      pivotCols: ["year"],
      valueCols: ["sales"],
    });
    latest.success({
      rowData: [{ country: "NZ", "2026_sales": 7 }],
      rowCount: 1,
      pivotResultFields: ["2026_sales"],
    });
    await waitFor(() => expect(rowTexts()).toEqual(["NZ7"]));
    expect(container.querySelector(".grid-header")!.textContent).toContain("2026_sales");
  });

  it("loads the whole of a page larger than the request cap, plus one block ahead", async () => {
    makeGrid({ cacheBlockSize: 100, pagination: { enabled: true, pageSize: 500 } });
    const starts = () => calls.map((call) => call.request.startRow);
    await waitFor(() => expect(calls).toHaveLength(1));
    calls[0]!.success({ rowData: people(0, 100), rowCount: 1000 });
    await waitFor(() => expect(starts()).toEqual([0, 100, 200, 300, 400, 500]));
  });

  it("returns to the first page on refresh and on a new datasource", async () => {
    const grid = makeGrid({ pagination: { enabled: true, pageSize: 5, initialPageIndex: 2 } });
    await waitFor(() => expect(calls.length).toBeGreaterThan(0));
    calls[0]!.success({ rowData: people(0, 5), rowCount: 50 });
    await settle();
    expect(grid.getPaginationState().pageIndex).toBe(2);

    grid.refreshServerSide();
    expect(grid.getPaginationState().pageIndex).toBe(0);
    calls.at(-1)!.success({ rowData: people(0, 5), rowCount: 50 });
    await settle();

    grid.setPageIndex(3);
    grid.cacheBlockSize = 5;
    grid.rowModelType = "serverSide";
    expect(grid.getPaginationState().pageIndex).toBe(3);

    grid.serverSideDatasource = { getRows: datasource.getRows };
    expect(grid.getPaginationState().pageIndex).toBe(0);
  });

  it("does not leave virtualization on when pagination is set after the datasource", async () => {
    const height = vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockReturnValue(70);
    const grid = createGrid({ data: [], columns, container } as any) as any;
    grid.cacheBlockSize = 50;
    grid.serverSideDatasource = datasource;
    grid.rowModelType = "serverSide";
    grid.paginationConfig = { enabled: true, pageSize: 50 };
    await waitFor(() => expect(calls).toHaveLength(1));
    calls[0]!.success({ rowData: people(0, 50), rowCount: 50 });
    await waitFor(() => expect(rowTexts()).toHaveLength(50));
    height.mockRestore();
  });
});
