import { act } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { ColumnDef, GridConfiguration } from "@ac-grid/core";
import { AcGrid } from "../src/index";

interface Person {
  id: number;
  name: string;
}

type GridEl = HTMLElement & {
  data: unknown;
  columns: unknown;
  sortingConfig?: GridConfiguration["sortingConfig"];
  paginationConfig?: GridConfiguration["paginationConfig"];
};

async function waitForText(el: HTMLElement, text: string, timeoutMs = 5000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (
      el.textContent?.includes(text) &&
      !(el as { _isRendering?: boolean })._isRendering
    ) {
      return;
    }
    await new Promise((r) => setTimeout(r, 16));
  }
  expect(el.textContent).toContain(text);
}

describe("@ac-grid/react AcGrid mount acceptance", () => {
  let container: HTMLDivElement | null = null;

  afterEach(() => {
    container?.remove();
    container = null;
  });

  it("renders data/columns, updates props on the same element, and cleans up on unmount", async () => {
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT =
      true;

    container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);

    const rows1: Person[] = [{ id: 1, name: "Ada" }];
    const rows2: Person[] = [{ id: 2, name: "Grace" }];
    const cols1: ColumnDef<Person>[] = [{ accessorKey: "name", header: "Name" }];
    const cols2: ColumnDef<Person>[] = [
      { accessorKey: "name", header: "Full Name" },
    ];
    const sortingConfig = { enabled: true };
    const paginationConfig = { enabled: true, pageSize: 10 };

    await act(async () => {
      root.render(
        <AcGrid
          data={rows1}
          columns={cols1}
          gridProps={{ sortingConfig, paginationConfig }}
        />,
      );
    });

    const el = container.querySelector("wsx-ac-grid") as GridEl | null;
    expect(el).not.toBeNull();
    expect(el!.data).toEqual(rows1);
    expect(el!.columns).toEqual(cols1);
    expect(el!.sortingConfig).toEqual(sortingConfig);
    expect(el!.paginationConfig).toEqual(paginationConfig);
    await waitForText(el!, "Name");
    await waitForText(el!, "Ada");

    // Re-render with updated data/columns and removed paginationConfig
    await act(async () => {
      root.render(
        <AcGrid
          data={rows2}
          columns={cols2}
          gridProps={{ sortingConfig }}
        />,
      );
    });

    const elAfterUpdate = container.querySelector("wsx-ac-grid") as GridEl | null;
    expect(elAfterUpdate).toBe(el);
    expect(el!.data).toEqual(rows2);
    expect(el!.columns).toEqual(cols2);
    expect(el!.sortingConfig).toEqual(sortingConfig);
    expect(el!.paginationConfig).toBeUndefined();
    await waitForText(el!, "Full Name");
    await waitForText(el!, "Grace");

    // Unmount and verify element disconnection + listener cleanup
    const removeListenerSpy = vi.spyOn(el!, "removeEventListener");
    await act(async () => {
      root.unmount();
    });

    expect(el!.isConnected).toBe(false);
    expect(container.querySelector("wsx-ac-grid")).toBeNull();
    const removedEvents = removeListenerSpy.mock.calls.map(([event]) => event);
    expect(removedEvents).toEqual(
      expect.arrayContaining(["copy", "paste", "keydown"]),
    );
  });
});
