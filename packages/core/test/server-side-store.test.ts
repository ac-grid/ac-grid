import { describe, expect, it, vi } from "vitest";
import { isServerSidePlaceholder, ServerSideStore } from "../src/utils/server-side-store";
import type { IServerSideGetRowsParams } from "../src/types/server-side";

const query = {
  sortModel: [],
  filterModel: {},
  globalFilter: "",
  rowGroupCols: [],
  pivotCols: [],
  valueCols: [],
  pivotMode: false,
};

function setup(tree = false, blockSize = 2) {
  const calls: IServerSideGetRowsParams<any>[] = [];
  const onChange = vi.fn();
  const store = new ServerSideStore<any>({
    datasource: { getRows: (params) => calls.push(params) },
    blockSize,
    query: () => query,
    onChange,
    ...(tree && {
      isGroup: (row: any) => Boolean(row.group),
      getGroupKey: (row: any) => row.name,
    }),
  });
  const ranges = () => calls.map(({ request }) => [request.startRow, request.endRow]);
  const names = () => store.rows().map((row) => (isServerSidePlaceholder(row) ? "…" : row.name));
  return { store, calls, onChange, ranges, names };
}

const named = (...list: string[]) => list.map((name) => ({ name }));

describe("ServerSideStore", () => {
  it("loads visible blocks once and prefetches the next", () => {
    const { store, calls, ranges, names } = setup();
    expect(names()).toEqual(["…"]);
    store.load(0, 0);
    store.load(0, 0);
    expect(ranges()).toEqual([[0, 2]]);
    expect(store.isInitialLoading).toBe(true);

    calls[0]!.success({ rowData: named("a", "b"), rowCount: 10 });
    expect(store.isInitialLoading).toBe(false);
    expect(store.rows()).toHaveLength(10);
    store.load(0, 1);
    expect(ranges()).toEqual([[0, 2], [2, 4]]);
    store.load(7, 7);
    expect(ranges().slice(2)).toEqual([[6, 8], [8, 10]]);
  });

  it("grows one placeholder at a time until a short block ends an unknown count", () => {
    const { store, calls, names } = setup();
    store.load(0, 0);
    calls[0]!.success({ rowData: named("a", "b") });
    expect(names()).toEqual(["a", "b", "…"]);
    store.load(0, 2);
    calls[1]!.success({ rowData: named("c") });
    expect(names()).toEqual(["a", "b", "c"]);
    store.load(0, 2);
    expect(calls).toHaveLength(2);
  });

  it("asks for a page beyond everything loaded while the total is unknown", () => {
    const { store, ranges } = setup();
    store.load(6, 7);
    expect(ranges()).toEqual([[6, 8]]);
  });

  it("drops responses from before a reset and ignores a second answer", () => {
    const { store, calls, names, onChange } = setup();
    store.load(0, 0);
    store.reset();
    calls[0]!.success({ rowData: named("stale"), rowCount: 1 });
    calls[0]!.fail();
    expect(names()).toEqual(["…"]);
    expect(onChange).not.toHaveBeenCalled();

    store.load(0, 0);
    calls[1]!.success({ rowData: named("a", "b", "extra"), rowCount: 2 });
    calls[1]!.success({ rowData: [], rowCount: 0 });
    expect(names()).toEqual(["a", "b"]);
    expect(onChange).toHaveBeenCalledTimes(1);
  });

  it("marks a failed block without retrying it, and treats a throw as a failure", () => {
    const { store, calls } = setup();
    store.load(0, 0);
    calls[0]!.fail();
    store.load(0, 0);
    expect(calls).toHaveLength(1);
    expect(store.info(store.rows()[0]!)).toMatchObject({ placeholder: true, failed: true });

    const throwing = new ServerSideStore({
      datasource: {
        getRows: () => {
          throw new Error("offline");
        },
      },
      blockSize: 2,
      query: () => query,
      onChange: () => {},
    });
    throwing.load(0, 0);
    expect(throwing.info(throwing.rows()[0]!)?.failed).toBe(true);
    expect(throwing.isInitialLoading).toBe(false);
  });

  it("loads tree children with group keys and keeps groups open across a reset", () => {
    const { store, calls, names } = setup(true);
    store.load(0, 0);
    calls[0]!.success({ rowData: [{ name: "eng", group: true }, { name: "bo", userId: "u1" }], rowCount: 2 });
    const eng = store.rows()[0]!;
    expect(store.info(eng)).toMatchObject({ depth: 0, group: true, expanded: false, label: "eng" });
    expect(store.info(store.rows()[1]!)?.id).toBe("u1");

    store.toggle(eng);
    expect(names()).toEqual(["eng", "…", "bo"]);
    store.load(0, 2);
    expect(calls[1]!.request.groupKeys).toEqual(["eng"]);
    calls[1]!.success({ rowData: [{ name: "ada", id: 7 }], rowCount: 1 });
    expect(names()).toEqual(["eng", "ada", "bo"]);
    expect(store.info(store.rows()[1]!)).toMatchObject({ depth: 1, id: "7", group: false });

    store.reset();
    store.load(0, 0);
    calls[2]!.success({ rowData: [{ name: "eng", group: true }], rowCount: 1 });
    expect(names()).toEqual(["eng", "…"]);
    store.toggle(store.rows()[0]!);
    expect(names()).toEqual(["eng"]);
    store.toggle({ name: "unknown" });
    expect(names()).toEqual(["eng"]);
  });

  it("keeps an edited row and reports pivot result fields", () => {
    const { store, calls, names } = setup();
    store.load(0, 0);
    calls[0]!.success({ rowData: named("a"), rowCount: 1, pivotResultFields: ["2026_sales"] });
    expect(store.pivotResultFields).toEqual(["2026_sales"]);
    store.replaceRow(0, { name: "A" });
    store.replaceRow(5, { name: "ignored" });
    expect(names()).toEqual(["A"]);
    expect(store.info({})).toBeUndefined();
  });

  it("walks back to the real end when a block past it comes back empty", () => {
    const { store, calls, ranges, names } = setup();
    store.load(10, 11);
    calls[0]!.success({ rowData: [] });
    expect(names()).toEqual(["…"]);
    store.load(10, 11);
    calls[1]!.success({ rowData: named("a", "b") });
    store.load(10, 11);
    calls[2]!.success({ rowData: named("c") });
    store.load(10, 11);
    expect(ranges()).toEqual([[10, 12], [0, 2], [2, 4]]);
    expect(names()).toEqual(["a", "b", "c"]);
  });

  it("takes an empty block answered out of order as the end once the rows reach it", () => {
    const { store, calls, names } = setup();
    store.load(0, 0);
    calls[0]!.success({ rowData: named("a", "b") });
    store.load(0, 2);
    store.load(4, 4);
    expect(calls.map((call) => call.request.startRow)).toEqual([0, 2, 4]);
    calls[2]!.success({ rowData: [] });
    calls[1]!.success({ rowData: named("c", "d") });
    expect(names()).toEqual(["a", "b", "c", "d"]);
  });
});
