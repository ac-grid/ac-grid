import { afterEach, describe, expect, it, vi } from "vitest";
import { waitFor } from "@testing-library/dom";
import "../src/components/Grid.wsx";
import { createGrid, type CreateGridOptions } from "../src/utils/create-grid";
import { openGridMenu, type MenuNode } from "../src/components/GridMenu";

type Person = { userId: string; name: string; age: number };

const data: Person[] = [
    { userId: "1", name: "Grace", age: 45 },
    { userId: "2", name: "Ada", age: 36 },
];
const columns = [
    { id: "name", accessorKey: "name", header: "Name" },
    { id: "age", accessorKey: "age", header: "Age" },
];

async function mount(options: Partial<CreateGridOptions<Person>> = {}) {
    const grid = createGrid<Person>({ data, columns, container: document.body, ...options }) as any;
    await waitFor(() => expect(grid.querySelector(".grid-cell")).toBeTruthy());
    return grid;
}

const cell = (grid: HTMLElement, row: string, column: string) =>
    grid.querySelector<HTMLElement>(`.grid-cell[data-row-id="${row}"][data-column-id="${column}"]`)!;
const menuButton = (grid: HTMLElement, column: string) =>
    grid.querySelector<HTMLElement>(`[role="columnheader"][data-column-id="${column}"] .column-menu-button`)!;
const items = (menu = 0) =>
    Array.from(document.querySelectorAll('[role="menu"]')[menu]?.querySelectorAll<HTMLElement>('[role^="menuitem"]') ?? []);
const ids = (menu = 0) => items(menu).map((item) => item.dataset.menuId);
const item = (id: string) => document.querySelector<HTMLElement>(`ac-grid-menu [data-menu-id="${id}"]`)!;
const rightClick = (element: HTMLElement) => {
    const event = new MouseEvent("contextmenu", { bubbles: true, cancelable: true });
    element.dispatchEvent(event);
    return event;
};
const key = (name: string, target = document.activeElement as Element, init: KeyboardEventInit = {}) =>
    target.dispatchEvent(new KeyboardEvent("keydown", { key: name, bubbles: true, cancelable: true, ...init }));
const headers = (grid: HTMLElement) =>
    Array.from(grid.querySelectorAll<HTMLElement>('[role="columnheader"]')).map((element) => element.dataset.columnId);

afterEach(() => {
    document.body.replaceChildren();
    vi.restoreAllMocks();
});

