import type { ColumnDef } from "./column";
import type { SortingState } from "@tanstack/table-core";
import type { GridFilteringConfig } from "./filtering";
import type { GridResizingConfig } from "./resizing";
import type { GridVirtualizationConfig } from "./virtualization";
import type { GridPaginationConfig } from "./pagination";
import type { GridSelectionConfig } from "./selection";
import type { GridClipboardConfig } from "./clipboard";
import type { GridRangeSelectionConfig } from "./range-selection";
import type { GridPinningConfig } from "./pinning";
import type { GridEditingConfig } from "./editing";
import type { GridGroupingConfig } from "./grouping";
import type { GridPivotConfig } from "./pivot";
import type { GridI18nConfig } from "./i18n";
import type { GridStatePersistence } from "./grid-state";
import type { KeyboardNavigationMode } from "../utils/keyboard-navigation";
import type { GridMasterDetailOptions } from "./master-detail";
import type { IServerSideDatasource, RowModelType } from "../types/server-side";
import type { TreeDataPath } from "../utils/tree-data";
import type { GetContextMenuItems, GetMainMenuItems } from "./menu";
import type { SideBarDef, StatusBarDef } from "./tool-panels";

export interface GridConfiguration<TData = unknown> extends GridMasterDetailOptions<TData> {
  getContextMenuItems?: GetContextMenuItems<TData>;
  getMainMenuItems?: GetMainMenuItems<TData>;
  sortingConfig?: {
    enabled?: boolean;
    multiColumn?: boolean;
    initialState?: SortingState;
    onSortingChange?: (sorting: SortingState) => void;
  };
  filteringConfig?: GridFilteringConfig;
  resizingConfig?: GridResizingConfig;
  virtualizationConfig?: GridVirtualizationConfig;
  paginationConfig?: GridPaginationConfig;
  selectionConfig?: GridSelectionConfig;
  clipboardConfig?: GridClipboardConfig;
  rangeSelectionConfig?: GridRangeSelectionConfig;
  pinningConfig?: GridPinningConfig;
  editingConfig?: GridEditingConfig;
  groupingConfig?: GridGroupingConfig;
  pivotConfig?: GridPivotConfig;
  sideBar?: SideBarDef | boolean;
  statusBar?: StatusBarDef;
  treeData?: boolean;
  getDataPath?: TreeDataPath<TData>;
  autoGroupColumnDef?: ColumnDef<TData>;
  i18nConfig?: GridI18nConfig;
  statePersistence?: GridStatePersistence;
  className?: string;
  ariaLabel?: string;
  ariaDescription?: string;
  /** Where rows come from (RFC-0031); `serverSide` needs `serverSideDatasource`. */
  rowModelType?: RowModelType;
  serverSideDatasource?: IServerSideDatasource<TData>;
  /** Rows per server request (default: 100). */
  cacheBlockSize?: number;
  /** Server-side tree data: whether a row has children to load. */
  isServerSideGroup?: (data: TData) => boolean;
  /** Server-side tree data: the row's segment of `groupKeys`. */
  getServerSideGroupKey?: (data: TData) => string;
  enableKeyboardNavigation?: boolean;
  keyboardNavigationMode?: KeyboardNavigationMode;
}

export interface FrameworkGridProps<TData> {
  data: TData[];
  columns: ColumnDef<TData, any>[];
  gridProps?: GridConfiguration<TData>;
  /** Direct adapter props (RFC-0026); they take precedence over `gridProps`. */
  getContextMenuItems?: GetContextMenuItems<TData>;
  getMainMenuItems?: GetMainMenuItems<TData>;
}
