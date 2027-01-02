import { describe, expect, it, vi } from "vitest";
import { applyGridSuggestion, askGrid, type AiGrid, type AiRequest } from "../src/ai";
import { DEFAULT_GRID_STATE, mergeGridState } from "../src/utils/grid-state";
import type { GridState, GridStatePatch } from "../src/types/grid-state";

const columns: AiGrid["columns"] = [
  { accessorKey: "name", header: "Name", filterParams: { values: ["secret-value"] } },
  {
    header: "Numbers",
    columns: [
      { accessorKey: "stats.age", header: "Age", filterType: "number" },
      { accessorKey: "joined", header: () => "Joined", filterType: "date" },
    ],
  },
  { accessorKey: "status", header: "Status", filter: "set" },
  { accessorKey: "locked", header: "Locked", enableSorting: false, enableColumnFilter: false },
  { accessorKey: "custom", header: "Custom", filterFn: () => true },
  { accessorKey: "widget", header: "Widget", filterComponent: () => null },
  { id: "computed", accessorFn: () => 1 },
  { id: "actions", header: "Actions" },
];

function makeGrid(overrides: Partial<AiGrid> = {}, state: Partial<GridState> = {}) {
  let current: GridState = { ...DEFAULT_GRID_STATE, ...state };
  const setState = vi.fn((patch: GridStatePatch) => {
    current = mergeGridState(current, patch);
  });
  return {
    columns,
    data: [{ name: "secret-row" }],
    getState: () => current,
    setState,
    ...overrides,
  };
}

const provide = (response: unknown) => async () => response;

describe("askGrid", () => {
  it("sends column schema and the question, and no row or filter values", async () => {
    let request: AiRequest | undefined;
    const grid = makeGrid({}, { columnFilters: { name: "secret-filter" } });
    await askGrid(grid, "oldest first", async (value) => {
      request = value;
      return {};
    });
    expect(JSON.stringify(request)).not.toContain("secret");
    expect(request).not.toHaveProperty("rows");
    expect(request?.question).toBe("oldest first");
    expect(request?.multiSort).toBe(true);
    expect(request?.columns.map((column) => column.id)).toEqual([
      "name", "stats_age", "joined", "status", "locked", "custom", "widget", "computed",
    ]);
    const byId = Object.fromEntries(request!.columns.map((column) => [column.id, column]));
    expect(byId.stats_age).toMatchObject({ header: "Age", type: "number", sortable: true });
    expect(byId.stats_age!.operators).toEqual(["equals", "greaterThan", "lessThan", "inRange"]);
    expect(byId.joined).toMatchObject({ header: "joined", type: "date" });
    expect(byId.name!.operators).toContain("contains");
    expect(byId.locked).toMatchObject({ sortable: false, operators: [] });
    for (const id of ["status", "custom", "widget"]) expect(byId[id]!.operators).toEqual([]);
  });

  it("sends rows only on explicit opt-in", async () => {
    const provider = vi.fn(provide({}));
    await askGrid(makeGrid(), "q", provider, { includeRowData: true });
    expect(provider.mock.calls[0]).toEqual([expect.objectContaining({ rows: [{ name: "secret-row" }] })]);
  });

  it("treats a grid without columns or data as having none", async () => {
    const provider = vi.fn(provide({}));
    await askGrid(makeGrid({ columns: undefined, data: undefined }), "q", provider, { includeRowData: true });
    expect(provider.mock.calls[0]).toEqual([expect.objectContaining({ columns: [], rows: [] })]);
  });

  it("returns a validated copy and leaves the grid untouched", async () => {
    const grid = makeGrid();
    const response = {
      sorting: [{ id: "stats_age", desc: true }],
      columnFilters: {
        name: { operator: "contains", value: "a" },
        stats_age: { operator: "inRange", value: "", valueTo: "40" },
        joined: { operator: "greaterThan", value: "2026-01-31" },
      },
    };
    const suggestion = await askGrid(grid, "q", provide(response));
    expect(suggestion).toEqual(response);
    expect(suggestion.sorting).not.toBe(response.sorting);
    expect(grid.setState).not.toHaveBeenCalled();
  });

  it("rejects when the provider rejects", async () => {
    await expect(askGrid(makeGrid(), "q", () => Promise.reject(new Error("offline")))).rejects.toThrow("offline");
  });
});

