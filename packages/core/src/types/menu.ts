import type { Column, Row, SortingState } from "@tanstack/table-core";
import type { ExportOptions, ExcelExportParams } from "./export";
import type { GridElement } from "./range-chart";

export type BuiltInMenuItem =
  | "copy"
  | "copyWithHeaders"
  | "exportCsv"
  | "pinLeft"
  | "pinRight"
  | "unpin"
  | "sortAscending"
  | "sortDescending"
  | "clearSort"
  | "autoSize"
  | "chooseColumns"
  | "separator";

export type MenuItem<TData = unknown> = BuiltInMenuItem | MenuItemDef<TData>;

export interface MenuItemDef<TData = unknown> {
  id: string;
  label: string;
  disabled?: boolean;
  checked?: boolean;
  action?: (params: MenuActionParams<TData>) => void;
  children?: MenuItem<TData>[];
}

/** The grid element, as handed to menu callbacks. */
export interface GridApi<TData = unknown> extends GridElement {
  getSelectedRows(): Row<TData>[];
  exportToCSV(options?: ExportOptions): void;
  exportDataAsExcel(params?: ExcelExportParams): Promise<void>;
  pinColumn(columnId: string, position: "left" | "right" | false): void;
  unpinColumn(columnId: string): void;
  autoSizeColumn(columnId: string): void;
  setSorting(sorting: SortingState): void;
  getSorting(): SortingState;
}

export interface MenuActionParams<TData = unknown> {
  api: GridApi<TData>;
  data?: TData;
  rowIndex?: number;
  column?: Column<TData, unknown>;
  value?: unknown;
  event: MouseEvent | KeyboardEvent;
}

export interface GetContextMenuItemsParams<TData = unknown> extends MenuActionParams<TData> {}
export interface GetMainMenuItemsParams<TData = unknown> extends MenuActionParams<TData> {}

export type GetContextMenuItems<TData = unknown> = (
  params: GetContextMenuItemsParams<TData>,
) => MenuItem<TData>[];
export type GetMainMenuItems<TData = unknown> = (
  params: GetMainMenuItemsParams<TData>,
) => MenuItem<TData>[];
