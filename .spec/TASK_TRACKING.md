# AC Grid – Task Tracking

> **Purpose**: Single source of truth for current sprint and site/docs work.  
> **Sync with**: [ROADMAP.md](./ROADMAP.md), [PARITY_MATRIX.md](./PARITY_MATRIX.md).  
> **Updated**: 2026-08-16

## How to use (including AI / subagent)

1. **Before starting any feature or site work**: Read ROADMAP.md, PARITY_MATRIX.md, and this file.
2. **When picking a task**: Prefer items in "Current focus" and parity gaps marked P0.
3. **When completing a task**: Mark it done here and update ROADMAP + RFC status.
4. **When adding work**: Add under "Current focus" or "Backlog" with a short scope.

---

## Current focus

- [x] ACG-2: AG Grid parity matrix + gap RFCs (0017–0032) in `.spec/rfc/`
- [x] Site rebrand for acgrid.dev (meta, CNAME, hero copy)
- [x] Site redesign: violet theme, Docs (API + guide), Samples by feature
- [ ] Fix site build (tsconfig base / 404)
- [x] RFC-0005 virtual scrolling — row virtualization shipped (`Virtualizer` + Grid + tests)
- [x] RFC-0019 custom components — PR #16 merged (ACG-13 done)
- [x] Horizontal scroll sync (header/body) — PR #17 merged (ACG-118 done)
- [x] RFC-0019 custom components — PR #16 merged (ACG-13 done)
- [x] v0.3.0: Grouping/aggregation (0010) — 已完成 (ACG-21 / ACG-121)
- [x] v0.4.0: Theme advanced (0011) — 已完成 (ACG-14)
- [x] Stage 10: RFC-0034 completed RFC demo acceptance matrix (ACG-120)
- [x] v0.4.0: Keyboard (0012); Accessibility (0013)
- [x] Implement RFC 0013: Accessibility (RFC 0013)

---

## Parity planning (ACG-2) — Done 2026-06-28

| Deliverable                           | Path                          | Status          |
| ------------------------------------- | ----------------------------- | --------------- |
| AG Grid ↔ AC Grid 对标矩阵            | `.spec/PARITY_MATRIX.md`      | Done            |
| Community 缺口 RFC 0017–0019          | `.spec/rfc/0017`–`0019`       | Done (draft)    |
| Enterprise 对标 RFC 0020–0029         | `.spec/rfc/0020`–`0029`       | Done (draft)    |
| Stretch RFC 0030–0032                 | `.spec/rfc/0030`–`0032`       | Done (draft)    |
| RFC 索引更新                          | `.spec/ROADMAP.md`            | Done            |
| 路线图 Phase 2/3                      | `.spec/ROADMAP.md`            | Done            |
| **RFC → Issue 映射（32 个子 issue）** | `.spec/ISSUE_REGISTRY.md`     | Done 2026-06-29 |

---

## Site & docs (this sprint)

| Task                                 | Status  | Notes                                |
| ------------------------------------ | ------- | ------------------------------------ |
| TASK_TRACKING.md + ROADMAP sync rule | Done    | This file + parity matrix            |
| Violet design system                 | Done    | site/design-system/ac-grid/MASTER.md |
| Docs structure                       | Done    | Getting Started, API, Features       |
| Site build (tsconfig)                | Pending | Resolve extends / 404                |

---

## Backlog (from ROADMAP + PARITY_MATRIX)

### Phase 1 — Community (v0.1.0–v0.5.0)

- v0.1.0: Column resizing (RFC-0004), 100% test coverage, Storybook
- v0.2.0: Virtual scroll (0005), Pagination (0006), Row selection (0007)
- v0.3.0: Pinning (0008) ✅, Cell editing (0009) ✅, Grouping/aggregation (0010) ✅
- v0.4.0: Custom components (0019) ✅, Theme advanced (0011) ✅, Keyboard (0012) ✅, a11y (0013) ✅
- v0.5.0: CSV export (0014) ✅, i18n (0015) ✅, Framework bindings (0017), State API (0018)

### Phase 2 — Enterprise (v1.1.0–v1.2.0)

- v1.1.0: Tree (0020), Master/Detail (0021), Range selection (0022), Clipboard (0023), Menus (0026)
- v1.2.0: Pivot (0024), Excel advanced (0025), Tool panels (0027), Advanced filter (0028), Charts (0029)

### Phase 3 — Stretch (v2.0.0+)

- Formulas (0030) ✔️ 引擎已完成；SSRM (0031), AI Toolkit (0032)

## ROADMAP ↔ Task sync

- **PARITY_MATRIX** = what AG Grid has vs what we plan.
- **ROADMAP** = version scope, RFC links, release dates.
- **TASK_TRACKING** = concrete next steps and site/docs chores.

## Active

- [ ] Track RFC 0016: Theme system architecture (RFC 0016)
- [ ] Track RFC 0026: Context and column menus (RFC 0026)
- [x] Track RFC 0028: Advanced filtering (RFC 0028)
  - [ ] `filter: 'agSetColumnFilter'` 等价注册
  - [ ] Multi Filter AND/OR 组合
  - [ ] 与 0003 文本过滤共存
  - [ ] 大数据集 Set Filter 虚拟列表
