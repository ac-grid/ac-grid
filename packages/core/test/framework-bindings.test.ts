import { describe, expect, it } from "vitest";
import { syncGridProperties } from "../src/utils/framework-bindings";

describe("syncGridProperties", () => {
  it("assigns object properties without replacing the element", () => {
    const element = {
      data: [],
      columns: [],
      sortingConfig: undefined,
    } as unknown as HTMLElement & {
      data: unknown;
      columns: unknown;
      sortingConfig: unknown;
    };
    const data = [{ userId: "row-1", name: "Ada" }];
    const columns = [{ accessorKey: "name" }];
    const sortingConfig = { enabled: true };

    syncGridProperties(element, {
      data,
      columns,
      gridProps: { sortingConfig },
    });

    expect(element.data).toBe(data);
    expect(element.columns).toBe(columns);
    expect(element.sortingConfig).toBe(sortingConfig);
  });

  it("gives data and columns precedence over conflicting gridProps", () => {
    const element = {} as HTMLElement & { data?: unknown; columns?: unknown };
    const data = [{ userId: "row-1" }];
    const columns = [{ accessorKey: "userId" }];

    syncGridProperties(element, {
      data,
      columns,
      gridProps: { data: [], columns: [] } as unknown as Record<string, unknown>,
    });

    expect(element.data).toBe(data);
    expect(element.columns).toBe(columns);
  });

  it("resets removed gridProps keys to undefined and handles omitted gridProps", () => {
    const element = {} as HTMLElement & {
      data?: unknown;
      columns?: unknown;
      sortingConfig?: unknown;
      paginationConfig?: unknown;
    };
    const data = [{ id: 1, name: "Ada" }];
    const columns = [{ accessorKey: "name" }];
    const sortingConfig = { enabled: true };
    const paginationConfig = { enabled: true, pageSize: 10 };

    syncGridProperties(element, {
      data,
      columns,
      gridProps: { sortingConfig, paginationConfig },
    });
    expect(element.sortingConfig).toBe(sortingConfig);
    expect(element.paginationConfig).toBe(paginationConfig);

    // Removing paginationConfig resets it to undefined while preserving sortingConfig
    syncGridProperties(element, {
      data,
      columns,
      gridProps: { sortingConfig },
    });
    expect(element.sortingConfig).toBe(sortingConfig);
    expect(element.paginationConfig).toBeUndefined();

    // Omitting gridProps resets remaining keys
    syncGridProperties(element, { data, columns });
    expect(element.sortingConfig).toBeUndefined();
    expect(element.data).toBe(data);
    expect(element.columns).toBe(columns);
  });

  it("skips re-assigning unchanged values across new inline gridProps objects", () => {
    const counts = {
      data: 0,
      columns: 0,
      sortingConfig: 0,
      paginationConfig: 0,
    };
    const store: Record<string, unknown> = {};
    const element = {} as HTMLElement;
    for (const key of Object.keys(counts) as (keyof typeof counts)[]) {
      Object.defineProperty(element, key, {
        configurable: true,
        enumerable: true,
        get: () => store[key],
        set: (value: unknown) => {
          counts[key] += 1;
          store[key] = value;
        },
      });
    }

    const data1 = [{ name: "Ada" }];
    const data2 = [{ name: "Grace" }];
    const cols1 = [{ accessorKey: "name" }];
    const cols2 = [{ accessorKey: "name", header: "Full Name" }];
    const sorting1 = { enabled: true };
    const sorting2 = { enabled: false };
    const pagination1 = { enabled: true, pageSize: 20 };

    syncGridProperties(element, {
      data: data1,
      columns: cols1,
      gridProps: { sortingConfig: sorting1 },
    });
    expect(counts).toEqual({
      data: 1,
      columns: 1,
      sortingConfig: 1,
      paginationConfig: 0,
    });

    // Fresh inline gridProps object with the exact same values -> zero setter calls
    syncGridProperties(element, {
      data: data1,
      columns: cols1,
      gridProps: { sortingConfig: sorting1 },
    });
    expect(counts).toEqual({
      data: 1,
      columns: 1,
      sortingConfig: 1,
      paginationConfig: 0,
    });

    // Updating data, columns, sortingConfig, and adding paginationConfig -> only changed keys set
    syncGridProperties(element, {
      data: data2,
      columns: cols2,
      gridProps: { sortingConfig: sorting2, paginationConfig: pagination1 },
    });
    expect(counts).toEqual({
      data: 2,
      columns: 2,
      sortingConfig: 2,
      paginationConfig: 1,
    });
    expect(store.data).toBe(data2);
    expect(store.columns).toBe(cols2);
    expect(store.sortingConfig).toBe(sorting2);
    expect(store.paginationConfig).toBe(pagination1);
  });
});

describe("syncGridProperties menu callbacks (RFC-0026)", () => {
  it("forwards direct and gridProps callbacks unchanged and clears removed ones", () => {
    const element = {} as HTMLElement & Record<string, unknown>;
    const getContextMenuItems = () => [];
    const getMainMenuItems = () => [];

    syncGridProperties(element, { data: [], columns: [], getContextMenuItems, gridProps: { getMainMenuItems } });
    expect(element.getContextMenuItems).toBe(getContextMenuItems);
    expect(element.getMainMenuItems).toBe(getMainMenuItems);

    syncGridProperties(element, { data: [], columns: [] });
    expect(element.getContextMenuItems).toBeUndefined();
    expect(element.getMainMenuItems).toBeUndefined();
  });

  it("prefers the direct getMainMenuItems prop over gridProps", () => {
    const element = {} as HTMLElement & Record<string, unknown>;
    const direct = () => [];
    const nested = () => [];

    syncGridProperties(element, { data: [], columns: [], getMainMenuItems: direct, gridProps: { getMainMenuItems: nested } });
    expect(element.getMainMenuItems).toBe(direct);
  });
});
