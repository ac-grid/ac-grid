# RFC-0032: AI Toolkit（Stretch Goal）

**Status:** Implemented
**版本**: TBD  
**作者**: Albert Li  
**日期**: 2026-06-28  
**相关 RFC**: [0028](0028-advanced-filtering.md), [0031](0031-server-side-row-model.md)

## Summary

自然语言查询转为过滤 / 排序建议。模型由宿主提供，库本身不联网、不带 SDK、不持有 API key。
对标 AG Grid Enterprise AI Toolkit 的过滤 / 排序部分。

## Problem

宿主想用自然语言驱动表格时，目前要自己描述列结构并校验模型输出。

## Goals

- 可插拔 provider：宿主传入异步函数（prompt / schema 进，结构化结果出）。
- `askGrid` 返回过滤 / 排序建议；`applyGridSuggestion` 校验后应用。
- 默认只交给宿主列 schema 与用户请求；行数据仅在显式 opt-in 时给出。

### 非目标

- v1/v2 核心发布阻塞项；替代业务 BI 产品。
- 高亮建议、数据洞察摘要（v1 不做）。
- 新 package、版本号变更、provider SDK。

## Design

落点：`@ac-grid/core` 新增子路径导出 `@ac-grid/core/ai`，根入口不改。`Grid.wsx` 只改渲染补偿（见下）。

- `askGrid(grid, question, provider, { includeRowData? })`：返回已校验的建议，不改表格。
- `applyGridSuggestion(grid, suggestion)`：按当前列再校验一次，用一次 `grid.setState` 应用（同时把 `pageIndex` 归零）；任一项无效则整体抛错，状态不变。
- 建议结构：`{ sorting?, columnFilters? }`。省略的字段保持原状，空值表示清除；`columnFilters` 的值只接受 `FilterCondition`。
- 拒绝：未知键、未知或重复列 id、列或表格禁用的排序 / 过滤、与列类型不符的操作符或值、`multiColumn: false` 时的多列排序。
- set / multi / 自定义过滤列在 v1 中标为不可过滤。schema 不含 `filterParams.values` 与当前过滤值（都属于行数据）。
- 渲染进行中调用 `setState` / `resetState`（含 `applyGridSuggestion`）时，本次渲染结束后补一次重绘；wsx 否则会丢弃该请求。
- `setState` 不触发 `onSortingChange` / `onFilterChange`（沿用现有语义，需写入文档）。

模型契约：

```ts
type AiProvider = (request: AiRequest) => Promise<unknown>; // 返回值按不可信输入处理

interface AiRequest {
    question: string;
    columns: Array<{ id: string; header: string; type: "text" | "number" | "date"; sortable: boolean; operators: FilterOperator[] }>;
    multiSort: boolean;
    rows?: unknown[]; // 仅 includeRowData: true
}

interface AiSuggestion {
    sorting?: Array<{ id: string; desc: boolean }>;
    columnFilters?: Record<string, { operator: FilterOperator; value: string; valueTo?: string }>;
}
```

- text 操作符：`contains`、`notContains`、`equals`、`notEqual`、`startsWith`、`endsWith`、`blank`、`notBlank`。number / date：`equals`、`greaterThan`、`lessThan`、`inRange`。
- 值：number 为有限数字；date 为 `YYYY-MM-DD` 的真实日期；text 非空（`blank` / `notBlank` 除外）。`valueTo` 只用于 `inRange`，两端不能同时为空。
- pivot 模式（`pivotConfig.pivotMode` 且非 tree data）下显示的是生成列，整体拒绝。
- Vite 增加第二个入口后，`index.js` 与 `ai.js` 共享一个过滤类型 chunk；`dist/index.js`、`dist/index.css` 文件名与根导出不变。

### Task 1

`packages/core/src/ai.ts` 与 `packages/core/test/ai.test.ts`（TDD，文件覆盖率 100%）。

### Task 2

`packages/core/package.json` 增加 `./ai` 导出；`packages/core/vite.config.ts` 增加入口并确认 `dist/index.css`、`dist/index.js` 不变名；`scripts/check-public-exports.mjs` 登记 `./ai`。

### Task 3

`demos/react`：确定性假 provider 的 `/?rfc=0032` 验收页与 `RFC-0032` 浏览器测试。

### Task 4

`.spec/rfc/completed/0034-rfc-demo-acceptance-matrix.md` 增加 0032 行；`skills/ac-grid/references/features.md` 增加 0032 行并写用法；`specify advance` / `archive`。

## Acceptance

- 有效建议改变可见行与顺序；无效建议抛错且表格状态不变。
- 默认 provider 入参不含任何单元格值；`includeRowData: true` 时才含。
- `pnpm lint`、`test`、`build`、`check:public-exports`、`check:layer-deps`、`test:e2e` 通过。

## 参考资料

- [AG Grid AI Toolkit](https://www.ag-grid.com/javascript-data-grid/ai-toolkit/)
- [PARITY_MATRIX](../../PARITY_MATRIX.md)
