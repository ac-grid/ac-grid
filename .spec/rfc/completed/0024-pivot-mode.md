# RFC 0024: 透视模式 Pivot Mode

**Status:** Implemented

## Summary

将扁平数据透视为动态列（pivot columns）并聚合值，对标 AG Grid Enterprise Pivoting。

- 版本: 1.2.0
- 作者: Albert Li
- 日期: 2026-06-28
- 相关 RFC: [0008](0008-column-pinning.md), [0010](0010-grouping-aggregation.md), [0014](0014-data-export.md)

## Problem

网格支持分组与聚合，但不能把某一列的取值展开为列。用户需要交叉表视图。

## Goals

- `pivotConfig.pivotMode: true` 开启透视
- `pivotKeys` / `valueCols` / `aggFunc` 配置
- 动态列生成，与 RFC-0008 列固定协同
- `exportToCSV` 导出透视结果

## Non-goals

- OLAP 多维立方体服务端
- 透视工具面板（RFC-0027）与 Excel 导出（RFC-0025）
- 多级表头：生成列为单层，表头文本为 `透视值 · 值列`

## Design

### 公共 API

```typescript
interface GridPivotConfig {
  pivotMode?: boolean;      // 默认 false
  pivotKeys?: string[];     // 默认: columns 中 pivot: true 的列
  valueCols?: string[];     // 默认: columns 中设置了 aggFunc 的列
}

interface ColumnDef {
  pivot?: boolean;
  enablePivot?: boolean;    // false: 不可作为透视键
  aggFunc?: 'sum' | 'avg' | 'count' | 'min' | 'max' | GridAggregationFn;
}
```

通过 `grid.pivotConfig`、`createGrid({ pivot })` 或框架适配器的 `gridProps.pivotConfig` 设置。

- 行维度沿用 RFC-0010 的分组状态（`groupingConfig.initialGrouping` / `setGrouping`）。每个行维度组合输出一行扁平数据。
- 值列聚合函数取 `aggFunc`，其次 `aggregationFn`（仅内置名称或值数组回调），默认 `sum`。
- `pivotEngine` 为纯函数模块 `packages/core/src/utils/pivot.ts`，输入源数据与列定义，输出透视列定义与行数据。

### 行为约定

- 固定：行维度列保留自身固定；生成列继承来源值列的固定。取消透视后来源列固定仍在。
- 导出：沿用 `exportToCSV`，`all` 与 `visible` 导出透视行。
- 只读：透视模式下禁用单元格编辑、粘贴写回与列拖拽重排，避免把聚合值写回源数据。
- 过滤与排序作用于透视结果。
- `treeData` 开启时忽略透视。
- `pivotMode` 关闭时行为与现状一致。

### Task 1

`types/pivot.ts`、`utils/pivot.ts` 与单元测试。

### Task 2

`Grid.wsx`、`create-grid.ts`、框架配置类型、公共导出与集成测试。

### Task 3

`demos/react` 验收页与 Playwright 用例。

## Acceptance

- 单元与集成测试覆盖聚合、动态列、固定、导出、只读与关闭透视。
- `/?rfc=0024` E2E 通过。
- `pnpm lint`、`test`、`build`、`check:public-exports`、`check:layer-deps`、`test:e2e` 通过。

## References

- [AG Grid Pivoting](https://www.ag-grid.com/javascript-data-grid/pivoting/)
- [PARITY_MATRIX](../../PARITY_MATRIX.md)
