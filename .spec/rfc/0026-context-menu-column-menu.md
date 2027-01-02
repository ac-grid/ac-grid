# RFC-0026: 右键菜单与列菜单

**Status:** Approved

**状态**: 📝 草稿  
**版本**: 1.1.0  
**作者**: Albert Li  
**日期**: 2026-06-28  
**相关 RFC**: [0019](./completed/0019-custom-components.md), [0008](./completed/0008-column-pinning.md)

## Summary

为行和单元格提供可定制的上下文菜单，并为列头提供包含排序、固定和隐藏操作的列菜单。该功能对标 AG Grid Enterprise Context Menu 和 Column Menu。

## 设计目标

实现范围包括 `getContextMenuItems` 回调、复制/导出/固定列默认项、列菜单的排序方向/自动列宽/列选择器，以及沿用 RFC-0013 的键盘可访问性要求。任务跟踪由 `.spec/TASK_TRACKING.md` 管理。

## API 设计

```typescript
type MenuItem = string | MenuItemDef;

interface GridOptions {
  getContextMenuItems?: (params: GetContextMenuItemsParams) => MenuItem[];
  getMainMenuItems?: (params: GetMainMenuItemsParams) => MenuItem[];
}
```

## 实现细节

独立 `<ac-grid-menu>` overlay 组件，portal 到 body 避免 Shadow DOM 裁剪。

## 参考资料

- [AG Grid Context Menu](https://www.ag-grid.com/javascript-data-grid/context-menu/)
- [PARITY_MATRIX](../PARITY_MATRIX.md)
