import type { Row } from "@tanstack/table-core";
import type { ComponentType } from "./components";

export interface DetailRowParams<TData = unknown> {
    data: TData;
    row: Row<TData>;
    [key: string]: unknown;
}

/** Master/Detail options (RFC-0021). */
export interface GridMasterDetailOptions<TData = unknown> {
    masterDetail?: boolean;
    detailCellRenderer?: ComponentType<DetailRowParams<TData>>;
    /** Pixels; non-positive or non-finite values fall back to 200. */
    detailRowHeight?: number | ((params: DetailRowParams<TData>) => number);
    isRowMaster?: (data: TData) => boolean;
    detailExpandMode?: "multiple" | "single";
}
