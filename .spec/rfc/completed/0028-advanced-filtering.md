# RFC-0028: 高级过滤 (Set / Multi Filter)

**Status:** Implemented

**版本**: 1.2.0  
**作者**: Albert Li  
**日期**: 2026-06-28  
**相关 RFC**: [0003](0003-filtering-feature.md), [0019](0019-custom-components.md)

## Summary

Set Filter（复选框值列表）、Multi Filter（组合过滤器）、日期/数字范围过滤器，对标 AG Grid Enterprise Advanced Filter。

## 设计目标

范围见下方 API 与实现细节；任务跟踪见 `.spec/TASK_TRACKING.md`。

### 非目标

- ❌ 全文搜索引擎集成

## API 设计

```typescript
type FilterType = 'text' | 'set' | 'number' | 'date' | 'multi';

interface ColumnDef {
  filter?: FilterType | ComponentType;
  filterParams?: SetFilterParams | MultiFilterParams;
}
```

## 实现细节

Set Filter 的可选值来自列数据 distinct，或 `filterParams.values`（数组 / 同步 / 异步回调）。

- 过滤模型：`SetFilterModel { type: "set", values }`、`MultiFilterModel { type: "multi", operator, conditions }`、`FilterCondition` 新增 `inRange` 与 `valueTo`。
- `filter` 优先于 `filterType`；`"agSetColumnFilter"` 是 `"set"` 的别名。
- Set / Multi 列只在表头菜单中过滤，不提供浮动过滤器与侧栏文本框。
- 同时修复表头过滤菜单在浏览器中不生效的问题（回调未绑定到 WSX 自定义元素）。

## 参考资料

- [AG Grid Set Filter](https://www.ag-grid.com/javascript-data-grid/filter-set/)
- [PARITY_MATRIX](../../PARITY_MATRIX.md)
