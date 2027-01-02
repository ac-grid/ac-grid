/**
 * createGrid 工具函数 - 用于在纯 HTML/JavaScript 环境中创建和配置 Grid 组件
 *
 * 在非 JSX 环境中，不能直接使用 JSX 语法，需要通过 DOM API 创建元素
 * 并通过 property（而非 attribute）设置复杂数据
 */

import type { ColumnDef as TanStackColumnDef } from "@tanstack/table-core";
import type { ColumnDef } from "../types/column";
// @ts-ignore - .wsx 文件在构建时会被处理
import type { GridSortingConfig } from "../components/Grid.wsx";
import type { GridFilteringConfig } from "../types/filtering";
import type { GridResizingConfig } from "../types/resizing";
import type { GridVirtualizationConfig } from "../types/virtualization";
import type { GridSelectionConfig } from "../types/selection";
import type { GridPaginationConfig } from "../types/pagination";
import type { GridPinningConfig } from "../types/pinning";
import type { GridComponentsConfig } from "../types/components";
import type { GridGroupingConfig } from "../types/grouping";
import type { GridPivotConfig } from "../types/pivot";
import type { GridClipboardConfig } from "../types/clipboard";
import type { GridI18nConfig } from "../types/i18n";
import type { GridRangeSelectionConfig } from "../types/range-selection";
import type { GridChartThemeOverrides, GridElement } from "../types/range-chart";
import type { KeyboardNavigationMode } from "./keyboard-navigation";
import type { GridStatePersistence } from "../types/grid-state";
import type { GridMasterDetailOptions } from "../types/master-detail";
import type { IServerSideDatasource, RowModelType } from "../types/server-side";
import type { TreeDataPath } from "./tree-data";
import type { GetContextMenuItems, GetMainMenuItems } from "../types/menu";
import type { SideBarDef, StatusBarDef } from "../types/tool-panels";

export interface CreateGridOptions<TData extends { userId?: string }> extends GridMasterDetailOptions<TData> {
  /**
   * 数据源
   */
  data: TData[];
  /**
   * 列定义
   */
  columns: Array<ColumnDef<TData> | TanStackColumnDef<TData>>;
  /**
   * 自定义类名
   */
  className?: string;
  /** Accessible name announced for the grid (RFC-0013). */
  ariaLabel?: string;
  /** Additional screen-reader description for the grid (RFC-0013). */
  ariaDescription?: string;
  /**
   * 排序配置
   */
  sorting?: GridSortingConfig;
  /**
   * 过滤配置
   */
  filtering?: GridFilteringConfig;
  /**
   * 列宽调整配置（RFC-0004）
   */
  resizing?: GridResizingConfig;
  /**
   * 虚拟滚动配置（RFC-0005）
   */
  virtualization?: GridVirtualizationConfig;
  /**
   * 行选择配置（RFC-0007）
   */
  selection?: GridSelectionConfig;
  /**
   * 分页配置（RFC-0006）
   */
  pagination?: GridPaginationConfig;
  /**
   * 列固定配置（RFC-0008）
   */
  pinning?: GridPinningConfig;
  /**
   * 自定义组件配置（RFC-0019）
   */
  components?: GridComponentsConfig;
  /**
   * 行分组与展开配置（RFC-0010）
   */
  grouping?: GridGroupingConfig;
  /** Pivot column values into columns (RFC-0024). */
  pivot?: GridPivotConfig;
  /** Build expandable hierarchy rows from each record's path (RFC-0020). */
  treeData?: boolean;
  /** Stable path segments that identify a record's place in the tree (RFC-0020). */
  getDataPath?: TreeDataPath<TData>;
  /** Optional column definition for the tree label and expansion control (RFC-0020). */
  autoGroupColumnDef?: ColumnDef<TData>;
  /** Side tool panels; `true` enables all built-in panels (RFC-0027). */
  sideBar?: SideBarDef | boolean;
  /** Bottom status bar (RFC-0027). */
  statusBar?: StatusBarDef;
  /** Clipboard copy and paste (RFC-0023). */
  clipboard?: GridClipboardConfig<TData>;
  /** Cell range selection (RFC-0022). */
  rangeSelection?: GridRangeSelectionConfig;
  /** Row and cell context menu items; `[]` suppresses the menu (RFC-0026). */
  getContextMenuItems?: GetContextMenuItems<TData>;
  /** Column header menu items; `[]` suppresses the menu (RFC-0026). */
  getMainMenuItems?: GetMainMenuItems<TData>;
  /** Enable opt-in keyboard navigation (RFC-0012). */
  enableKeyboardNavigation?: boolean;
  /** Restore and save grid state using the supplied storage (RFC-0018). */
  persistState?: GridStatePersistence;
  /** Cell-wise or row-wise arrow navigation (RFC-0012). */
  keyboardNavigationMode?: KeyboardNavigationMode;
  /**
   * 主题切换过渡动画配置（RFC-0011）
   */
  themeTransition?: boolean;
  /**
   * 主题切换过渡动画时长（毫秒，RFC-0011）
   */
  themeTransitionDuration?: number;
  /**
   * 国际化配置（RFC-0015）
   */
  i18n?: GridI18nConfig;
  /**
   * 语言代码（RFC-0015）
   */
  locale?: string;
  /**
   * 自定义文本消息（RFC-0015）
   */
  messages?: Record<string, string>;
  /** Enable chart creation through the optional @ac-grid/charts package (RFC-0029). */
  enableCharts?: boolean;
  /** Theme values used by chart adapters (RFC-0029). */
  chartThemeOverrides?: GridChartThemeOverrides;
  /**
   * 初始主题名称（RFC-0011）
   */
  theme?: string;
  /** Where rows come from (RFC-0031); `serverSide` needs `serverSideDatasource`. */
  rowModelType?: RowModelType;
  serverSideDatasource?: IServerSideDatasource<TData>;
  /** Rows per server request (default: 100). */
  cacheBlockSize?: number;
  /** Server-side tree data: whether a row has children to load. */
  isServerSideGroup?: (data: TData) => boolean;
  /** Server-side tree data: the row's segment of `groupKeys`. */
  getServerSideGroupKey?: (data: TData) => string;
  /**
   * 容器元素（可选，如果不提供则返回元素本身）
   */
  container?: HTMLElement;
}