describe("applyGridSuggestion", () => {
  it("applies once, returns to the first page and keeps omitted state", () => {
    const grid = makeGrid({}, { columnFilters: { name: "a" }, pagination: { pageIndex: 3, pageSize: 20 } });
    applyGridSuggestion(grid, { sorting: [{ id: "name", desc: false }] });
    expect(grid.setState).toHaveBeenCalledTimes(1);
    expect(grid.getState()).toMatchObject({
      sorting: [{ id: "name", desc: false }],
      columnFilters: { name: "a" },
      pagination: { pageIndex: 0, pageSize: 20 },
    });
  });

  it("clears with empty values and does nothing for an empty suggestion", () => {
    const grid = makeGrid({}, { sorting: [{ id: "name", desc: true }], columnFilters: { name: "a" } });
    applyGridSuggestion(grid, {});
    expect(grid.setState).not.toHaveBeenCalled();
    applyGridSuggestion(grid, { sorting: [], columnFilters: {} });
    expect(grid.getState()).toMatchObject({ sorting: [], columnFilters: {} });
  });

  it("accepts blank operators with an empty value", () => {
    const grid = makeGrid();
    applyGridSuggestion(grid, { columnFilters: { name: { operator: "blank", value: "" } } });
    expect(grid.getState().columnFilters).toEqual({ name: { operator: "blank", value: "" } });
  });

  it("accepts an open-ended range without valueTo", () => {
    const grid = makeGrid();
    applyGridSuggestion(grid, { columnFilters: { stats_age: { operator: "inRange", value: "30" } } });
    expect(grid.getState().columnFilters).toEqual({ stats_age: { operator: "inRange", value: "30" } });
  });

  const filter = (id: string, condition: unknown) => ({ columnFilters: { [id]: condition } });
  it.each<[string, unknown]>([
    ["null", null],
    ["an array", []],
    ["a string", "sort by name"],
    ["a class instance", new Date()],
    ["an unknown key", { highlight: [] }],
    ["sorting that is not a list", { sorting: {} }],
    ["an all-hole sort list", { sorting: new Array(1) }],
    ["a leading hole", { sorting: [, { id: "name", desc: true }] }],
    ["a trailing hole", { sorting: [{ id: "name", desc: true }, ,] }],
    ["an undefined sort item", { sorting: [undefined] }],
    ["a sort item that is not an object", { sorting: ["name"] }],
    ["an unknown sort key", { sorting: [{ id: "name", desc: true, nulls: "last" }] }],
    ["a non-string sort id", { sorting: [{ id: 1, desc: true }] }],
    ["a missing sort direction", { sorting: [{ id: "name" }] }],
    ["an unknown sort column", { sorting: [{ id: "salary", desc: true }] }],
    ["the raw accessor of a dotted column", { sorting: [{ id: "stats.age", desc: true }] }],
    ["a duplicate sort column", { sorting: [{ id: "name", desc: true }, { id: "name", desc: false }] }],
    ["a sort-disabled column", { sorting: [{ id: "locked", desc: true }] }],
    ["filters that are not an object", { columnFilters: [] }],
    ["an unknown filter column", filter("salary", { operator: "equals", value: "1" })],
    ["a prototype key", JSON.parse('{"columnFilters":{"__proto__":{"operator":"equals","value":"1"}}}')],
    ["a filter-disabled column", filter("locked", { operator: "equals", value: "1" })],
    ["a set filter column", filter("status", { operator: "equals", value: "1" })],
    ["a string condition", filter("name", "a")],
    ["an unknown condition key", filter("name", { operator: "contains", value: "a", flags: "i" })],
    ["an unknown operator", filter("name", { operator: "regex", value: "a" })],
    ["an operator of another type", filter("stats_age", { operator: "contains", value: "1" })],
    ["a non-string value", filter("stats_age", { operator: "equals", value: 1 })],
    ["an empty value", filter("name", { operator: "contains", value: "" })],
    ["a non-numeric value", filter("stats_age", { operator: "equals", value: "old" })],
    ["a whitespace number", filter("stats_age", { operator: "equals", value: " " })],
    ["an impossible date", filter("joined", { operator: "equals", value: "2026-02-30" })],
    ["a free-form date", filter("joined", { operator: "equals", value: "last week" })],
    ["valueTo without inRange", filter("stats_age", { operator: "equals", value: "1", valueTo: "2" })],
    ["a non-string valueTo", filter("stats_age", { operator: "inRange", value: "1", valueTo: 2 })],
    ["an invalid valueTo", filter("stats_age", { operator: "inRange", value: "1", valueTo: "x" })],
    ["an unbounded range", filter("stats_age", { operator: "inRange", value: "" })],
    [
      "one bad filter next to a good sort",
      { sorting: [{ id: "name", desc: true }], columnFilters: { salary: { operator: "equals", value: "1" } } },
    ],
  ])("rejects %s and leaves the state unchanged", async (_label, response) => {
    const grid = makeGrid();
    expect(() => applyGridSuggestion(grid, response as never)).toThrow("AI suggestion");
    await expect(askGrid(grid, "q", provide(response))).rejects.toThrow("AI suggestion");
    expect(grid.setState).not.toHaveBeenCalled();
    expect(grid.getState()).toEqual(DEFAULT_GRID_STATE);
  });

  it("honours the grid's sorting and filtering switches", () => {
    const sort = { sorting: [{ id: "name", desc: true }] };
    const off = makeGrid({ sortingConfig: { enabled: false }, filteringConfig: { enabled: false } });
    expect(() => applyGridSuggestion(off, sort)).toThrow("not sortable");
    expect(() => applyGridSuggestion(off, { columnFilters: { name: { operator: "equals", value: "a" } } }))
      .toThrow("not filterable");
    const single = makeGrid({ sortingConfig: { multiColumn: false } });
    expect(() => applyGridSuggestion(single, { sorting: [...sort.sorting, { id: "joined", desc: true }] }))
      .toThrow("one sort");
    applyGridSuggestion(single, sort);
    expect(single.setState).toHaveBeenCalledTimes(1);
  });

  it.each<[string, { id: string; desc: boolean }[], number]>([
    ["an empty", [], 2],
    ["a one-element", [{ id: "name", desc: true }], 1],
  ])("rejects %s sort list whose iterator yields extra entries", async (_label, sorting, extra) => {
    sorting[Symbol.iterator] = function* () {
      for (let index = 0; index < this.length; index++) yield this[index]!;
      for (const id of ["joined", "stats_age"].slice(0, extra)) yield { id, desc: false };
    };
    const grid = makeGrid({ sortingConfig: { multiColumn: false } });
    expect(() => applyGridSuggestion(grid, { sorting })).toThrow("one sort");
    await expect(askGrid(grid, "q", provide({ sorting }))).rejects.toThrow("one sort");
    expect(grid.setState).not.toHaveBeenCalled();
    expect(grid.getState()).toEqual(DEFAULT_GRID_STATE);
  });

  // `columns` above has six sortable ids; one more item is enough to prove overflow.
  it.each<[string, boolean, string[], number, string]>([
    ["single-sort", false, ["name", "joined"], 2, "one sort"],
    ["multi-sort", true, ["name", "stats_age", "joined", "status", "custom", "widget", "computed"], 8, "sorted twice"],
    ["repeated-id", true, ["name"], 2, "sorted twice"],
  ])("stops reading an oversized %s iterator", async (_label, multiColumn, ids, most, reason) => {
    let pulls = 0;
    const sorting: { id: string; desc: boolean }[] = [];
    // Finite, so a regression fails the pull count instead of hanging the run.
    sorting[Symbol.iterator] = function* () {
      while (pulls < 1000) yield { id: ids[pulls++ % ids.length]!, desc: false };
    };
    const grid = makeGrid({ sortingConfig: { multiColumn } });

    expect(() => applyGridSuggestion(grid, { sorting })).toThrow(reason);
    expect(pulls).toBeLessThanOrEqual(most);
    pulls = 0;
    await expect(askGrid(grid, "q", provide({ sorting }))).rejects.toThrow(reason);
    expect(pulls).toBeLessThanOrEqual(most);
    expect(grid.setState).not.toHaveBeenCalled();
    expect(grid.getState()).toEqual(DEFAULT_GRID_STATE);
  });

  it("rejects while pivot columns replace the source columns, but not for tree data", () => {
    const sort = { sorting: [{ id: "name", desc: true }] };
    const pivot = makeGrid({ pivotConfig: { pivotMode: true } });
    expect(() => applyGridSuggestion(pivot, sort)).toThrow("pivot");
    const tree = makeGrid({ pivotConfig: { pivotMode: true }, treeData: true });
    applyGridSuggestion(tree, sort);
    expect(tree.setState).toHaveBeenCalledTimes(1);
  });

  it("revalidates against the columns current at apply time", async () => {
    const grid = makeGrid();
    const suggestion = await askGrid(grid, "q", provide({ sorting: [{ id: "name", desc: true }] }));
    grid.columns = [{ accessorKey: "other" }];
    expect(() => applyGridSuggestion(grid, suggestion)).toThrow("not sortable");
    expect(grid.setState).not.toHaveBeenCalled();
  });
});
