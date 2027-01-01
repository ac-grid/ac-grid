import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { waitFor } from "@testing-library/dom";
import "../src/components/Grid.wsx";
import { buildDetailLayout } from "../src/utils/master-detail";
import { Virtualizer } from "../src/utils/virtualizer";
import { createGrid } from "../src/utils/create-grid";

interface Order {
    userId?: string;
    name: string;
}

const data: Order[] = [{ userId: "1", name: "Beta" }, { userId: "2", name: "Alpha" }, { userId: "3", name: "Gamma" }];

describe("master/detail layout", () => {
    it("places each detail after its master and accumulates offsets", () => {
        const { items, offsets } = buildDetailLayout(["a", "b"], 30, (row) => (row === "a" ? 100 : undefined));
        expect(items.map((item) => `${item.type}:${item.row}`)).toEqual(["master:a", "detail:a", "master:b"]);
        expect(offsets).toEqual([0, 30, 130, 160]);
    });

    it("virtualizes over variable heights", () => {
        const virtualizer = new Virtualizer({ enabled: true, rowHeight: 30, overscan: 0 });
        const offsets = [0, 30, 530, 560, 590];
        virtualizer.updateState(100, 60, 4, offsets);
        expect(virtualizer.getVirtualState()).toMatchObject({ totalHeight: 590, visibleRange: { start: 1, end: 2 } });
        virtualizer.updateState(9999, 60, 4, offsets);
        expect(virtualizer.getVirtualState().visibleRange).toEqual({ start: 2, end: 4 });
    });
});