- [ ] Implement RFC 0036: Demo and E2E quality remediation (RFC 0036)
- [ ] Implement RFC 0037: Dev port assignment and Spark registration (RFC 0037)
- [ ] Implement RFC 0038: RFC-0005 虚拟滚动验证计划 (RFC 0038)
- [ ] Implement RFC 0039: RFC-0036 P1 demo defects (Umbrella) (RFC 0039)
  - [ ] Implement RFC 0040: Selection column order (child of 0039) (RFC 0040)
  - [ ] Implement RFC 0041: Pinned column theme and horizontal scroll demo (child of 0039) (RFC 0041)
  - [ ] Implement RFC 0042: Empty and loading overlay theme (child of 0039) (RFC 0042)
- [ ] Implement RFC 0043: Full coverage to 100% (Umbrella) (RFC 0043)
  - [x] Implement RFC 0044: Unit coverage for logic modules (child of 0043) (RFC 0044)
  - [x] Implement RFC 0045: E2E coverage of P0, P1 and P2 features (child of 0043) (RFC 0045)
  - [ ] Implement RFC 0046: Unit coverage for components (child of 0043) (RFC 0046)
- [ ] Implement RFC 0050: 文档覆盖：API 参考、功能指南与 README (Umbrella) (RFC 0050)
  - [ ] Implement RFC 0051: API 参考文档（由类型定义生成） (child of 0050) (RFC 0051)
  - [ ] Implement RFC 0052: 已实现功能的使用指南 (child of 0050) (RFC 0052)
  - [ ] Implement RFC 0053: 根 README 与文档索引更新 (child of 0050) (RFC 0053)
- [ ] Implement RFC 0059: CI quality gates for pull requests (RFC 0059)

## Done
- [x] Track RFC 0002: Sorting (RFC 0002)
- [x] Track RFC 0003: Filtering (RFC 0003)
- [x] Track RFC 0004: Column resizing (RFC 0004)
- [x] Track RFC 0005: Virtual scrolling (RFC 0005)
- [x] Track RFC 0006: Pagination (RFC 0006)
- [x] Track RFC 0007: Row selection (RFC 0007)
- [x] Track RFC 0008: Column pinning (RFC 0008)
- [x] Track RFC 0009: Cell editing (RFC 0009)
- [x] Track RFC 0019: Custom components (RFC 0019)
- [x] Implement RFC 0023: Clipboard operations (ACG-25) (RFC 0023)
- [x] Track RFC 0030: Formulas (RFC 0030)

---
- [x] Track RFC 0001: AC Grid architecture (RFC 0001)

- [x] Track RFC 0010: Grouping and aggregation (RFC 0010)

- [x] Track RFC 0011: Theme system (RFC 0011)

- [x] Track RFC 0012: Keyboard navigation ([RFC-0012 已完成](./rfc/completed/0012-keyboard-navigation.md))

- [x] Track RFC 0013: Accessibility (RFC 0013)

- [x] Track RFC 0015: Internationalization (RFC 0015)

- [x] Track RFC 0022: Range selection (RFC 0022)
- [x] Track RFC 0014: Data export (RFC 0014) ✅ Completed
- [x] Track RFC 0029: Integrated charts (RFC 0029)
- [x] Implement RFC 0047: Honor sorting.enabled=false in Grid (RFC 0047)
- [x] Track RFC 0034: Completed RFC demo acceptance matrix (RFC 0034)
- [x] Track RFC 0018: Grid state API (RFC 0018)
- [x] Implement RFC 0048: Enter 进入编辑时输入框聚焦并显示原值 (RFC 0048)
- [x] Implement RFC 0049: 未开键盘导航时 Enter 触发编辑仍生效 (RFC 0049)
- [x] Implement RFC 0054: PaginationControls 动态更新自定义 i18n (RFC 0054)
- [x] Track RFC 0017: Framework bindings (RFC 0017)
- [x] Implement RFC 0055: 修复 Dependabot 依赖漏洞告警 (RFC 0055)
- [x] Implement RFC 0056: Select-all handler error and RFC-0007 E2E render race (RFC 0056)
- [x] Implement RFC 0057: apps/site typecheck, lint and test failures (RFC 0057)
- [x] Implement RFC 0058: Runtime test of the ECharts adapter on ECharts 6 (RFC 0058)
- [x] Track RFC 0033: E2E test infrastructure (RFC 0033)
- [x] Track RFC 0035: RFC-0010 E2E coverage (RFC 0035)
- [x] Track RFC 0020: Tree data (RFC 0020)
- [x] Track RFC 0021: Master/detail (RFC 0021)
- [x] Track RFC 0024: Pivot mode (RFC 0024)
- [x] Track RFC 0027: Tool panels and status bar (RFC 0027)
  - [x] `sideBar: { toolPanels: [...] }`
  - [x] 内置 panels：`columns`, `filters`, `aggregation`
  - [x] `statusBar: { statusPanels: [...] }`
  - [x] 主题 token 一致（0016）
- [x] Track RFC 0025: Advanced Excel export (RFC 0025)
  - [x] `exportDataAsExcel()` API
  - [x] 列宽、字体、背景色映射
  - [x] 可选依赖 `exceljs`（按需加载）
  - 分组/透视行重塑不在 RFC 0025 范围内
- [x] Track RFC 0031: Server-side row model (RFC 0031)
  - [x] `rowModelType: 'serverSide'`
  - [x] `getRows(params)` 异步数据源接口
  - [x] 缓存块 (block) 与预取
  - [x] 与 0020 树形懒加载、0024 透视服务端模式
- [x] Track RFC 0032: AI toolkit (RFC 0032)
  - [x] 可插拔 provider（宿主异步函数）
  - [x] `askGrid` / `applyGridSuggestion` 过滤与排序建议
  - [x] 行数据默认不交给 provider（显式 opt-in）

- [x] Implement RFC 0060: Replay grid renders requested during editing transitions (RFC 0060)






