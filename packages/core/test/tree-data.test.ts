import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { waitFor } from "@testing-library/dom";
import "../src/components/Grid.wsx";
import { createTreeData } from "../src/utils/tree-data";

interface Item {
  name: string;
  path: string[];
}

const getPath = (item: Item) => item.path;
const root = (grid: HTMLElement) => grid.shadowRoot ?? grid;

function makeGrid(data: Item[], virtualization = false) {
  const grid = document.createElement("wsx-ac-grid") as any;
  grid.getDataPath = getPath;
  grid.treeData = true;
  grid.columns = [{ accessorKey: "name", header: "Name" }];
  if (virtualization)
    grid.virtualizationConfig = { enabled: true, rowHeight: 30, overscan: 2 };
  grid.data = data;
  return grid;
}

describe("tree data model", () => {
  it("preserves record objects and builds shared and synthetic path nodes", () => {
    const items = [
      { name: "Engineering", path: ["Engineering"] },
      { name: "Ada", path: ["Engineering", "Platform", "Ada"] },
    ];
    const model = createTreeData(items, getPath);
    const department = model.rows[0];
    const platform = model.getSubRows(department!)![0]!;
    const employee = model.getSubRows(platform)![0]!;

    expect(department).toBe(items[0]);
    expect(model.getNodeInfo(platform)).toMatchObject({
      depth: 1,
      label: "Platform",
      synthetic: true,
    });
    expect(employee).toBe(items[1]);
    expect(model.getRowId(employee)).toBe(
      'tree:["Engineering","Platform","Ada"]',
    );
  });

  it("rejects missing, empty, and duplicate paths", () => {
    expect(() =>
      createTreeData([{ name: "invalid", path: [] }], getPath),
    ).toThrow("getDataPath must return");
    expect(() =>
      createTreeData([{ name: "invalid", path: ["root", ""] }], getPath),
    ).toThrow("getDataPath must return");
    expect(() =>
      createTreeData(
        [
          { name: "first", path: ["root", "same"] },
          { name: "second", path: ["root", "same"] },
        ],
        getPath,
      ),
    ).toThrow("Duplicate tree data path");
  });
});