describe("RFC-0026 context menu", () => {
    it("shows only applicable default actions", async () => {
        const grid = await mount();
        expect(rightClick(cell(grid, "1", "name")).defaultPrevented).toBe(true);
        expect(ids()).toEqual(["exportCsv"]);
    });

    it("copies with and without headers, exports and pins", async () => {
        const copyToClipboard = vi.fn();
        const grid = await mount({
            clipboard: { suppressClipboardApi: true, copyToClipboard },
            pinning: { enabled: true },
        });
        const exportSpy = vi.spyOn(grid, "exportToCSV").mockImplementation(() => {});

        rightClick(cell(grid, "1", "name"));
        expect(ids()).toEqual(["copy", "copyWithHeaders", "exportCsv", "pinLeft", "pinRight"]);
        item("copy").click();
        expect(copyToClipboard).toHaveBeenLastCalledWith("Grace");
        expect(document.querySelector("ac-grid-menu")).toBeNull();

        rightClick(cell(grid, "1", "name"));
        item("copyWithHeaders").click();
        expect(copyToClipboard).toHaveBeenLastCalledWith("Name\r\nGrace");

        rightClick(cell(grid, "1", "name"));
        item("exportCsv").click();
        expect(exportSpy).toHaveBeenCalledOnce();

        rightClick(cell(grid, "1", "name"));
        item("pinLeft").click();
        expect(grid.getPinnedColumns().left).toEqual(["name"]);
        await waitFor(() => expect(cell(grid, "1", "name").dataset.pinned).toBe("left"));
        rightClick(cell(grid, "1", "name"));
        expect(ids()).toContain("unpin");
        expect(ids()).not.toContain("pinLeft");
        item("unpin").click();
        expect(grid.getPinnedColumns().left).toEqual([]);
    });

    it("replaces defaults with custom items and passes row context", async () => {
        const action = vi.fn();
        const disabled = vi.fn();
        const grid = await mount({
            getContextMenuItems: () => [
                "separator",
                { id: "open", label: "Open", action },
                "separator",
                { id: "locked", label: "Locked", disabled: true, action: disabled },
                { id: "flag", label: "Flag", checked: true },
                { id: "more", label: "More", children: [{ id: "child", label: "Child", action }] },
                "nope" as never,
                "separator",
            ],
        });
        rightClick(cell(grid, "2", "age"));
        expect(ids()).toEqual(["open", "locked", "flag", "more"]);
        expect(document.querySelectorAll('ac-grid-menu [role="separator"]')).toHaveLength(1);
        expect(item("flag").getAttribute("role")).toBe("menuitemcheckbox");
        expect(item("flag").getAttribute("aria-checked")).toBe("true");
        expect(item("locked").getAttribute("aria-disabled")).toBe("true");
        item("locked").click();
        expect(disabled).not.toHaveBeenCalled();

        item("more").click();
        expect(ids(1)).toEqual(["child"]);
        item("child").click();
        expect(action).toHaveBeenLastCalledWith(
            expect.objectContaining({ api: grid, data: data[1], rowIndex: 1, value: 36 }),
        );
    });

    it("is suppressed by an empty result", async () => {
        const grid = await mount({ getContextMenuItems: () => [], getMainMenuItems: () => [] });
        expect(rightClick(cell(grid, "1", "name")).defaultPrevented).toBe(false);
        menuButton(grid, "name").click();
        expect(document.querySelector("ac-grid-menu")).toBeNull();
    });

    it("closes on an outside press", async () => {
        const grid = await mount();
        rightClick(cell(grid, "1", "name"));
        document.body.dispatchEvent(new Event("pointerdown", { bubbles: true }));
        expect(document.querySelector("ac-grid-menu")).toBeNull();
    });

    it("opens from the keyboard, navigates, dismisses with Escape and restores focus", async () => {
        const action = vi.fn();
        const grid = await mount({
            enableKeyboardNavigation: true,
            getContextMenuItems: () => [
                { id: "a", label: "A" },
                { id: "off", label: "Off", disabled: true },
                { id: "b", label: "B", action, },
                { id: "sub", label: "Sub", children: [{ id: "c", label: "C" }] },
            ],
        });
        const origin = cell(grid, "1", "name");
        origin.focus();
        key("F10", origin, { shiftKey: true });
        expect(document.activeElement).toBe(item("a"));
        key("ArrowDown");
        expect(document.activeElement).toBe(item("b"));
        key("End");
        expect(document.activeElement).toBe(item("sub"));
        key("ArrowRight");
        expect(document.activeElement).toBe(item("c"));
        key("ArrowLeft");
        expect(document.activeElement).toBe(item("sub"));
        key("ArrowDown");
        key("ArrowDown");
        expect(document.activeElement).toBe(item("b"));
        key("Enter");
        expect(action).toHaveBeenCalledOnce();

        cell(grid, "1", "name").focus();
        key("ContextMenu");
        key("Escape");
        expect(document.querySelector("ac-grid-menu")).toBeNull();
        expect(document.activeElement).toBe(cell(grid, "1", "name"));
    });
});

describe("RFC-0026 column menu", () => {
    it("sorts, clears sorting and auto-sizes", async () => {
        const grid = await mount();
        const autoSize = vi.spyOn(grid, "autoSizeColumn");
        menuButton(grid, "name").click();
        expect(ids()).toEqual(["sortAscending", "sortDescending", "autoSize", "chooseColumns"]);
        item("sortDescending").click();
        expect(grid.getSorting()).toEqual([{ id: "name", desc: true }]);

        await waitFor(() => expect(menuButton(grid, "name")).toBeTruthy());
        menuButton(grid, "name").click();
        item("clearSort").click();
        expect(grid.getSorting()).toEqual([]);

        menuButton(grid, "name").click();
        item("autoSize").click();
        expect(autoSize).toHaveBeenCalledWith("name");
    });

    it("hides and restores columns in order and keeps the last one", async () => {
        const grid = await mount();
        menuButton(grid, "name").click();
        item("chooseColumns").click();
        expect(ids(1)).toEqual(["name", "age"]);
        expect(items(1).map((entry) => entry.getAttribute("aria-checked"))).toEqual(["true", "true"]);

        item("name").click();
        await waitFor(() => expect(headers(grid)).toEqual(["age"]));
        expect(grid.querySelector('.grid-cell[data-column-id="name"]')).toBeNull();
        expect(item("name").getAttribute("aria-checked")).toBe("false");
        expect(item("age").getAttribute("aria-disabled")).toBe("true");
        item("age").click();
        expect(headers(grid)).toEqual(["age"]);

        // WSX ignores state changes until its previous render finishes (two animation frames).
        await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
        item("name").click();
        await waitFor(() => expect(headers(grid)).toEqual(["name", "age"]));
        expect(grid.getState()).not.toHaveProperty("columnVisibility");
    });

    it("opens from the header with the keyboard and returns focus to the button", async () => {
        const grid = await mount();
        const button = menuButton(grid, "age");
        button.focus();
        key("ContextMenu", button);
        expect(document.querySelector("ac-grid-menu")).toBeTruthy();
        key("Escape");
        expect(document.activeElement).toBe(menuButton(grid, "age"));
    });

    it("uses custom main menu items with column context and removes the menu with the grid", async () => {
        const getMainMenuItems = vi.fn(() => [{ id: "x", label: "X" }]);
        const grid = await mount({ getMainMenuItems });
        menuButton(grid, "age").click();
        expect(ids()).toEqual(["x"]);
        expect(getMainMenuItems.mock.calls[0]).toEqual([expect.objectContaining({ api: grid })]);
        grid.remove();
        expect(document.querySelector("ac-grid-menu")).toBeNull();
    });
});

