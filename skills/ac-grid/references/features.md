# AC Grid features

Option keys for `createGrid`. Shapes come from `packages/core/src/utils/create-grid.ts` and the demo bench `demos/react/src/rfcValidationDemos.ts`.

## Implemented

| RFC | Feature | Option |
| --- | --- | --- |
| 0001 | AC Grid architecture | Web Components core, column/row data model, drag-and-drop reordering |
| 0002 | Sorting | `sorting: { enabled: true }`; Shift-click sorts by several columns |
| 0003 | Filtering | `filtering: { enabled: true }`; set `filterType: "text" \| "number"` per column; global search: `grid.setGlobalFilter(text)` |
| 0004 | Column resizing | `resizing: { enabled: true, defaultColumnWidth: 150, minColumnWidth: 60 }` |
| 0005 | Virtual scrolling | `virtualization: { enabled: true, rowHeight: 35, overscan: 5 }` |
| 0006 | Pagination | `pagination: { enabled: true, pageSize: 20, pageSizeOptions: [10, 20, 50] }` |
| 0007 | Row selection | `selection: { enabled: true, mode: "multiple", enableCheckbox: true }`; read with `grid.getSelectedRowIds()` |
| 0008 | Column pinning | `pinning: { enabled: true, initialState: { left: ["selection", "firstName"], right: ["progress"] } }` |
| 0009 | Cell editing | `grid.editingConfig = { enabled: true, mode: "doubleClick" }`; Enter saves, Escape cancels |
| 0010 | Grouping and aggregation | `grouping: { enabled: true, initialGrouping: ["status"], initialExpanded: true }`; column `aggregationFn`; `grid.expandAll()`, `grid.collapseAll()` |
| 0011 | Advanced themes | `theme: "light"`, `themeTransition: true`, `themeTransitionDuration: 150`; `grid.previewTheme(name)`, `grid.cancelPreview()`, `grid.applyTheme(name)` |
| 0012 | Keyboard navigation | `enableKeyboardNavigation: true`, `keyboardNavigationMode` |
| 0013 | Accessibility | `role="grid"`/`columnheader`/`gridcell` with `aria-rowindex`, `aria-colindex`, `aria-sort`, `aria-selected`; live `role="status"` announces sorting; options `ariaLabel`, `ariaDescription` |
| 0014 | Data export | `grid.exportToCSV({ fileName, exportMode: "all" \| "selected" \| "visible", includeHeaders, columns, formatter })` |
| 0015 | Internationalization | `i18n: { locale: "zh-CN", messages: zhCN.messages }` |
| 0016 | Theme system | CSS variables such as `--ac-grid-bg-header`; built-in themes `light`, `dark`, `ocean`, `forest`, `sunset`, `bamboo`, `violet` |
| 0017 | Framework bindings | Typed `AcGrid` adapters in `@ac-grid/react`, `@ac-grid/vue`, `@ac-grid/angular`, and `@ac-grid/svelte` binding `data`, `columns`, and `gridProps` onto the same `wsx-ac-grid` element |
| 0018 | Grid state | `grid.getState()`, `grid.setState(partial)`, `grid.resetState(keys?)`; `persistState: { key, storage }` restores and saves versioned state (sizing, order, sorting, filters, pagination, scrollTop) |
| 0019 | Custom components | `components: { noRowsOverlayComponent, fullWidthRowComponent, isFullWidthRow, isLoading }`; column `headerComponent` |
| 0020 | Tree data | `treeData: true`, `getDataPath: (row) => string[]`, optional `autoGroupColumnDef` |
| 0022 | Range selection | `rangeSelection: { enabled: true }`; read with `grid.getCellRanges()` |
| 0021 | Master/Detail | `masterDetail: true`, `detailCellRenderer: ({ data, row }) => HTMLElement`, `detailRowHeight` (default 200), `isRowMaster(data)`, `detailExpandMode: "single" \| "multiple"`; the renderer may return a sub-grid |
| 0023 | Clipboard | `clipboard: { enabled: true, suppressClipboardApi, copyToClipboard, readFromClipboard, processCellForClipboard, processCellFromClipboard }`; Ctrl/Cmd+C copies the clicked cell, Ctrl/Cmd+V pastes from it |
| 0024 | Pivot mode | `pivot: { pivotMode: true, pivotKeys?, valueCols? }` (or `grid.pivotConfig`), column `pivot` / `enablePivot` / `aggFunc`; row dimensions come from `grouping.initialGrouping`; pivoted grid is read-only and `exportToCSV` exports the result |
| 0025 | Advanced Excel export | `await grid.exportDataAsExcel(options)` downloads XLSX using the optional ExcelJS peer; supports row modes, styles, formulas, merges, and additional sheets. Pivoted or grouped row reshaping is out of scope |
| 0027 | Tool panels / status bar | `sideBar: true \| { toolPanels: ["columns", "filters", "aggregation"], defaultToolPanel?, hiddenByDefault? }`, `statusBar: { statusPanels: ["rowCount", "aggregation"] }`; `grid.openToolPanel(id)`, `closeToolPanel()`, `setSideBarVisible(bool)` |
| 0028 | Advanced filtering | column `filter: "set" \| "agSetColumnFilter" \| "multi" \| "number" \| "date"`, `filterParams: { values?, filters? }`; `grid.setColumnFilter(id, { type: "set", values })`, `{ type: "multi", operator: "AND" \| "OR", conditions }`, `{ operator: "inRange", value, valueTo }` |
| 0029 | Integrated charts | `enableCharts: true`, `rangeSelection: { enabled: true }`, and `setupIntegratedCharts(grid, { adapter })`; create bar, line, or pie chart from selected range |
| 0030 | Formulas | `createFormulaEngineFromMatrix(matrix)` then `engine.getValue(row, col)`; cycles return `#CYCLE!` |
| 0031 | Server-side row model | `rowModelType: "serverSide"`, `serverSideDatasource: { getRows({ request, success, fail }) }`, `cacheBlockSize`; tree data with `isServerSideGroup` / `getServerSideGroupKey`; `grid.refreshServerSide()`. Needs a bounded grid height unless paginated |
| 0032 | AI toolkit | `import { askGrid, applyGridSuggestion } from "@ac-grid/core/ai"`. `askGrid(grid, question, provider, { includeRowData? })` calls your async `provider(request)` and returns a validated `{ sorting?: [{ id, desc }], columnFilters?: { [id]: { operator, value, valueTo? } } }` without changing the grid; `applyGridSuggestion(grid, suggestion)` revalidates and applies it in one step, on page 1. Omitted fields keep state, empty ones clear it; `columnFilters` replaces all filters. Throws on anything invalid and in pivot mode. Set, multi and custom-filter columns cannot be filtered. Does not fire `onSortingChange` / `onFilterChange`. No network or SDK; rows are sent only with `includeRowData: true` (every field of every row) |
| 0033 | E2E test infrastructure | Playwright browser test harness in `demos/react` (`pnpm test:e2e`) with deterministic fixture data and completed-RFC coverage checks |
| 0035 | RFC-0010 E2E coverage | Browser E2E validation for RFC-0010 grouping, count/avg/sum aggregations, and expand/collapse controls (`/?rfc=0010`) |
| 0047 | Sorting disable | `sorting: { enabled: false }` turns sorting off for every column: header clicks do not reorder rows and no sort indicator renders |
| 0048 | Enter edit focus and value | Enter opens text, number, or date editor with focus and original value preserved |
| 0049 | Enter edit trigger without keyboard navigation | `editTrigger: "enter"` or `"both"` starts edit when keyboard navigation is disabled |
| 0054 | Pagination i18n after connection | Assigning a custom i18n manager to `PaginationControls` after connection updates its labels; assigning a falsy manager keeps the current one; with none, default messages stay |
| 0060 | Editing render replay | No option: with `editingConfig` on, `startEdit`, `cancelEdit` and validation errors from `saveEdit` are painted even when called while the grid is rendering (`/?rfc=0060`) |

## Not implemented (draft or stretch)

0014 data export, 0018 state API, 0026 context menu, 0027 tool panels, 0031 server-side row model.

When one of these is implemented, add its row above and bump `version` in `skill-release.json`.