describe("master/detail grid", () => {
    beforeEach(() => {
        document.body.innerHTML = "";
    });
    afterEach(() => {
        document.body.innerHTML = "";
    });

    const renderer = vi.fn(({ data: order }: { data: Order }) => {
        const element = document.createElement("div");
        element.className = "order-detail";
        element.textContent = `Detail of ${order.name}`;
        return element;
    });

    function mount(extra: Record<string, unknown> = {}, rows: Order[] = data) {
        renderer.mockClear();
        return createGrid<any>({
            data: rows,
            columns: [{ accessorKey: "name", header: "Name" }],
            masterDetail: true,
            detailCellRenderer: renderer as any,
            container: document.body,
            ...extra,
        }) as any;
    }
    const masters = (grid: HTMLElement) =>
        Array.from(grid.querySelectorAll<HTMLElement>(".grid-body .grid-row:not(.grid-row-detail)"));
    const details = (grid: HTMLElement) => Array.from(grid.querySelectorAll<HTMLElement>(".grid-row-detail"));
    const toggles = (grid: HTMLElement) => Array.from(grid.querySelectorAll<HTMLButtonElement>(".grid-detail-toggle"));
    /** WSX ignores rerender requests until two frames after the previous one. */
    const settle = () => new Promise((resolve) => setTimeout(resolve, 60));

    it("expands a detail after its master and collapses it again", async () => {
        const grid = mount();
        await waitFor(() => expect(toggles(grid)).toHaveLength(3));
        await settle();
        toggles(grid)[1].click();
        await waitFor(() => expect(details(grid)).toHaveLength(1));
        expect(details(grid)[0].textContent).toBe("Detail of Alpha");
        expect(details(grid)[0].previousElementSibling).toBe(masters(grid)[1]);
        expect(details(grid)[0].style.height).toBe("200px");
        expect(toggles(grid)[1].getAttribute("aria-expanded")).toBe("true");
        await settle();
        toggles(grid)[1].click();
        await waitFor(() => expect(details(grid)).toHaveLength(0));
    });

    it("respects isRowMaster, single mode and a detailRowHeight function", async () => {
        const grid = mount({
            isRowMaster: (order: Order) => order.name !== "Gamma",
            detailExpandMode: "single",
            detailRowHeight: ({ data: order }: { data: Order }) => (order.name === "Beta" ? 80 : Number.NaN),
        });
        await waitFor(() => expect(toggles(grid)).toHaveLength(2));
        await settle();
        toggles(grid)[0].click();
        await waitFor(() => expect(details(grid)[0]?.style.height).toBe("80px"));
        await settle();
        toggles(grid)[1].click();
        await waitFor(() => expect(details(grid)[0].style.height).toBe("200px"));
        expect(details(grid)).toHaveLength(1);
        expect(details(grid)[0].textContent).toBe("Detail of Alpha");
    });

    it("keeps the detail node and expansion across rerenders and sorting, without userId", async () => {
        const grid = mount({}, data.map(({ name }) => ({ name })));
        await waitFor(() => expect(toggles(grid)).toHaveLength(3));
        await settle();
        toggles(grid)[0].click();
        await waitFor(() => expect(details(grid)).toHaveLength(1));
        const node = grid.querySelector(".order-detail");
        await settle();
        toggles(grid)[2].click();
        await waitFor(() => expect(details(grid)).toHaveLength(2));
        expect(grid.querySelector(".order-detail")).toBe(node);
        await settle();
        (grid.querySelector(".grid-header-cell") as HTMLElement).click();
        await waitFor(() => expect(masters(grid)[0].textContent).toContain("Alpha"));
        await waitFor(() => expect(masters(grid)[1].nextElementSibling?.textContent).toBe("Detail of Beta"));
        expect(grid.querySelector(".order-detail")).toBeTruthy();
        expect(renderer).toHaveBeenCalledTimes(2);
    });

    it("keeps a sub-grid inside the detail and does not leak its events", async () => {
        const grid = mount({
            enableKeyboardNavigation: true,
            detailCellRenderer: () =>
                createGrid({ data: [{ userId: "c", name: "Child" }], columns: [{ accessorKey: "name", header: "Item" }] }),
        });
        await waitFor(() => expect(toggles(grid)).toHaveLength(3));
        await settle();
        toggles(grid)[0].click();
        await waitFor(() => expect(details(grid)[0]?.textContent).toContain("Child"));
        const outside = vi.fn();
        grid.addEventListener("keydown", outside);
        const childCell = details(grid)[0].querySelector(".grid-cell") as HTMLElement;
        childCell.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }));
        expect(outside).not.toHaveBeenCalled();
        // A parent rerender moves the sub-grid; it must not render a second copy of itself.
        await settle();
        toggles(grid)[1].click();
        await waitFor(() => expect(details(grid)).toHaveLength(2));
        await settle();
        const child = details(grid)[0].querySelector("wsx-ac-grid")!;
        expect(child.querySelectorAll(":scope > .ac-grid")).toHaveLength(1);
        expect(child.textContent).toContain("Child");
    });

    it("expands and collapses with arrow keys on the toggle column", async () => {
        const grid = mount({ enableKeyboardNavigation: true });
        await waitFor(() => expect(toggles(grid)).toHaveLength(3));
        const cell = () => masters(grid)[0].querySelector(".grid-cell") as HTMLElement;
        await settle();
        cell().dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }));
        await waitFor(() => expect(details(grid)).toHaveLength(1));
        await settle();
        cell().dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowLeft", bubbles: true }));
        await waitFor(() => expect(details(grid)).toHaveLength(0));
    });

    it("counts expanded details in the virtual scroll height", async () => {
        const many = Array.from({ length: 100 }, (_, index) => ({ userId: String(index), name: `Row ${index}` }));
        const grid = mount({ virtualization: { enabled: true, rowHeight: 30, overscan: 2 } }, many);
        const body = () => grid.querySelector(".grid-body") as HTMLElement;
        Object.defineProperty(HTMLElement.prototype, "clientHeight", { configurable: true, get: () => 300 });
        try {
            await waitFor(() => expect(toggles(grid).length).toBeGreaterThan(0));
            await settle();
            toggles(grid)[0].click();
            await waitFor(() => expect(details(grid)).toHaveLength(1));
            const spacers = () => [body().firstElementChild, body().lastElementChild] as HTMLElement[];
            const rendered = masters(grid).length;
            await waitFor(() =>
                expect(parseInt(spacers()[1].style.height)).toBe(100 * 30 + 200 - rendered * 30 - 200),
            );
        } finally {
            delete (HTMLElement.prototype as any).clientHeight;
        }
    });

    it("renders no master/detail DOM when disabled", async () => {
        const grid = mount({ masterDetail: false });
        await waitFor(() => expect(masters(grid)).toHaveLength(3));
        expect(toggles(grid)).toHaveLength(0);
    });
});
