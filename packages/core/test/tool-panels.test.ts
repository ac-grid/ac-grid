import { afterEach, describe, expect, it } from "vitest";
import { waitFor } from "@testing-library/dom";
import "../src/components/Grid.wsx";
import { createGrid, type CreateGridOptions } from "../src/utils/create-grid";
import { syncGridProperties } from "../src/utils/framework-bindings";

type Person = { userId: string; name: string; age: number };

const data: Person[] = [
    { userId: "1", name: "Grace", age: 40 },
    { userId: "2", name: "Ada", age: 30 },
    { userId: "3", name: "Alan", age: 20 },
];
const columns = [
    { id: "name", accessorKey: "name", header: "Name" },
    { id: "age", accessorKey: "age", header: "Age", filterType: "number" as const, aggregationFn: "sum" as const },
];

async function mount(options: Partial<CreateGridOptions<Person>> = {}) {
    const grid = createGrid<Person>({ data, columns, container: document.body, ...options }) as any;
    await waitFor(() => expect(grid.querySelector(".grid-cell")).toBeTruthy());
    return grid;
}

const find = <T extends HTMLElement = HTMLElement>(grid: HTMLElement, selector: string) =>
    grid.querySelector<T>(selector)!;
const tab = (grid: HTMLElement, id: string) => find(grid, `.grid-side-bar [data-panel="${id}"]`);
const statusText = (grid: HTMLElement, id: string) =>
    find(grid, `.grid-status-bar [data-status-panel="${id}"]`)?.textContent;
const rowCount = (grid: HTMLElement) => grid.querySelectorAll(".grid-body .grid-row").length;

/** WSX drops a rerender requested while the previous one is still settling (two frames). */
const settled = () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));

afterEach(() => document.body.replaceChildren());

describe("RFC-0027 side bar and status bar", () => {
    it("renders neither by default", async () => {
        const grid = await mount();
        expect(grid.querySelector(".grid-side-bar")).toBeNull();
        expect(grid.querySelector(".grid-status-bar")).toBeNull();
    });

    it("keeps both outside the virtualized viewport", async () => {
        const grid = await mount({ sideBar: true, statusBar: { statusPanels: ["rowCount"] } });
        expect(find(grid, ".grid-side-bar").closest(".grid-body")).toBeNull();
        expect(find(grid, ".grid-status-bar").closest(".grid-body")).toBeNull();
    });

    it("opens the default panel and toggles panels", async () => {
        const grid = await mount({ sideBar: { toolPanels: ["columns", "filters"], defaultToolPanel: "filters" } });
        expect(tab(grid, "filters").getAttribute("aria-expanded")).toBe("true");
        expect(grid.querySelector('[data-panel="aggregation"]')).toBeNull();
        tab(grid, "filters").click();
        await waitFor(() => expect(grid.querySelector(".grid-tool-panel")).toBeNull());
        await settled();
        grid.openToolPanel("columns");
        await waitFor(() => expect(find(grid, '.grid-tool-panel[data-tool-panel="columns"]')).toBeTruthy());
    });

    it("honours hiddenByDefault until the side bar is shown", async () => {
        const grid = await mount({ sideBar: { toolPanels: ["columns"], hiddenByDefault: true } });
        expect(grid.querySelector(".grid-side-bar")).toBeNull();
        grid.setSideBarVisible(true);
        await waitFor(() => expect(grid.querySelector(".grid-side-bar")).toBeTruthy());
    });

    it("hides a column from the columns panel but never the last one", async () => {
        const grid = await mount({ sideBar: { toolPanels: ["columns"], defaultToolPanel: "columns" } });
        find<HTMLInputElement>(grid, '[data-panel-column="age"] input').click();
        await waitFor(() => expect(grid.querySelector('.grid-cell[data-column-id="age"]')).toBeNull());
        await waitFor(() => expect(find<HTMLInputElement>(grid, '[data-panel-column="name"] input').disabled).toBe(true));
        expect(find<HTMLInputElement>(grid, '[data-panel-column="age"] input').checked).toBe(false);
    });

    it("filters rows from the filters panel and counts them", async () => {
        const grid = await mount({
            sideBar: { toolPanels: ["filters"], defaultToolPanel: "filters" },
            statusBar: { statusPanels: ["rowCount", "aggregation"] },
        });
        expect(statusText(grid, "rowCount")).toBe("Rows: 3");
        expect(statusText(grid, "aggregation")).toContain("Age (sum): 90");
        const input = find<HTMLInputElement>(grid, '[data-panel-column="name"] input');
        input.focus();
        input.value = "a";
        input.dispatchEvent(new Event("input", { bubbles: true }));
        input.value = "al";
        input.dispatchEvent(new Event("input", { bubbles: true }));
        await waitFor(() => expect(rowCount(grid)).toBe(1));
        await waitFor(() => expect(statusText(grid, "rowCount")).toBe("Rows: 1 of 3"));
        expect(statusText(grid, "aggregation")).toContain("Age (sum): 20");
    });

    it("keeps the operator of an existing filter", async () => {
        const grid = await mount({ sideBar: { toolPanels: ["filters"], defaultToolPanel: "filters" } });
        grid.setColumnFilter("age", { value: "25", operator: "greaterThan" });
        await waitFor(() => expect(find<HTMLInputElement>(grid, '[data-panel-column="age"] input').value).toBe("25"));
        const input = find<HTMLInputElement>(grid, '[data-panel-column="age"] input');
        input.value = "35";
        input.dispatchEvent(new Event("input", { bubbles: true }));
        expect(grid.getFilterState().columnFilters.age).toEqual({ value: "35", operator: "greaterThan" });
    });

    it("changes and clears the aggregation", async () => {
        const grid = await mount({
            sideBar: { toolPanels: ["aggregation"], defaultToolPanel: "aggregation" },
            statusBar: { statusPanels: ["aggregation"] },
        });
        const choose = (value: string) => {
            const select = find<HTMLSelectElement>(grid, '[data-panel-column="age"] select');
            select.value = value;
            select.dispatchEvent(new Event("change", { bubbles: true }));
        };
        choose("avg");
        await waitFor(() => expect(statusText(grid, "aggregation")).toContain("Age (avg): 30"));
        await settled();
        choose("");
        await waitFor(() => expect(statusText(grid, "aggregation")).not.toContain("Age"));
    });

    it("applies the chosen aggregation to group rows", async () => {
        const grid = await mount({
            grouping: { enabled: true, initialGrouping: ["name"] },
            sideBar: { toolPanels: ["aggregation"], defaultToolPanel: "aggregation" },
        });
        const select = find<HTMLSelectElement>(grid, '[data-panel-column="age"] select');
        select.value = "count";
        select.dispatchEvent(new Event("change", { bubbles: true }));
        await waitFor(() =>
            expect(find(grid, '.grid-body .grid-cell[data-column-id="age"]').textContent).toBe("1"),
        );
    });

    it("reaches framework adapters through gridProps and can be removed", async () => {
        const grid = await mount();
        syncGridProperties(grid, { data, columns, gridProps: { sideBar: true, statusBar: { statusPanels: ["rowCount"] } } });
        await waitFor(() => expect(grid.querySelector(".grid-side-bar")).toBeTruthy());
        await settled();
        syncGridProperties(grid, { data, columns });
        await waitFor(() => expect(grid.querySelector(".grid-side-bar")).toBeNull());
        expect(grid.querySelector(".grid-status-bar")).toBeNull();
    });
});
