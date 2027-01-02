import type { FilterCondition, MultiFilterModel, SetFilterModel } from "../types/filtering";
import type { ComponentType } from "../types/components";

/**
 * 尝试从字符串解析 FilterCondition（如 JSON）
 * 用于兼容跨自定义元素时被序列化的情况
 */
const parseFilterConditionFromString = (
  s: string,
  defaultOperator: FilterCondition["operator"],
): FilterCondition | null => {
  const trimmed = s.trim();
  if (trimmed.startsWith("{") && trimmed.includes("value") && trimmed.includes("operator")) {
    try {
      const parsed = JSON.parse(s) as {
        value?: unknown;
        valueTo?: unknown;
        operator?: FilterCondition["operator"];
      };
      if (parsed && typeof parsed.value !== "undefined") {
        return {
          value: String(parsed.value ?? ""),
          operator: parsed.operator ?? defaultOperator,
          ...(parsed.valueTo !== undefined && { valueTo: String(parsed.valueTo) }),
        };
      }
    } catch {
      // 非合法 JSON，当作普通字符串
    }
  }
  return null;
};

/**
 * 将过滤值统一转换为 FilterCondition 对象
 * 向后兼容：简单字符串、JSON 字符串、对象均支持
 */
export const toFilterCondition = (
  filterValue: FilterCondition | string | unknown,
  defaultOperator: FilterCondition["operator"],
): FilterCondition => {
  if (typeof filterValue === "string") {
    const parsed = parseFilterConditionFromString(filterValue, defaultOperator);
    if (parsed) return parsed;
    return { value: filterValue, operator: defaultOperator };
  }
  if (
    filterValue &&
    typeof filterValue === "object" &&
    "operator" in filterValue &&
    "value" in filterValue
  ) {
    return filterValue as FilterCondition;
  }
  // 处理 null/undefined
  if (filterValue == null || filterValue === "") {
    return { value: "", operator: defaultOperator };
  }
  return { value: String(filterValue), operator: defaultOperator };
};

export const isSetFilterModel = (value: unknown): value is SetFilterModel =>
  (value as SetFilterModel | null | undefined)?.type === "set";

export const isMultiFilterModel = (value: unknown): value is MultiFilterModel =>
  (value as MultiFilterModel | null | undefined)?.type === "multi";

/** The string a cell is matched by in a set filter. */
export const toSetKey = (value: unknown): string => String(value ?? "");

/** Whether a stored column filter narrows the rows at all. */
export const isActiveFilter = (value: unknown): boolean => {
  if (value == null || value === "") return false;
  if (isSetFilterModel(value)) return true;
  if (isMultiFilterModel(value)) return value.conditions.some(isActiveFilter);
  if (typeof value !== "object") return true;
  const { operator, value: from, valueTo } = value as FilterCondition;
  return (
    operator === "blank" ||
    operator === "notBlank" ||
    (from ?? "") !== "" ||
    (operator === "inRange" && (valueTo ?? "") !== "")
  );
};

type BuiltinFilterFn = (row: any, columnId: string, filterValue: unknown) => boolean;

/** Handles set and multi models, and hands plain conditions to `base`. */
const withModels = (base: BuiltinFilterFn): BuiltinFilterFn => {
  const filter: BuiltinFilterFn = (row, columnId, filterValue) => {
    if (isSetFilterModel(filterValue)) {
      return filterValue.values.includes(toSetKey(row.getValue(columnId)));
    }
    if (!isMultiFilterModel(filterValue)) return base(row, columnId, filterValue);
    const active = filterValue.conditions.filter(isActiveFilter);
    if (active.length === 0) return true;
    const matches = (condition: unknown) => {
      // A text operator on a number or date column compares the cell as text.
      const textual = TEXT_ONLY_OPERATORS.includes((condition as FilterCondition).operator);
      return (textual ? defaultTextFilter : filter)(row, columnId, condition);
    };
    return filterValue.operator === "OR" ? active.some(matches) : active.every(matches);
  };
  return filter;
};

const TEXT_ONLY_OPERATORS = ["contains", "notContains", "startsWith", "endsWith", "notEqual"];

export type ColumnFilterKind = "text" | "number" | "date" | "set" | "multi" | "custom";

export interface ResolvedColumnFilter {
  kind: ColumnFilterKind;
  /** How plain conditions compare. */
  base: "text" | "number" | "date";
  component?: ComponentType;
}

const FILTER_KINDS: readonly string[] = ["text", "number", "date", "set", "multi", "custom"];

const toBase = (kind: unknown): ResolvedColumnFilter["base"] | undefined =>
  kind === "number" || kind === "date" || kind === "text" ? kind : undefined;

