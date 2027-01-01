# RFC-0021: 主从表格 (Master/Detail)

**Status:** Implemented
**Version:** 1.1.0
**Author:** Albert Li
**Date:** 2026-06-28
**Related:** [RFC-0005 Virtual Scrolling](0005-virtual-scrolling.md), [RFC-0019 Custom Components](0019-custom-components.md), [RFC-0020 Tree Data](0020-tree-data.md)

## Summary

主行展开后在其下方嵌入详情面板或子表格，对标 AG Grid Enterprise Master/Detail。

## Problem

订单/明细、账户/流水等一对多数据需要在不离开当前表格的情况下查看子记录。当前 Grid 只能通过全宽行替换整行，无法在主行下方追加可展开的详情区域。

## Goals

- 提供 `masterDetail`、`detailCellRenderer`、`detailRowHeight`、`isRowMaster`、`detailExpandMode` 配置。
- 详情行按自身高度进入虚拟滚动布局。
- 可配置同一时间只展开一行或多行。
- `createGrid` 与各框架绑定可透传上述配置。

## Non-goals

- 不管理无限层级 Master/Detail（层级数据使用 RFC-0020 树形数据）。子表格由 `detailCellRenderer` 返回，Grid 不感知其内部结构。
- 展开状态不纳入 RFC-0018 的状态持久化。
- 不提供展开/折叠动画、懒加载与自动测量详情高度。
- 详情内容不参与排序、过滤、分页计数、导出、剪贴板与范围选择。

## Design

```typescript
interface GridOptions<TData> {
  masterDetail?: boolean; // 默认 false
  detailCellRenderer?: ComponentType<{ data: TData; row: Row<TData> }>;
  detailRowHeight?: number | ((params: { data: TData; row: Row<TData> }) => number); // 默认 200
  isRowMaster?: (data: TData) => boolean; // 默认所有数据行
  detailExpandMode?: "multiple" | "single"; // 默认 "multiple"
}
```

- 未同时设置 `masterDetail: true` 与 `detailCellRenderer` 时功能关闭。
- 详情行不进入 TanStack row model。纯函数在当前可见行之上生成 `FlatRow { type: "master" | "detail" }` 布局及各项偏移量；`Virtualizer` 在存在偏移量时按偏移量计算可见区间，否则沿用固定行高算法。
- 展开状态以 `data.userId` 为键，缺省时以行数据对象为键，使排序、过滤、分页后仍保持；单元格编辑产生的新对象继承原展开状态。
- 分组行、树形合成节点、全宽行不是主行。
- 展开按钮位于第一列数据列（树形模式下为树标签列）。开启键盘导航时，该列上 ArrowRight 展开、ArrowLeft 折叠。
- 详情内容节点按主行缓存，重渲染时复用，折叠时释放；详情区域内的键盘与鼠标事件不触发父表格行为。
- `detailRowHeight` 返回非正数或非有限数时使用默认值 200。详情超出高度时在区域内滚动。

## Acceptance

- 启用后主行显示展开按钮；展开后详情紧随主行渲染，收到该行 `data`；折叠后移除。
- `isRowMaster` 返回 `false` 的行没有展开按钮。
- `detailExpandMode: "single"` 时展开新行会收起之前的行。
- 虚拟滚动总高度等于主行高度之和加已展开详情高度之和，滚动到任意位置无行缺失或重复。
- 排序后详情仍跟随其主行。
- 重渲染不重建已展开的详情内容；详情可嵌入子表格。
- 未启用时既有行为与 DOM 结构不变。

## References

- [AG Grid Master Detail](https://www.ag-grid.com/javascript-data-grid/master-detail/)
- [PARITY_MATRIX](../../PARITY_MATRIX.md)
