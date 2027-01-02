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
type MenuItem<TData> = 'copy' | 'copyWithHeaders' | 'exportCsv'
  | 'pinLeft' | 'pinRight' | 'unpin'
  | 'sortAscending' | 'sortDescending' | 'clearSort'
  | 'autoSize' | 'chooseColumns' | 'separator'
  | MenuItemDef;

interface MenuItemDef<TData> {
  id: string;
  label: string;
  disabled?: boolean;
  checked?: boolean;
  action?: (params: MenuActionParams<TData>) => void;
  children?: MenuItem<TData>[];
}

interface MenuActionParams<TData> {
  api: GridApi<TData>;
  data?: TData;
  rowIndex?: number;
  column?: Column<TData>;
  value?: unknown;
  event: MouseEvent | KeyboardEvent;
}

interface GetContextMenuItemsParams<TData> extends MenuActionParams<TData> {}
interface GetMainMenuItemsParams<TData> extends MenuActionParams<TData> {}

interface GridOptions<TData> {
  getContextMenuItems?: (params: GetContextMenuItemsParams<TData>) => MenuItem<TData>[];
  getMainMenuItems?: (params: GetMainMenuItemsParams<TData>) => MenuItem<TData>[];
}
```

`MenuItemDef` uses `label` as the display string and `id` as its stable identity. An item with `children` opens a submenu; an item with `action` invokes the callback and closes the menu. `disabled` prevents activation, `checked` is exposed as an accessible checked state, and `separator` is rendered as a non-interactive divider. Custom menu callbacks replace the defaults when provided; returning an empty array suppresses the menu. Unknown string ids are ignored.

The same two callbacks are top-level options in the core grid and `createGrid`, and direct props/options in React, Vue, Angular, and Svelte adapters. No framework-specific wrapper object is introduced. Callback params always include `api` and the triggering event; row context (`data`, `rowIndex`, `column`, `value`) is optional and is absent for header menus.

### Default menu contents

- Row/cell context menu: Copy, Copy with headers, Export CSV, separator, Pin left/Pin right/Unpin (only when a column is available and pinning is enabled).
- Column header menu: Sort ascending/Sort descending/Clear sort, separator, Auto-size this column, Choose columns. Actions that are unavailable for the current column or grid configuration are omitted.
- Right-click opens the row/cell menu; the column menu opens from the column header menu button and by the keyboard context-menu key when the header has focus. Escape closes either menu, and arrow keys plus Enter navigate and activate items. Focus returns to the trigger on close.

### Column chooser contract

`Choose columns` opens a submenu containing one checkbox item for each leaf column, in grid column order. All columns start visible. Activating an item toggles that column's visibility through the table's existing column-visibility state; the grid renders and lays out only visible columns while retaining hidden columns in the grid's column model. The checked state reflects current visibility. The last visible column's item is disabled so the grid always retains one visible column. Visibility is local to the grid instance and is not added to persisted `GridState` or the public `GridApi` in this RFC.

### Acceptance cases

1. Default row/cell actions render only when applicable and execute the existing copy, CSV export, and pinning APIs.
2. Default column actions sort, clear sorting, auto-size, and open the built-in column chooser. Its checkbox items hide and restore leaf columns, reflect visibility, preserve column order, and prevent hiding the last visible column.
3. Each framework accepts and forwards both callback options without changing their shape; callback-returned custom items replace defaults, and `[]` suppresses the menu.
4. Custom items support disabled, checked, action, separator, and submenu behavior, including accessible labels/states.
5. Pointer and keyboard opening, navigation, activation, Escape dismissal, and trigger focus restoration work with the menu portaled outside the grid shadow root.

## 实现细节

独立 `<ac-grid-menu>` overlay 组件，portal 到 body 避免 Shadow DOM 裁剪。

## 参考资料

- [AG Grid Context Menu](https://www.ag-grid.com/javascript-data-grid/context-menu/)
- [PARITY_MATRIX](../PARITY_MATRIX.md)
