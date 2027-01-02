# RFC-0027: 工具面板与状态栏

**Status:** Implemented

**版本**: 1.2.0  
**作者**: Albert Li  
**日期**: 2026-06-28  
**相关 RFC**: [0010](0010-grouping-aggregation.md), [0024](0024-pivot-mode.md)

## Summary

侧边工具面板（列选择、过滤器、聚合）和底部状态栏（行数、聚合摘要），对标 AG Grid Enterprise Tool Panels / Status Bar。

## 设计目标

对外配置为 `sideBar` 与 `statusBar`，内置面板复用现有列显示、过滤与聚合能力，样式沿用 RFC-0016 主题 token。任务跟踪见 `.spec/TASK_TRACKING.md`。

## API 设计

```typescript
type ToolPanelDef = 'columns' | 'filters' | 'aggregation';
type StatusPanelDef = 'rowCount' | 'aggregation';

interface SideBarDef {
  toolPanels: ToolPanelDef[];
  defaultToolPanel?: ToolPanelDef;
  hiddenByDefault?: boolean;
}

interface StatusBarDef {
  statusPanels: StatusPanelDef[];
}

interface GridOptions {
  sideBar?: SideBarDef | boolean;
  statusBar?: StatusBarDef;
}
```

- `sideBar: true` enables all three panels, closed. `false` or omitted renders nothing (default behaviour is unchanged).
- `hiddenByDefault` hides the side bar until `setSideBarVisible(true)`. `openToolPanel(id)` and `closeToolPanel()` control the open panel.
- `columns` toggles column visibility with the column chooser rules (the last visible column cannot be hidden).
- `filters` edits one text filter per filterable column and keeps an existing filter operator.
- `aggregation` picks `sum`, `avg`, `count`, `min`, `max` or none for numeric columns and columns that declare `aggregationFn`. The choice applies to group rows and the status bar, and is instance-local (not part of `GridState`).
- `rowCount` shows the filtered row count and, when it differs, the total. `aggregation` summarises filtered leaf rows; it is hidden in pivot mode and covers only loaded rows with server pagination.
- Custom panels are out of scope.

## 实现细节

工具面板为 grid 外围 layout slot，不进入虚拟滚动区域。

## 参考资料

- [AG Grid Tool Panel](https://www.ag-grid.com/javascript-data-grid/tool-panel/)
- [PARITY_MATRIX](../../PARITY_MATRIX.md)