/**
 * 创建并配置 Grid 组件
 *
 * @example
 * ```typescript
 * import { createGrid } from '@ac-grid/core';
 *
 * const gridElement = createGrid({
 *   data: myData,
 *   columns: myColumns,
 *   className: 'my-grid'
 * });
 *
 * document.body.appendChild(gridElement);
 * ```
 *
 * @example
 * ```typescript
 * // 直接挂载到容器
 * createGrid({
 *   data: myData,
 *   columns: myColumns,
 *   container: document.getElementById('app')
 * });
 * ```
 */
export function createGrid<TData extends { userId?: string }>(
  options: CreateGridOptions<TData>,
): GridElement {
  const {
    data,
    columns,
    className,
    ariaLabel,
    ariaDescription,
    sorting,
    filtering,
    resizing,
    virtualization,
    selection,
    pagination,
    pinning,
    components,
    grouping,
    clipboard,
    container,
  } = options;

  // 确保组件已注册（导入时会自动注册）
  // 创建自定义元素
  const gridElement = document.createElement("wsx-ac-grid") as any;
  gridElement.enableCharts = options.enableCharts ?? false;
  gridElement.chartThemeOverrides = options.chartThemeOverrides;
  if (options.persistState) gridElement.statePersistence = options.persistState;

  if (options.keyboardNavigationMode) gridElement.keyboardNavigationMode = options.keyboardNavigationMode;
  if (options.enableKeyboardNavigation !== undefined) gridElement.enableKeyboardNavigation = options.enableKeyboardNavigation;

  // Apply virtualization before data so the first render never mounts the full dataset
  if (virtualization) {
    gridElement.virtualizationConfig = virtualization;
  }

  if (className) {
    gridElement.className = className;
  }

  if (ariaLabel) gridElement.ariaLabel = ariaLabel;
  if (ariaDescription) gridElement.ariaDescription = ariaDescription;

  if (sorting) {
    gridElement.sortingConfig = sorting;
  }

  if (filtering) {
    gridElement.filteringConfig = filtering;
  }

  if (resizing) {
    gridElement.resizingConfig = resizing;
  }

  if (selection) {
    gridElement.selectionConfig = selection;
  }

  if (pagination) {
    gridElement.paginationConfig = pagination;
  }

  if (pinning) {
    gridElement.pinningConfig = pinning;
  }

  if (components) {
    gridElement.componentsConfig = components;
  }

  if (grouping) {
    gridElement.groupingConfig = grouping;
  }

  if (options.pivot) {
    gridElement.pivotConfig = options.pivot;
  }

  // The row model goes first, so the first table is already the server-side one.
  for (const key of ["isServerSideGroup", "getServerSideGroupKey", "cacheBlockSize", "serverSideDatasource", "rowModelType"] as const) {
    if (options[key] !== undefined) gridElement[key] = options[key];
  }
  if (options.getDataPath !== undefined) {
    gridElement.getDataPath = options.getDataPath;
  }
  if (options.autoGroupColumnDef !== undefined) {
    gridElement.autoGroupColumnDef = options.autoGroupColumnDef;
  }
  if (options.treeData !== undefined) {
    gridElement.treeData = options.treeData;
  }

  for (const key of ["isRowMaster", "detailRowHeight", "detailExpandMode", "detailCellRenderer", "masterDetail"] as const) {
    if (options[key] !== undefined) gridElement[key] = options[key];
  }

  if (options.sideBar !== undefined) gridElement.sideBar = options.sideBar;
  if (options.statusBar) gridElement.statusBar = options.statusBar;

  if (clipboard) {
    gridElement.clipboardConfig = clipboard;
  }

  if (options.rangeSelection) {
    gridElement.rangeSelectionConfig = options.rangeSelection;
  }

  if (options.i18n) {
    gridElement.i18nConfig = options.i18n;
  }

  if (options.locale) {
    gridElement.setLocale(options.locale);
  }

  if (options.messages) {
    gridElement.i18nManager.setMessages(options.messages);
  }

  if (options.themeTransition !== undefined) {
    gridElement.themeTransition = options.themeTransition;
  }

  if (options.themeTransitionDuration !== undefined) {
    gridElement.themeTransitionDuration = options.themeTransitionDuration;
  }

  if (options.theme) {
    gridElement.applyTheme(options.theme);
  }

  if (options.getContextMenuItems) gridElement.getContextMenuItems = options.getContextMenuItems;
  if (options.getMainMenuItems) gridElement.getMainMenuItems = options.getMainMenuItems;

  gridElement.columns = columns;
  gridElement.data = data;

  // 如果提供了容器，直接挂载
  if (container) {
    container.appendChild(gridElement);
  }

  return gridElement as GridElement;
}
