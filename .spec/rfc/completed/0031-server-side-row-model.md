# RFC-0031: Server-side row model (SSRM)

**Status:** Implemented
**版本**: 2.0.0  
**作者**: Albert Li  
**日期**: 2026-06-28  
**相关 RFC**: [0006](0006-pagination.md), [0005-virtual-scrolling](0005-virtual-scrolling.md), [0020](0020-tree-data.md), [0024](0024-pivot-mode.md)

## Summary

Add `rowModelType: 'serverSide'`: rows come from an asynchronous datasource in cached blocks, and the server does sorting, filtering, tree children and pivoting.

## 概述

服务端分页、排序、过滤、懒加载与无限滚动，对标 AG Grid Enterprise Server-Side Row Model。

## 设计目标

- `rowModelType: 'serverSide'`
- `getRows(params)` 异步数据源接口
- 缓存块 (block) 与预取
- 与 0020 树形懒加载、0024 透视服务端模式

## API 设计

```typescript
interface IServerSideDatasource {
  getRows(params: IServerSideGetRowsParams): void;
}

interface IServerSideGetRowsParams {
  request: {
    startRow: number; // inclusive
    endRow: number; // exclusive
    sortModel: SortingState;
    filterModel: Record<string, ColumnFilterValue>;
    globalFilter: string;
    groupKeys: string[]; // [] for root rows
    rowGroupCols: string[]; // pivot mode only
    pivotCols: string[];
    valueCols: string[];
    pivotMode: boolean;
  };
  success(result: { rowData: unknown[]; rowCount?: number; pivotResultFields?: string[] }): void;
  fail(): void;
}

interface GridOptions {
  rowModelType?: 'clientSide' | 'serverSide';
  serverSideDatasource?: IServerSideDatasource;
  cacheBlockSize?: number; // default 100
  isServerSideGroup?: (data) => boolean; // with treeData
  getServerSideGroupKey?: (data) => string; // with treeData
}
```

## Design

### Task 1: Block store

`packages/core/src/utils/server-side-store.ts`.

- **Datasource response.** `success` with `rowData` and optionally `rowCount`. Without `rowCount` the grid scrolls infinitely: one trailing loading row asks for the next block until a block comes back short. Extra rows beyond the block are ignored, as is a second answer.
- **Cache.** One block cache per tree level. Visible blocks plus the next one are requested once. A failed block (`fail()` or a thrown error) shows a failed row and is not retried automatically.
- **Invalidation.** A change of sort, column filter, global filter, pivot columns, datasource or block size drops every block, returns to the first page, and ignores responses still in flight. `refreshServerSide()` does the same on demand. Open tree groups stay open. Blocks are not evicted.

### Task 2: Grid integration

- Sorting and filtering are manual: rows are shown in the order the server sent them.
- With `paginationConfig` enabled, pages slice the server rows. Without it, virtualization is switched on; the grid needs a bounded height.
- Rows that have not arrived cannot be selected, edited or exported. Export and select-all cover loaded rows only.
- A local cell edit stays until its block is reloaded.
- Row drag reordering is off.

### Task 3: Tree and pivot

- **Tree.** With `treeData`, `isServerSideGroup` and `getServerSideGroupKey` are required (`getDataPath` is not). Expanding a group requests its children with `groupKeys`.
- **Pivot.** In pivot mode the server returns already aggregated flat rows and `pivotResultFields`; the grid shows the row dimension columns followed by one column per field.

## 非目标

- 非 pivot 的服务端行分组；serverSide 下不对已加载的块做客户端分组，状态栏汇总只覆盖已加载行。
- 缓存块淘汰（每个服务端行占一个数组项，约 10 万行以内适用）。

## 参考资料

- [AG Grid SSRM](https://www.ag-grid.com/javascript-data-grid/server-side-model/)
- [PARITY_MATRIX](../../PARITY_MATRIX.md)
