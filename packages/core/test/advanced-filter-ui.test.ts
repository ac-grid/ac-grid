import { afterEach, describe, expect, it, vi } from "vitest";
import "../src/components/Grid.wsx";
import { createAdvancedFilter, createSetFilter } from "../src/components/advanced-filter";
import { defaultI18nManager as i18n } from "../src/i18n/manager";
import { createGrid } from "../src/utils/create-grid";

const tick = (ms = 60) => new Promise((resolve) => setTimeout(resolve, ms));
afterEach(() => {
    document.body.innerHTML = "";
});

const mount = async (element: HTMLElement) => {
    document.body.append(element);
    await tick();
    return element;
};
const rows = (el: ParentNode) => [...el.querySelectorAll<HTMLElement>(".filter-set-row")];
const labels = (el: ParentNode) => rows(el).map((row) => row.textContent);
const box = (el: ParentNode, text: string) =>
    rows(el).find((row) => row.textContent === text)!.querySelector("input")!;
const selectAll = (el: ParentNode) => el.querySelector<HTMLInputElement>(".filter-set-all input")!;
const type = (input: HTMLInputElement | HTMLSelectElement, value: string, event = "input") => {
    input.value = value;
    input.dispatchEvent(new Event(event, { bubbles: true }));
};

describe("RFC-0028 set filter list", () => {
    it("lists distinct sorted values and emits the selection", async () => {
        const onChange = vi.fn();
        const el = await mount(createSetFilter({ values: () => ["b10", "b2", "b2", null], onChange, i18n }));
        expect(labels(el)).toEqual(["(Blanks)", "b2", "b10"]);

        box(el, "b2").click();
        expect(onChange).toHaveBeenLastCalledWith({ type: "set", values: ["", "b10"] });
        expect(selectAll(el).indeterminate).toBe(true);
        box(el, "b2").click();
        expect(onChange).toHaveBeenLastCalledWith("");

        selectAll(el).click();
        expect(onChange).toHaveBeenLastCalledWith({ type: "set", values: [] });
        expect(rows(el).every((row) => !row.querySelector("input")!.checked)).toBe(true);
        selectAll(el).click();
        expect(onChange).toHaveBeenLastCalledWith("");
    });

    it("searches, and select all then applies to the matches only", async () => {
        const onChange = vi.fn();
        const model = { type: "set" as const, values: [] };
        const el = await mount(createSetFilter({ values: () => ["ant", "bee", ""], model, onChange, i18n }));
        const search = el.querySelector<HTMLInputElement>("input[type=search]")!;
        type(search, "AN");
        expect(labels(el)).toEqual(["(Blanks)", "ant"]);
        selectAll(el).click();
        expect(onChange).toHaveBeenLastCalledWith({ type: "set", values: ["", "ant"] });
        type(search, "zzz");
        expect(rows(el)).toEqual([]);
        expect(el.querySelector(".filter-set-status")!.textContent).toBe("No matches");
    });

    it("keeps only the rows near the view in the DOM", async () => {
        const values = Array.from({ length: 10_000 }, (_, index) => `v${index}`);
        const el = await mount(createSetFilter({ values: () => values, onChange: () => {}, i18n }));
        const list = el.querySelector<HTMLElement>(".filter-set-list")!;
        expect(rows(el)).toHaveLength(14);
        expect(el.querySelector<HTMLElement>(".filter-set-spacer")!.style.height).toBe("240000px");
        const scrollTo = (top: number) => {
            list.scrollTop = top;
            list.dispatchEvent(new Event("scroll"));
        };
        const kept = box(el, "v8");
        scrollTo(24 * 8);
        expect(box(el, "v8")).toBe(kept);
        expect(labels(el)[0]).toBe("v5");
        scrollTo(24 * 5);
        expect(labels(el).slice(0, 3)).toEqual(["v2", "v3", "v4"]);
        scrollTo(24 * 9_999);
        expect(labels(el).at(-1)).toBe("v9999");
    });

    it("waits for async values and reports a failed load", async () => {
        let resolve!: (values: string[]) => void;
        const pending = new Promise<string[]>((done) => (resolve = done));
        const el = await mount(createSetFilter({ values: () => pending, onChange: () => {}, i18n }));
        expect(el.textContent).toContain("Loading");
        resolve(["x"]);
        await tick();
        expect(labels(el)).toEqual(["x"]);

        const failed = await mount(
            createSetFilter({ values: () => Promise.reject(new Error("offline")), onChange: () => {}, i18n }),
        );
        expect(failed.textContent).toBe("Could not load values");
    });
});

