import styles from "./FilterMenu.css?inline";
import type {
    FilterCondition,
    MultiFilterModel,
    MultiFilterParams,
    SetFilterModel,
    SetFilterParams,
} from "../types/filtering";
import type { I18nManager } from "../i18n/manager";
import { isActiveFilter, isMultiFilterModel, isSetFilterModel, toSetKey } from "../utils/filter-functions";

/** Must match `.filter-set-row` height. */
const ROW_HEIGHT = 24;
/** Rows rendered at once: the 8 in view plus a margin on both sides. */
const WINDOW_ROWS = 14;
const OVERSCAN = 3;

const collator = new Intl.Collator(undefined, { numeric: true });

const node = <K extends keyof HTMLElementTagNameMap>(tag: K, className = "", text = "") => {
    const element = document.createElement(tag);
    element.className = className;
    element.textContent = text;
    return element;
};

const checkRow = (className: string, text: string) => {
    const label = node("label", className);
    const box = node("input");
    box.type = "checkbox";
    label.append(box, node("span", "", text));
    return { label, box };
};

export interface SetFilterOptions {
    values: () => readonly unknown[] | Promise<readonly unknown[]>;
    model?: SetFilterModel;
    /** "" means every value is selected, so nothing is filtered. */
    onChange: (model: SetFilterModel | "") => void;
    i18n: I18nManager;
}

/** Searchable checkbox list of the column values (RFC-0028). Only the rows in view are in the DOM. */
export function createSetFilter({ values, model, onChange, i18n }: SetFilterOptions): HTMLElement {
    const t = (key: string, fallback: string) => i18n.t(`grid.filter.${key}`, undefined, fallback);
    const root = node("div", "filter-set");
    const status = node("div", "filter-set-status", t("loading", "Loading…"));
    status.setAttribute("role", "status");
    root.append(status);

    const show = (keys: string[]) => {
        const selected = new Set(model?.values ?? keys);
        const blanks = t("blanks", "(Blanks)");
        let shown = keys;
        const rows = new Map<number, HTMLElement>();

        const search = node("input", "filter-input");
        search.type = "search";
        search.placeholder = t("search", "Search values");
        search.setAttribute("aria-label", search.placeholder);
        const all = checkRow("filter-set-all", t("selectAll", "Select all"));
        const list = node("div", "filter-set-list");
        const spacer = node("div", "filter-set-spacer");
        list.append(spacer);

        const emit = () =>
            onChange(
                keys.every((key) => selected.has(key))
                    ? ""
                    : { type: "set", values: keys.filter((key) => selected.has(key)) },
            );

        const syncAll = () => {
            const count = shown.filter((key) => selected.has(key)).length;
            all.box.checked = count > 0 && count === shown.length;
            all.box.indeterminate = count > 0 && count < shown.length;
        };

        const createRow = (index: number) => {
            const key = shown[index]!;
            const { label, box } = checkRow("filter-set-row", key === "" ? blanks : key);
            label.style.top = `${index * ROW_HEIGHT}px`;
            box.checked = selected.has(key);
            box.addEventListener("change", () => {
                if (box.checked) selected.add(key);
                else selected.delete(key);
                syncAll();
                emit();
            });
            return label;
        };

        /** Keeps rows that stay in view, so a focused checkbox survives scrolling. */
        const renderWindow = () => {
            const first = Math.max(0, Math.floor(list.scrollTop / ROW_HEIGHT) - OVERSCAN);
            const end = Math.min(shown.length, first + WINDOW_ROWS);
            for (const [index, row] of rows) {
                if (index < first || index >= end) {
                    row.remove();
                    rows.delete(index);
                }
            }
            let next: ChildNode | null = spacer.firstChild;
            for (let index = first; index < end; index++) {
                const row = rows.get(index);
                if (row) {
                    next = row.nextSibling;
                    continue;
                }
                const created = createRow(index);
                rows.set(index, created);
                spacer.insertBefore(created, next);
            }
        };

        const renderList = () => {
            rows.clear();
            spacer.replaceChildren();
            spacer.style.height = `${shown.length * ROW_HEIGHT}px`;
            status.textContent = shown.length ? "" : t("noMatches", "No matches");
            syncAll();
            renderWindow();
        };

        search.addEventListener("input", () => {
            const query = search.value.toLowerCase();
            shown = keys.filter((key) => (key || blanks).toLowerCase().includes(query));
            list.scrollTop = 0;
            renderList();
        });
        all.box.addEventListener("change", () => {
            for (const key of shown) {
                if (all.box.checked) selected.add(key);
                else selected.delete(key);
            }
            renderList();
            emit();
        });
        list.addEventListener("scroll", renderWindow);

        root.replaceChildren(search, all.label, list, status);
        renderList();
    };

    new Promise<readonly unknown[]>((resolve) => resolve(values()))
        .then((loaded) => show([...new Set(loaded.map(toSetKey))].sort(collator.compare)))
        .catch(() => {
            status.textContent = t("loadError", "Could not load values");
        });
    return root;
}

