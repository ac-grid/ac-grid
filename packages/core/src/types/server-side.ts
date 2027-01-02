import type { SortingState } from "@tanstack/table-core";
import type { ColumnFilterValue } from "./filtering";

/** Where rows come from (RFC-0031). */
export type RowModelType = "clientSide" | "serverSide";

export interface IServerSideRequest {
  /** First row wanted, inclusive. */
  startRow: number;
  /** Last row wanted, exclusive. */
  endRow: number;
  sortModel: SortingState;
  filterModel: Record<string, ColumnFilterValue>;
  globalFilter: string;
  /** Keys of the expanded ancestors when loading children of a tree group; `[]` for root rows. */
  groupKeys: string[];
  /** Pivot mode only: the row dimensions. */
  rowGroupCols: string[];
  /** Pivot mode only. */
  pivotCols: string[];
  /** Pivot mode only. */
  valueCols: string[];
  pivotMode: boolean;
}

export interface IServerSideLoadResult<TData = unknown> {
  rowData: TData[];
  /** Total rows at this level. Omit while unknown: a short block then marks the end. */
  rowCount?: number;
  /** Pivot mode: row fields the server generated, one column each. */
  pivotResultFields?: string[];
}

export interface IServerSideGetRowsParams<TData = unknown> {
  request: IServerSideRequest;
  success(result: IServerSideLoadResult<TData>): void;
  fail(): void;
}

export interface IServerSideDatasource<TData = unknown> {
  getRows(params: IServerSideGetRowsParams<TData>): void;
}