describe("RFC-0028 multi filter menu", () => {
    const common = { column: { columnDef: {} }, base: "text" as const, columnValues: () => ["a", "b"], i18n };
    const inputs = (el: ParentNode) => [...el.querySelectorAll<HTMLInputElement>("input.filter-input:not([type=search])")];

    it("combines two conditions with AND / OR", async () => {
        const onChange = vi.fn();
        const el = await mount(createAdvancedFilter({ ...common, kind: "multi", value: "", onChange }));
        const [first, second] = inputs(el);
        type(first!, "a");
        await tick();
        type(second!, "b");
        await tick();
        type(el.querySelector("select")!, "OR", "change");
        expect(onChange).toHaveBeenLastCalledWith({
            type: "multi",
            operator: "OR",
            conditions: [
                { value: "a", operator: "contains" },
                { value: "b", operator: "contains" },
            ],
        });
        type(first!, "");
        await tick();
        type(second!, "");
        expect(onChange).toHaveBeenLastCalledWith("");
    });

    it("restores a model and puts an earlier plain value in the matching slot", async () => {
        const params = { filters: ["set", "number"] as Array<"set" | "number">, values: ["q"] };
        const set = { type: "set" as const, values: [] };
        const restored = await mount(
            createAdvancedFilter({
                ...common,
                kind: "multi",
                params,
                value: { type: "multi", operator: "OR", conditions: [set, { value: "3", operator: "equals" }] },
                onChange: () => {},
            }),
        );
        expect(restored.querySelector("select")!.value).toBe("OR");
        expect(box(restored, "q").checked).toBe(false);
        expect(inputs(restored).at(-1)!.value).toBe("3");

        const onChange = vi.fn();
        const seeded = await mount(createAdvancedFilter({ ...common, kind: "multi", params, value: "7", onChange }));
        expect(inputs(seeded).at(-1)!.value).toBe("7");
        box(seeded, "q").click();
        expect(onChange.mock.lastCall![0].conditions).toEqual([{ type: "set", values: [] }, "7"]);
    });

    it("drops an earlier value that fits no slot, and falls back to the column values", async () => {
        const onChange = vi.fn();
        const params = { filters: ["set"] as Array<"set"> };
        const el = await mount(createAdvancedFilter({ ...common, kind: "multi", params, value: "x", onChange }));
        expect(labels(el)).toEqual(["a", "b"]);
        box(el, "a").click();
        expect(onChange.mock.lastCall![0].conditions).toEqual([{ type: "set", values: ["b"] }]);
    });

    it("renders a set filter alone, from static values", async () => {
        const el = await mount(
            createAdvancedFilter({ ...common, kind: "set", params: { values: ["s"] }, value: "", onChange: () => {} }),
        );
        expect(labels(el)).toEqual(["s"]);

        const loaded = await mount(
            createAdvancedFilter({ ...common, kind: "set", params: { values: async () => ["z"] }, value: "", onChange: () => {} }),
        );
        expect(labels(loaded)).toEqual(["z"]);
    });
});

describe("RFC-0028 grid", () => {
    const data = [
        { name: "Ann", team: "red", age: 20 },
        { name: "Bob", team: "blue", age: 30 },
        { name: "Cy", team: "red", age: 40 },
    ];
    const columns = [
        { id: "name", accessorKey: "name", header: "Name" },
        { id: "team", accessorKey: "team", header: "Team", filter: "agSetColumnFilter" as const },
        { id: "age", accessorKey: "age", header: "Age", filter: "number" as const },
    ];
    const names = (grid: Element) =>
        [...grid.querySelectorAll('.grid-body .grid-cell[data-column-id="name"]')].map((cell) => cell.textContent?.trim());

    it("filters from the header menu and alongside a text filter", async () => {
        const host = document.createElement("div");
        document.body.append(host);
        const grid = createGrid({ data, columns, filtering: { enabled: true } }) as any;
        grid.enableFloatingFilter = true;
        host.append(grid);
        await tick(150);

        expect(grid.querySelectorAll(".floating-filter-row wsx-ac-filter-input")).toHaveLength(2);

        grid.querySelector('[data-column-id="team"] wsx-ac-filter-icon')!.parentElement!.click();
        await tick(150);
        const menu = document.querySelector(".ac-grid-filter-menu-portal")!;
        expect(labels(menu)).toEqual(["blue", "red"]);
        box(menu, "blue").click();
        await tick(150);
        expect(names(grid)).toEqual(["Ann", "Cy"]);

        grid.setColumnFilter("age", { value: "30", valueTo: "50", operator: "inRange" });
        await tick(150);
        expect(names(grid)).toEqual(["Cy"]);
        expect(grid.getFilterState().columnFilters.team).toEqual({ type: "set", values: ["red"] });
    });

    it("applies what is typed in the header menu, and keeps it after the input commits", async () => {
        const grid = createGrid({ data, columns, filtering: { enabled: true } }) as any;
        document.body.append(grid);
        await tick(150);
        grid.querySelector('[data-column-id="age"] wsx-ac-filter-icon')!.parentElement!.click();
        await tick(150);
        const input = document.querySelector<HTMLInputElement>(".ac-grid-filter-menu-portal input.filter-input")!;
        type(input, "30");
        input.dispatchEvent(new Event("change", { bubbles: true }));
        await tick(150);
        expect(grid.getFilterState().columnFilters.age).toEqual({ value: "30", operator: "equals" });

        const dropdown = document.querySelector(".ac-grid-filter-menu-portal wsx-ac-dropdown") as any;
        dropdown.onChange("greaterThan");
        await tick(150);
        expect(names(grid)).toEqual(["Cy"]);
    });

    it("keeps an OR choice made before any condition, across reopening the menu", async () => {
        const grid = createGrid({
            data,
            columns: [columns[0]!, { ...columns[1]!, filter: "multi" as const }],
            filtering: { enabled: true },
        }) as any;
        document.body.append(grid);
        await tick(150);
        const toggleMenu = async () => {
            grid.querySelector('[data-column-id="team"] wsx-ac-filter-icon')!.parentElement!.click();
            await tick(150);
        };
        const join = () =>
            document.querySelector<HTMLSelectElement>('.ac-grid-filter-menu-portal select[aria-label="Combine conditions"]');

        await toggleMenu();
        type(join()!, "OR", "change");
        await toggleMenu();
        expect(join()).toBeNull();
        await toggleMenu();
        expect(join()!.value).toBe("OR");
        expect(grid.getFilterState().columnFilters.team).toBe("");
    });
});
