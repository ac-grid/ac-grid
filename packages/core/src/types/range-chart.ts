import type { ExcelExportParams } from "./export";
import type { CellRange } from "./range-selection";
import type { GridState, GridStateKey, GridStatePatch } from "./grid-state";
import type { ColumnDef } from "./column";
import type { ToolPanelDef } from "./tool-panels";

export interface RangeChartColumn {
  id: string;
  values: unknown[];
}

/** Snapshot of selected columns in the grid's current row model. */
export interface RangeChartData {
  columns: RangeChartColumn[];
  rowCount: number;
}

export interface GridChartThemeOverrides {
  colors?: string[];
  backgroundColor?: string;
  textColor?: string;
  fontFamily?: string;
}

export interface GridElement extends HTMLElement {
  exportDataAsExcel(options?: ExcelExportParams): Promise<void>;
  treeData: boolean;
  getDataPath?: (data: unknown) => string[];
  autoGroupColumnDef?: ColumnDef<unknown>;
  enableCharts: boolean;
  chartThemeOverrides?: GridChartThemeOverrides;
  getCellRanges(): CellRange[];
  getRangeChartData(range?: CellRange): RangeChartData;
  getState(): GridState;
  setState(state: GridStatePatch): void;
  resetState(keys?: GridStateKey[]): void;
  setSideBarVisible(visible: boolean): void;
  openToolPanel(panel: ToolPanelDef): void;
  closeToolPanel(): void;
}
