// Inlined: the overlay lives on document.body and must be styled even without the stylesheet export.
import styles from "./GridMenu.css?inline";

export interface MenuEntry {
    id: string;
    label: string;
    disabled?: boolean;
    checked?: boolean;
    action?: () => void;
    /** A factory is re-read after a `keepOpen` activation so checked/disabled stay current. */
    children?: MenuNode[] | (() => MenuNode[]);
    keepOpen?: boolean;
}

export type MenuNode = MenuEntry | "separator";

export interface OpenMenuOptions {
    x: number;
    y: number;
    dir: "ltr" | "rtl";
    label: string;
    /** `restoreFocus` is false when the user clicked elsewhere. */
    onClose: (restoreFocus: boolean) => void;
}

/** Render an `<ac-grid-menu>` overlay on document.body. Returns a function that closes it. */
export function openGridMenu(nodes: MenuNode[], options: OpenMenuOptions): (restoreFocus?: boolean) => void {
    const host = document.createElement("ac-grid-menu");
    host.dir = options.dir;
    const openKey = options.dir === "rtl" ? "ArrowLeft" : "ArrowRight";
    const backKey = options.dir === "rtl" ? "ArrowRight" : "ArrowLeft";
    let closed = false;

    const close = (restoreFocus = true) => {
        if (closed) return;
        closed = true;
        document.removeEventListener("pointerdown", onOutside, true);
        host.remove();
        options.onClose(restoreFocus);
    };
    const onOutside = (event: Event) => {
        if (!host.contains(event.target as Node)) close(false);
    };

    const place = (menu: HTMLElement, x: number, y: number) => {
        const { width, height } = menu.getBoundingClientRect();
        menu.style.left = `${Math.max(0, Math.min(x, window.innerWidth - width))}px`;
        menu.style.top = `${Math.max(0, Math.min(y, window.innerHeight - height))}px`;
    };

    const enabledItems = (menu: HTMLElement) =>
        Array.from(menu.querySelectorAll<HTMLElement>(':scope > [role^="menuitem"]:not([aria-disabled="true"])'));

    const closeSubmenus = (menu: HTMLElement) => {
        while (menu.nextElementSibling) menu.nextElementSibling.remove();
        menu.querySelectorAll('[aria-expanded="true"]').forEach((item) => item.setAttribute("aria-expanded", "false"));
    };

    const build = (entries: MenuNode[], label: string, parent?: HTMLElement, source?: () => MenuNode[]): HTMLElement => {
        const menu = document.createElement("div");
        menu.className = "ac-grid-menu";
        menu.setAttribute("role", "menu");
        menu.setAttribute("aria-label", label);

        const fill = (list: MenuNode[]) => {
            menu.replaceChildren(...list.map((entry) => {
                if (entry === "separator") {
                    const divider = document.createElement("div");
                    divider.setAttribute("role", "separator");
                    return divider;
                }
                const item = document.createElement("button");
                item.type = "button";
                item.tabIndex = -1;
                item.dataset.menuId = entry.id;
                item.textContent = entry.label;
                item.setAttribute("role", entry.checked === undefined ? "menuitem" : "menuitemcheckbox");
                if (entry.checked !== undefined) item.setAttribute("aria-checked", String(entry.checked));
                if (entry.disabled) item.setAttribute("aria-disabled", "true");
                if (entry.children) {
                    item.setAttribute("aria-haspopup", "menu");
                    item.setAttribute("aria-expanded", "false");
                }

                const openSubmenu = () => {
                    if (!entry.children || entry.disabled) return;
                    closeSubmenus(menu);
                    const factory = typeof entry.children === "function" ? entry.children : undefined;
                    const submenu = build(factory ? factory() : entry.children as MenuNode[], entry.label, item, factory);
                    item.setAttribute("aria-expanded", "true");
                    const rect = item.getBoundingClientRect();
                    const width = submenu.getBoundingClientRect().width;
                    place(submenu, options.dir === "rtl" ? rect.left - width : rect.right, rect.top);
                    enabledItems(submenu)[0]?.focus();
                };

                item.addEventListener("pointerenter", () => {
                    item.focus();
                    if (!entry.children) closeSubmenus(menu);
                });
                item.addEventListener("click", () => {
                    if (entry.disabled) return;
                    if (entry.children) return openSubmenu();
                    if (entry.keepOpen && source) {
                        entry.action?.();
                        fill(source());
                        menu.querySelector<HTMLElement>(`[data-menu-id="${quoteAttribute(entry.id)}"]`)?.focus();
                        return;
                    }
                    close();
                    entry.action?.();
                });
                item.addEventListener("keydown", (event) => {
                    if (event.key === openKey && entry.children) {
                        event.preventDefault();
                        openSubmenu();
                    }
                });
                return item;
            }));
        };

        menu.addEventListener("keydown", (event) => {
            const items = enabledItems(menu);
            const index = items.indexOf(event.target as HTMLElement);
            const move = (next: number) => items[(next + items.length) % items.length]?.focus();
            if (event.key === "ArrowDown") move(index + 1);
            else if (event.key === "ArrowUp") move(index < 0 ? -1 : index - 1);
            else if (event.key === "Home") move(0);
            else if (event.key === "End") move(-1);
            else if (event.key === "Enter" || event.key === " ") (event.target as HTMLElement).click();
            else if (event.key === "Escape" || event.key === "Tab") close();
            else if (event.key === backKey && parent) {
                closeSubmenus(parent.parentElement!);
                parent.focus();
            } else return;
            // Handled here: suppress the button's native Enter/Space click and page scrolling.
            event.preventDefault();
            event.stopPropagation();
        });

        fill(entries);
        host.appendChild(menu);
        return menu;
    };

    // A right-click inside the menu must not open the browser menu over it.
    host.addEventListener("contextmenu", (event) => event.preventDefault());
    const style = document.createElement("style");
    style.textContent = styles;
    host.appendChild(style);
    document.body.appendChild(host);
    const root = build(nodes, options.label);
    place(root, options.x, options.y);
    enabledItems(root)[0]?.focus();
    document.addEventListener("pointerdown", onOutside, true);
    return close;
}

/** Escape a value for a quoted attribute selector (jsdom lacks CSS.escape). */
export function quoteAttribute(value: string): string {
    return value.replace(/["\\]/g, "\\$&");
}