describe("openGridMenu", () => {
    const open = (nodes: MenuNode[], dir: "ltr" | "rtl" = "ltr") => {
        const onClose = vi.fn();
        const close = openGridMenu(nodes, { x: 0, y: 0, dir, label: "Menu", onClose });
        return { close, onClose };
    };
    const menus = () => document.querySelectorAll('[role="menu"]');
    const parentNode: MenuNode = { id: "sub", label: "Sub", children: [{ id: "c", label: "C" }] };
    const enter = (id: string) => item(id).dispatchEvent(new Event("pointerenter"));

    it("mirrors the submenu keys in right-to-left grids", () => {
        open([parentNode], "rtl");
        key("ArrowRight");
        expect(menus()).toHaveLength(1);
        key("ArrowLeft");
        expect(document.activeElement).toBe(item("c"));
        key("ArrowRight");
        expect(document.activeElement).toBe(item("sub"));
        expect(menus()).toHaveLength(1);
        expect(item("sub").getAttribute("aria-expanded")).toBe("false");
    });

    it("notifies onClose once however often it is closed", () => {
        const { close, onClose } = open([{ id: "a", label: "A" }]);
        close();
        close();
        expect(onClose.mock.calls).toEqual([[true]]);
    });

    it("stays open on a press inside and suppresses the browser menu", () => {
        const { onClose } = open([{ id: "a", label: "A" }]);
        item("a").dispatchEvent(new Event("pointerdown", { bubbles: true }));
        expect(onClose).not.toHaveBeenCalled();
        expect(rightClick(document.querySelector<HTMLElement>("ac-grid-menu")!).defaultPrevented).toBe(true);
    });

    it("does not open the submenu of a disabled item", () => {
        open([{ id: "off", label: "Off", disabled: true, children: [{ id: "c", label: "C" }] }]);
        key("ArrowRight", item("off"));
        expect(menus()).toHaveLength(1);
        expect(item("off").getAttribute("aria-expanded")).toBe("false");
    });

    it("follows the pointer and closes the submenu only over a leaf item", () => {
        open([parentNode, { id: "leaf", label: "Leaf" }]);
        item("sub").click();
        enter("sub");
        expect(document.activeElement).toBe(item("sub"));
        expect(menus()).toHaveLength(2);
        enter("leaf");
        expect(document.activeElement).toBe(item("leaf"));
        expect(menus()).toHaveLength(1);
        expect(item("sub").getAttribute("aria-expanded")).toBe("false");
    });

    it("wraps upwards with ArrowUp and jumps to the first item with Home", () => {
        open([{ id: "a", label: "A" }, { id: "b", label: "B" }, { id: "d", label: "D" }]);
        key("ArrowUp");
        expect(document.activeElement).toBe(item("d"));
        key("ArrowUp");
        expect(document.activeElement).toBe(item("b"));
        key("Home");
        expect(document.activeElement).toBe(item("a"));
        // From the menu itself no item is current, so ArrowUp starts at the end.
        key("ArrowUp", menus()[0]);
        expect(document.activeElement).toBe(item("d"));
    });
});