/** Reads `filter`, `filterType`, `filterParams` and `filterComponent` off a column definition. */
export const resolveColumnFilter = (column: object): ResolvedColumnFilter => {
  const { filter, filterType, filterParams, filterComponent } = column as {
    filter?: ComponentType;
    filterType?: ColumnFilterKind;
    filterParams?: { filters?: string[] };
    filterComponent?: ComponentType;
  };
  const named =
    filter === "agSetColumnFilter"
      ? "set"
      : typeof filter === "string" && FILTER_KINDS.includes(filter)
        ? (filter as ColumnFilterKind)
        : undefined;
  const component = filterComponent ?? (named ? undefined : filter);
  const kind = named ?? filterType ?? "text";
  const child = kind === "multi" ? filterParams?.filters?.find((name) => name !== "set") : undefined;
  const base = toBase(kind) ?? toBase(filterType) ?? toBase(child) ?? "text";
  return { kind, base, ...(component && { component }) };
};

/**
 * 文本列过滤函数
 * 支持所有文本操作符：contains, notContains, equals, notEqual, startsWith, endsWith, blank, notBlank
 */
const textFilter = (
  row: any,
  columnId: string,
  filterValue: FilterCondition | string | unknown,
) => {
  const condition = toFilterCondition(filterValue, "contains");
  const rawValue = row.getValue(columnId);
  const rowValue = String(rawValue ?? "").toLowerCase();
  const searchTerm = (condition.value ?? "").toLowerCase();

  // 如果搜索词为空且操作符不是 blank/notBlank，不过滤（显示所有行）
  if (
    searchTerm === "" &&
    condition.operator !== "blank" &&
    condition.operator !== "notBlank"
  ) {
    return true;
  }

  switch (condition.operator) {
    case "equals":
      return rowValue === searchTerm;
    case "startsWith":
      return rowValue.startsWith(searchTerm);
    case "endsWith":
      return rowValue.endsWith(searchTerm);
    case "contains":
      return rowValue.includes(searchTerm);
    case "notContains":
      return !rowValue.includes(searchTerm);
    case "notEqual":
      return rowValue !== searchTerm;
    case "blank":
      // 空值：null, undefined, 空字符串
      return rawValue == null || rawValue === "";
    case "notBlank":
      // 非空值
      return rawValue != null && rawValue !== "";
    default:
      return rowValue.includes(searchTerm);
  }
};

export const defaultTextFilter = withModels(textFilter);

/** Inclusive range check; an empty bound is open. Blank cells are never in a range. */
const inRange = (cell: number, from: number, to: number) =>
  !Number.isNaN(cell) &&
  (Number.isNaN(from) || cell >= from) &&
  (Number.isNaN(to) || cell <= to);

const toNumber = (value: unknown) =>
  String(value ?? "").trim() === "" ? NaN : Number(value);

const toDay = (value: unknown) => {
  const text = String(value ?? "").trim();
  // A bare date is parsed as UTC, which is the previous day west of Greenwich.
  const date = new Date(
    typeof value === "number" ? value : /^\d{4}-\d{2}-\d{2}$/.test(text) ? `${text}T00:00:00` : text,
  );
  return date.setHours(0, 0, 0, 0);
};

/**
 * 数字列过滤函数
 * 支持操作符：equals, greaterThan, lessThan
 * 向后兼容：简单数字字符串使用 "equals" 操作符
 */
const singleNumberFilter = (
  row: any,
  columnId: string,
  filterValue: FilterCondition | string | unknown,
) => {
  const condition = toFilterCondition(filterValue, "equals");
  const cellValue = Number(row.getValue(columnId));
  const filterStr = String(condition.value ?? "").trim();

  if (condition.operator === "inRange") {
    const from = toNumber(filterStr);
    const to = toNumber(condition.valueTo);
    if (Number.isNaN(from) && Number.isNaN(to)) return true;
    return inRange(toNumber(row.getValue(columnId)), from, to);
  }

  if (!filterStr) return true;

  const num = Number(filterStr);
  if (Number.isNaN(num)) return true;

  switch (condition.operator) {
    case "greaterThan":
      return cellValue > num;
    case "lessThan":
      return cellValue < num;
    case "equals":
    default:
      return cellValue === num;
  }
};

export const numberFilter = withModels(singleNumberFilter);

/**
 * 日期列过滤函数
 * 按天比较（不考虑时间部分）；支持 equals, greaterThan（之后）, lessThan（之前）, inRange
 */
const singleDateFilter = (
  row: any,
  columnId: string,
  filterValue: FilterCondition | string | unknown,
) => {
  const condition = toFilterCondition(filterValue, "equals");
  const filterDay = toDay(condition.value);

  if (condition.operator === "inRange") {
    const to = toDay(condition.valueTo);
    if (Number.isNaN(filterDay) && Number.isNaN(to)) return true;
    return inRange(toDay(row.getValue(columnId)), filterDay, to);
  }

  if (Number.isNaN(filterDay)) return true;
  const cellDay = toDay(row.getValue(columnId));

  switch (condition.operator) {
    case "greaterThan":
      return cellDay > filterDay;
    case "lessThan":
      return cellDay < filterDay;
    default:
      return Number.isNaN(cellDay) || cellDay === filterDay;
  }
};

export const dateFilter = withModels(singleDateFilter);