describe("Grid tree data", () => {
  let container: HTMLElement;

  beforeEach(() => {
    container = document.createElement("div");
    document.body.appendChild(container);
  });

  afterEach(() => container.remove());

  it("expands and collapses three levels in order", async () => {
    const grid = makeGrid([
      { name: "Engineering", path: ["Engineering"] },
      { name: "Platform", path: ["Engineering", "Platform"] },
      { name: "Ada", path: ["Engineering", "Platform", "Ada"] },
      { name: "Sales", path: ["Sales"] },
    ]);
    container.appendChild(grid);
    const rows = () =>
      Array.from(root(grid).querySelectorAll<HTMLElement>(".grid-row"));

    await waitFor(() =>
      expect(rows().map((row) => row.getAttribute("data-row-id"))).toEqual([
        'tree:["Engineering"]',
        'tree:["Sales"]',
      ]),
    );
    rows()[0]!.querySelector<HTMLButtonElement>(".grid-tree-toggle")!.click();
    await waitFor(() =>
      expect(rows().map((row) => row.getAttribute("data-row-id"))).toEqual([
        'tree:["Engineering"]',
        'tree:["Engineering","Platform"]',
        'tree:["Sales"]',
      ]),
    );
    expect(rows()[1]!.querySelector(".grid-tree-cell")?.style.paddingLeft).toBe(
      "20px",
    );
    rows()[1]!.querySelector<HTMLButtonElement>(".grid-tree-toggle")!.click();
    await waitFor(() => expect(grid.table.getRowModel().rows).toHaveLength(4));
    expect(grid.table.getRowModel().rows.map((row: any) => row.id)).toEqual([
      'tree:["Engineering"]',
      'tree:["Engineering","Platform"]',
      'tree:["Engineering","Platform","Ada"]',
      'tree:["Sales"]',
    ]);
    rows()[0]!.querySelector<HTMLButtonElement>(".grid-tree-toggle")!.click();
    await waitFor(() => expect(grid.table.getRowModel().rows).toHaveLength(2));
  });

  it("uses an auto group column and retains flat behavior when disabled", async () => {
    const grid = makeGrid([{ name: "Ada", path: ["People", "Ada"] }]);
    grid.autoGroupColumnDef = {
      id: "tree-label",
      header: "Hierarchy",
      size: 240,
    };
    container.appendChild(grid);
    await waitFor(() =>
      expect(
        root(grid).querySelector('[role="columnheader"]')?.textContent,
      ).toContain("Hierarchy"),
    );
    await waitFor(() =>
      expect(
        root(grid).querySelector(".grid-tree-cell")?.textContent,
      ).toContain("People"),
    );
    expect(root(grid).querySelectorAll(".grid-tree-toggle")).toHaveLength(1);

    const flatGrid = document.createElement("wsx-ac-grid") as any;
    flatGrid.columns = [{ accessorKey: "name", header: "Name" }];
    flatGrid.data = [{ userId: "flat-1", name: "Flat" }];
    container.appendChild(flatGrid);
    await waitFor(() =>
      expect(root(flatGrid).querySelectorAll(".grid-row")).toHaveLength(1),
    );
    expect(root(flatGrid).querySelector(".grid-tree-toggle")).toBeNull();
  });

  it("expands and collapses the focused tree row with keyboard navigation", async () => {
    const grid = makeGrid([
      { name: "Root", path: ["Root"] },
      { name: "Child", path: ["Root", "Child"] },
    ]);
    grid.enableKeyboardNavigation = true;
    container.appendChild(grid);
    await waitFor(() =>
      expect(root(grid).querySelector(".grid-cell[data-row-id]")).toBeTruthy(),
    );
    const cell = root(grid).querySelector<HTMLElement>(
      `.grid-cell[data-row-id='tree:["Root"]']`,
    )!;

    cell.dispatchEvent(
      new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }),
    );
    await waitFor(() => expect(grid.table.getRowModel().rows).toHaveLength(2));
    cell.dispatchEvent(
      new KeyboardEvent("keydown", { key: "ArrowLeft", bubbles: true }),
    );
    await waitFor(() => expect(grid.table.getRowModel().rows).toHaveLength(1));
  });

  it("virtualizes 10K expanded rows without duplicate or missing viewport rows", async () => {
    const data = [
      { name: "Root", path: ["Root"] },
      ...Array.from({ length: 9_999 }, (_, index) => ({
        name: `Item ${index}`,
        path: ["Root", `Item ${index}`],
      })),
    ];
    const grid = makeGrid(data, true);
    container.appendChild(grid);
    await waitFor(() => expect(grid.bodyScrollElement).toBeTruthy());
    Object.defineProperty(grid.bodyScrollElement, "clientHeight", {
      configurable: true,
      get: () => 300,
    });
    grid.updateVirtualization();
    await waitFor(() =>
      expect(root(grid).querySelector(".grid-tree-toggle")).toBeTruthy(),
    );
    expect(root(grid).querySelectorAll(".grid-row").length).toBeLessThan(20);
    root(grid).querySelector<HTMLButtonElement>(".grid-tree-toggle")!.click();
    await waitFor(() =>
      expect(grid.table.getRowModel().rows).toHaveLength(10_000),
    );

    await waitFor(() => expect(grid.bodyScrollElement).toBeTruthy());
    Object.defineProperty(grid.bodyScrollElement, "clientHeight", {
      configurable: true,
      get: () => 300,
    });
    grid.updateVirtualization();
    grid.scrollToRow(9_999);
    await waitFor(() =>
      expect(grid.getVisibleRowRange().start).toBeGreaterThan(9_900),
    );
    grid._rerender();
    const lastId = 'tree:["Root","Item 9998"]';
    await waitFor(() =>
      expect(
        Array.from(root(grid).querySelectorAll<HTMLElement>(".grid-row")).map(
          (row) => row.dataset.rowId,
        ),
      ).toContain(lastId),
    );
    const renderedIds = Array.from(
      root(grid).querySelectorAll<HTMLElement>(".grid-row"),
    ).map((row) => row.dataset.rowId);
    expect(new Set(renderedIds).size).toBe(renderedIds.length);
    expect(renderedIds).toContain(lastId);
  });
});