export interface AdvancedFilterOptions {
    kind: "set" | "multi";
    base: "text" | "number" | "date";
    column: unknown;
    params?: SetFilterParams | MultiFilterParams;
    value: unknown;
    /** AND / OR picked earlier: with no condition yet there is no filter model to hold it. */
    operator?: MultiFilterModel["operator"];
    onOperatorChange?: (operator: MultiFilterModel["operator"]) => void;
    /** Distinct-value source used when `params.values` is not given. */
    columnValues: () => readonly unknown[];
    onChange: (value: SetFilterModel | MultiFilterModel | "") => void;
    i18n: I18nManager;
}

/** The header menu body for `filter: "set"` and `filter: "multi"` columns. */
export function createAdvancedFilter(options: AdvancedFilterOptions): HTMLElement {
    const { kind, base, column, params, value, columnValues, onChange, i18n } = options;
    const provided = params?.values;
    const values = typeof provided === "function" ? provided : () => provided ?? columnValues();
    const setFilter = (model: unknown, change: SetFilterOptions["onChange"]) =>
        createSetFilter({ values, model: isSetFilterModel(model) ? model : undefined, onChange: change, i18n });

    const root = node("div", "filter-menu");
    // The portal has no WSX component to inject these styles.
    root.append(node("style", "", styles));
    if (kind === "set") {
        root.append(setFilter(value, onChange));
        return root;
    }

    const slots = (params as MultiFilterParams | undefined)?.filters ?? [base, base];
    const current = isMultiFilterModel(value) ? value : undefined;
    // A value set before the menu opened, e.g. through setColumnFilter, fills the first matching slot.
    const conditions: MultiFilterModel["conditions"] = slots.map((_, index) => current?.conditions[index] ?? "");
    if (!current && isActiveFilter(value)) {
        const slot = slots.findIndex((name) => (name === "set") === isSetFilterModel(value));
        if (slot >= 0) conditions[slot] = value as FilterCondition;
    }
    let operator = current?.operator ?? options.operator ?? "AND";
    const emit = () =>
        onChange(conditions.some(isActiveFilter) ? { type: "multi", operator, conditions: [...conditions] } : "");
    const change = (index: number) => (condition: FilterCondition | SetFilterModel | "") => {
        conditions[index] = condition;
        emit();
    };

    const join = node("select", "filter-operator");
    join.setAttribute("aria-label", i18n.t("grid.filter.combine", undefined, "Combine conditions"));
    for (const name of ["AND", "OR"] as const) {
        const option = node("option", "", i18n.t(`grid.filter.${name.toLowerCase()}`, undefined, name));
        option.value = name;
        join.append(option);
    }
    join.value = operator;
    join.addEventListener("change", () => {
        operator = join.value as MultiFilterModel["operator"];
        options.onOperatorChange?.(operator);
        emit();
    });

    slots.forEach((name, index) => {
        if (index === 1) root.append(join);
        if (name === "set") {
            root.append(setFilter(conditions[index], change(index)));
            return;
        }
        const input = document.createElement("wsx-ac-filter-input") as any;
        input.column = column;
        input.kind = name;
        input.i18n = i18n;
        input.value = conditions[index];
        input.onChange = change(index);
        root.append(input);
    });
    return root;
}
