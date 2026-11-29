# RFC-0020: 树形数据 (Tree Data)

**Status:** Approved
**Version:** 1.1.0
**Author:** Albert Li
**Date:** 2026-06-28
**Related:** [RFC-0005 Virtual Scrolling](./completed/0005-virtual-scrolling.md), [RFC-0010 Grouping and Aggregation](./completed/0010-grouping-aggregation.md)

## Summary

支持层级树形行数据展示与展开/折叠，对标 AG Grid Enterprise Tree Data 模式。数据通过 `getDataPath` 描述树路径，并以可见行扁平化结果接入现有虚拟滚动。

## Problem

组织架构、文件目录和 BOM 等场景需要层级数据。当前 Grid 主要按平铺行渲染，无法表达父子关系，也没有对应的展开/折叠交互。

## Goals

- 提供 `treeData: true`、`getDataPath(data): string[]` 与 `autoGroupColumnDef` 配置。
- 从行数据路径生成稳定的树节点，并支持展开和折叠。
- 将当前展开状态下可见的节点扁平化，兼容现有虚拟滚动。
- 通过 `depth` 为树行提供缩进信息。
- 为三层嵌套、展开/折叠及 10K 节点虚拟滚动提供覆盖。

## Non-goals

- 嵌套 `children` 数据输入不纳入本 RFC；输入以 `getDataPath` 为唯一树结构来源。
- 展开/折叠动画为可选增强，不作为验收条件。
- 懒加载子节点不纳入本 RFC，后续由 SSRM 相关 RFC 处理。
- 键盘展开/折叠依赖 RFC-0012；本 RFC 不扩展键盘交互契约。

## Design

```typescript
interface GridOptions {
  treeData?: boolean;
  getDataPath?: (data: RowData) => string[];
  autoGroupColumnDef?: ColumnDef;
}
```

树数据按 `getDataPath` 的路径段构建节点。展开状态以稳定节点 key 保存；`flattenTree(rows, expandedKeys)` 产出当前可见行及其 depth，作为虚拟列表索引输入。树形模式关闭时，现有平铺行行为保持不变。路径缺失或重复等输入约束须由实现明确校验并覆盖测试。

## Acceptance

- 启用 `treeData` 并提供 `getDataPath` 后，具有共同路径前缀的行显示为父子树结构。
- 三层树初始折叠时仅显示根层；展开和折叠节点后，可见行数及顺序正确。
- 行的 `depth` 与其路径层级一致，缩进由该值驱动。
- 虚拟滚动使用扁平化后的可见行；10K 节点场景可滚动且无遗漏、重复可见行。
- 未启用树形模式时，平铺行既有显示和交互不变。
- 对缺失路径、重复路径等无效输入有明确且可测试的处理结果。

## References

- [AG Grid Tree Data](https://www.ag-grid.com/javascript-data-grid/tree-data/)
- [PARITY_MATRIX](../PARITY_MATRIX.md)
