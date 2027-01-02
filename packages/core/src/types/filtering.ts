import type { Row } from "@tanstack/table-core";

/**
 * 过滤操作符类型
 */
export type FilterOperator =
  // 文本操作符
  | "contains"
  | "notContains"
  | "equals"
  | "notEqual"
  | "startsWith"
  | "endsWith"
  | "blank"
  | "notBlank"
  // 数字操作符
  | "greaterThan"
  | "lessThan"
  // 数字 / 日期范围（RFC-0028），含两端
  | "inRange";

/**
 * 过滤条件对象
 * 包含过滤值和操作符
 */
export interface FilterCondition {
  /** 过滤值 */
  value: string;
  /** `inRange` 的上限；`value` 为下限，任一端留空表示不限 */
  valueTo?: string;
  /** 过滤操作符 */
  operator: FilterOperator;
}

/** Set filter (RFC-0028): rows whose value is in `values` pass. Blank cells are "". */
export interface SetFilterModel {
  type: "set";
  values: string[];
}

/** Multi filter (RFC-0028). A condition of "" is unused. */
export interface MultiFilterModel {
  type: "multi";
  operator: "AND" | "OR";
  conditions: Array<FilterCondition | SetFilterModel | string>;
}

export type ColumnFilterValue = FilterCondition | string | SetFilterModel | MultiFilterModel;

export interface SetFilterParams {
  /** Values to list. Defaults to the distinct values of the column data. */
  values?: readonly unknown[] | (() => readonly unknown[] | Promise<readonly unknown[]>);
}

export interface MultiFilterParams extends SetFilterParams {
  /** Child filters, in order. Defaults to two conditions of the column type. */
  filters?: Array<"text" | "number" | "date" | "set">;
}

export interface FilterState {
  globalFilter?: string;
  /**
   * 列过滤条件
   * - FilterCondition 对象：完整过滤条件（推荐）
   * - string：简单过滤值，默认操作符为 'contains'（向后兼容）
   * - SetFilterModel / MultiFilterModel：RFC-0028
   */
  columnFilters: Record<string, ColumnFilterValue>;
}

export type FilterFn<TData> = (
  row: Row<TData>,
  columnId: string,
  filterValue: ColumnFilterValue | unknown,
) => boolean;

export type FilterType = "text" | "number" | "date" | "set" | "multi" | "custom";

export interface GridFilteringConfig {
  enabled?: boolean;
  initialGlobalFilter?: string;
  initialColumnFilters?: Record<string, ColumnFilterValue>;
  onFilterChange?: (filterState: FilterState) => void;
  floatingFilter?: boolean;
}
