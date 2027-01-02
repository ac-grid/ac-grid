# RFC-0034: 已完成 RFC 演示验收矩阵 (Completed RFC Demo Acceptance Matrix)

**状态**: ✔️ 已完成  
**Status:** Implemented  
**版本**: 0.4.0  
**作者**: Albert Li  
**日期**: 2026-10-11  
**完成日期**: 2026-10-11  
**关联 Issue**: [ACG-120](mention://issue/01a1040d-8350-7ea7-9bd3-0a85f1e1145a)  
**相关 RFC**: [0033](0033-e2e-test-infrastructure.md), [0035](0035-rfc-0010-e2e-coverage.md)

## Summary

Establish a binding acceptance matrix between completed RFCs, runnable demo benchmark routes (`demos/react`), and live Playwright E2E test evidence. Registry `done` or code implementation alone is not considered product-complete — this matrix serves as the formal gate for delivery and verification.

## Problem

Across the AC Grid repository, multiple RFCs were moved to `completed/` or marked `done` in the issue registry without formal binding to live interactive demo routes and automated browser tests. Prior to this RFC, regression in browser-rendered Web Components could occur undetected even when unit tests passed. A clear completion gate requires:
1. Every completed capability to be bound to an interactive demo scenario;
2. Core user behaviors to be explicitly enumerated;
3. Reproducible end-to-end (E2E) Playwright browser evidence verifying those behaviors.

## Goals

- Establish the completed-RFC demo acceptance matrix linking RFC ID, title, demo route/hash, required behaviors, and E2E test coverage.
- Formulate the acceptance rules and completion gate criteria: an RFC cannot be considered product-complete without runnable demo integration and browser test evidence.
- Identify current coverage status and explicitly track known gaps (e.g. RFC-0011 advanced theme demo, RFC-0023 clipboard browser wiring).
- Integrate acceptance requirements with CI/CD workflows and the `specify` RFC lifecycle.

## Non-goals

- Implementing full headless server-side row models (SSRM, RFC-0031).
- Out-of-browser mock unit test replacements for real DOM interactions.

## 概述

AC Grid 建立「已完成 RFC 演示验收矩阵」（Demo Acceptance Matrix），将所有已实现/已完成的 RFC 绑定至 `demos/react` 验收台（运行在 开发 `http://127.0.0.1:5198`，E2E `http://127.0.0.1:5201`），定义明确的交互行为与 Playwright 自动化测试证据。

任何在 `ISSUE_REGISTRY.md` 或 `.spec/rfc/completed/` 中标记为完成的功能，必须满足此矩阵的要求，才能视为真正达成产品级完成（Product Complete）。

---

## 演示验收矩阵 (Demo Acceptance Matrix)

| RFC ID | 功能名称 | 演示路由 (`demos/react`) | 关键验收交互 / 必需行为 | 自动化 E2E 证据 | 矩阵状态 |
| :--- | :--- | :--- | :--- | :--- | :---: |
| **0001** | AC Grid 架构 & WC 入口 | `/?rfc=0001` | 挂载一个 `<wsx-ac-grid>`；3 个表头文字正确；10 行各 3 个单元格，姓名非空、年龄为数字；点击表头后 DOM 顺序为升序，再点为降序 | `demos/react/e2e/rfc-validation.spec.ts` (`RFC-0001 renders the declared columns...`) | ✅ 达标 |
| **0002** | 排序功能 | `/?rfc=0002` | 1. 点击 firstName 表头触发升降序排序并重排 DOM<br>2. 鼠标横向滚轮保持 header 与 body scrollLeft 像素对齐<br>3. 真实拖拽表头完成列顺序重排 | `demos/react/e2e/rfc-validation.spec.ts` (`RFC-0002 sorting`, `RFC-0002 horizontal scroll`, `RFC-0002 reorders columns`) | ✅ 达标 |
| **0003** | 过滤功能 | `/?rfc=0003` | 全局搜索框输入非匹配关键字时，表格行数即时收敛至 0 | `demos/react/e2e/rfc-validation.spec.ts` (`RFC-0003 filters rows...`) | ✅ 达标 |
| **0004** | 列调整大小 | `/?rfc=0004` | 拖拽表头右边缘 `.resizer` 句柄改变列宽，释放后宽度大于初始值 | `demos/react/e2e/rfc-validation.spec.ts` (`RFC-0004 changes column width...`) | ✅ 达标 |
| **0005** | 虚拟滚动 | `/?e2e=virtual-scroll` | 100K 级超大数据集渲染时，DOM 节点数维持窗口切片（<50 行），滚动后视口复用 | `demos/react/e2e/virtual-scrolling.spec.ts` (`mounts far fewer DOM rows`, `keeps DOM row window small`) | ✅ 达标 |
| **0006** | 分页功能 | `/?rfc=0006` | 点击分页控件跳转至第 2 页，文本更新为 "Page 2 of 10" 且数据刷新 | `demos/react/e2e/rfc-validation.spec.ts` (`RFC-0006 changes page...`) | ✅ 达标 |
| **0007** | 行选择与选择列 | `/?rfc=0007` | 初始选择列在首位；拖拽普通列后顺序正确；复选框与行文字垂直对齐误差不超过 2px；单行、Shift 范围、全选与取消均反映在选中 ID 中 | `demos/react/e2e/rfc-validation.spec.ts` (`RFC-0007 keeps selection first and verifies checkbox selection behavior`) | ✅ 达标 |
| **0008** | 列固定 (Pinning) | `/?rfc=0008` | 左右固定列计算对应 sticky 偏移，元素具备 `position: sticky` 样式 | `demos/react/e2e/rfc-validation.spec.ts` (`RFC-0008 pins configured columns`) | ✅ 达标 |
| **0009** | 单元格编辑 | `/?rfc=0009` | 双击进入编辑；Enter 保存新值；Escape 丢弃未保存值 | `demos/react/e2e/rfc-validation.spec.ts` (`RFC-0009 saves edits with Enter and cancels edits with Escape`) | ✅ 达标 |
| **0010** | 行分组与数据聚合 | `/?rfc=0010` | 1. 渲染分组头并计算 count/avg/sum 聚合值<br>2. 点击「全部折叠」收起至 3 个分组头<br>3. 点击单行展开及「全部展开」恢复全部叶子行 | `demos/react/e2e/rfc-validation.spec.ts` (`RFC-0010 groups rows...`) | ✅ 达标 |
| **0015** | 国际化 (i18n) | `/?rfc=0015` | 配置 zh-CN 语言包时，分页组件展示「显示第 1 至 10 条」中文本地化文案 | `demos/react/e2e/rfc-validation.spec.ts` (`RFC-0015 renders pagination text from the zh-CN language pack`) | ✅ 达标 |
| **0016** | 主题系统基础 | `/?rfc=0016` | 修改宿主 `--ac-grid-bg-cell` 后，Grid 内部表面背景应用相同计算颜色 | `demos/react/e2e/rfc-validation.spec.ts` (`RFC-0016 applies theme variables to the validation grid`) | ✅ 达标 |
| **0017** | 框架绑定 (Framework bindings) | `/?rfc=0017` | 通过 `@ac-grid/react` 的 `<AcGrid>` 渲染行与列；点击更新按钮后在同一 `<wsx-ac-grid>` 实例上更新行、列并清除已移除的 `gridProps` | `demos/react/e2e/rfc-validation.spec.ts` (`RFC-0017 renders rows and columns through the React adapter and updates props on the same custom element`) | ✅ 达标 |
| **0019** | 自定义组件 | `/?rfc=0019` | 挂载用户自定义 header 渲染组件并显示 "Custom Name" | `demos/react/e2e/rfc-validation.spec.ts` (`RFC-0019 renders custom header component`) | ✅ 达标 |
| **0020** | 树形数据 | `/?rfc=0020` | 1. 三层树初始折叠仅显示根层<br>2. 点击展开/折叠逐层显示与收起子节点并保持顺序<br>3. 行缩进由 depth 驱动（0px / 20px / 40px） | `demos/react/e2e/rfc-validation.spec.ts` (`RFC-0020 renders a three-level tree...`) | ✅ 达标 |
| **0021** | 主从表格 | `/?rfc=0021` | 主行展开后紧随子表格，收到该行数据；折叠后移除；排序后详情跟随主行；非主行无展开按钮；虚拟滚动高度计入详情高度 | `demos/react/e2e/rfc-validation.spec.ts` (`RFC-0021 ...`) | ✅ 达标 |
| **0030** | 单元格公式引擎 | `/?rfc=0030` | 独立引擎（未接入 Grid）：可编辑公式表输入数字与 `=` 公式；SUM、AVG、MAX-MIN、COUNT 求值；`#DIV/0!`、`#NAME?`、`#CYCLE!` 及环路消除后恢复；改动输入后依赖格增量重算 | `demos/react/e2e/rfc-validation.spec.ts` (`RFC-0030 formula engine` 下 5 个用例) | ✅ 达标 |
| **0031** | 服务端行模型 | `/?rfc=0031` | 行按块从数据源读取；滚动到末尾才请求末尾块；点击表头由服务端排序 | `demos/react/e2e/rfc-validation.spec.ts` (`RFC-0031 loads server blocks...`) | ✅ 达标 |
| **0032** | AI 工具包 | `/?rfc=0032` | 假 provider 的有效建议过滤并排序行；引用未知列时整体拒绝、行不变；provider 入参不含单元格值 | `demos/react/e2e/rfc-validation.spec.ts` (`RFC-0032 applies a valid AI suggestion...`) | ✅ 达标 |
| **0047** | 禁用排序 | `/?rfc=0047` | 设置 `sorting.enabled=false` 后，点击表头不改变行顺序，也不显示排序指示器 | `demos/react/e2e/rfc-validation.spec.ts` (`sorting.enabled=false keeps row order and hides sort indicators (RFC-0047)`) | ✅ 达标 |
| **0048** | Enter 编辑焦点与原值 | `/?rfc=0048` | text、number、date 三类编辑器按 Enter 后均获得焦点并保留原值 | `demos/react/e2e/rfc-validation.spec.ts` (`RFC-0048 focuses ...`) | ✅ 达标 |
| **0049** | 无键盘导航时 Enter 触发编辑 | `/?rfc=0049` | enter/both 在键盘导航关闭时启动编辑；doubleClick 不响应 Enter；开启导航时只启动一次 | `demos/react/e2e/rfc-validation.spec.ts` (`RFC-0049 ...`) | ✅ 达标 |
| **0054** | 分页 i18n 动态更新 | `/?rfc=0054` | 页面按钮展示默认文案、连接后赋自定义 i18n、再赋 falsy 值保留自定义文案；同时显示当前分页标签 | `demos/react/e2e/rfc-validation.spec.ts` (`RFC-0054 demonstrates default, custom, and falsy-assignment labels through page controls`) | ✅ 达标 |
| **0011** | 高级主题功能 | `/?rfc=0011` | 预览主题改变 `--ac-grid-bg-header` 且不改变已应用主题；取消预览恢复原值；应用后持久 | `demos/react/e2e/rfc-validation.spec.ts` (`RFC-0011 previews a theme...`) | ✅ 达标 |
| **0012** | 键盘导航 | `/?rfc=0012` | 重渲染后焦点保留；方向键、Tab、Shift+Tab 移动单元格焦点；Enter 进入编辑，Escape 丢弃编辑 | `demos/react/e2e/rfc-validation.spec.ts` (`RFC-0012 keeps keyboard focus...`, `RFC-0012 navigates with Tab...`) | ✅ 达标 |
| **0013** | 可访问性 | `/?rfc=0013` | Grid、表头、行与单元格提供可访问角色和索引；排序方向及 live status 文案同步变化 | `demos/react/e2e/rfc-validation.spec.ts` (`RFC-0013 exposes accessible grid roles and labels in the browser`) | ✅ 达标 |
| **0014** | 数据导出 | `/?rfc=0014` | 点击 Export CSV 触发下载；文件名、CSV 表头和表格数据正确 | `demos/react/e2e/rfc-validation.spec.ts` (`RFC-0014 downloads CSV with headers and grid data`) | ✅ 达标 |
| **0022** | 范围选择 | `/?rfc=0022` | 拖拽选择矩形范围后 API 返回起止行及列 ID，且四个对应单元格标记为已选择 | `demos/react/e2e/rfc-validation.spec.ts` (`RFC-0022 selects and highlights a rectangular cell range by dragging`) | ✅ 达标 |
| **0023** | 剪贴板操作 | `/?rfc=0023` | 点选单元格后 Ctrl/Cmd+C 复制其文本；点选起始格后 Ctrl/Cmd+V 按 TSV 矩阵写入相邻单元格 | `demos/react/e2e/rfc-validation.spec.ts` (`RFC-0023 copies...`, `RFC-0023 pastes...`) | ✅ 达标 |
| **0018** | Grid 状态 API | `/?rfc=0018` | 点击按钮后 `setState` 应用排序并按年龄升序重排行，`getState()` 输出含该排序；`resetState` 后排序清空 | `demos/react/e2e/rfc-validation.spec.ts` (`RFC-0018 sets and resets grid state through the state API`) | ✅ 达标 |
| **0024** | 透视模式 | `/?rfc=0024` | 按行维度分组、按透视值生成列并聚合；生成列可固定；导出 CSV 为透视结果 | `demos/react/e2e/rfc-validation.spec.ts` (`RFC-0024 pivots values into pinned columns...`) | ✅ 达标 |
| **0025** | Excel export | `/?rfc=0025` | 下载 XLSX 并验证工作表和网格数据；透视或分组行重塑不在范围内 | `demos/react/e2e/rfc-validation.spec.ts` (`RFC-0025 downloads a readable Excel workbook`) | ✅ 达标 |
| **0027** | 工具面板与状态栏 | `/?rfc=0027` | 侧边面板隐藏/恢复列、按列过滤、选择聚合；状态栏行数与聚合摘要随之更新，面板与状态栏在虚拟滚动区域之外 | `demos/react/e2e/rfc-validation.spec.ts` (`RFC-0027 tool panels and status bar`) | ✅ 达标 |
| **0028** | 高级过滤 | `/?rfc=0028` | Set Filter 虚拟列表可搜索并过滤；Multi Filter AND/OR；数字与日期范围过滤；与文本过滤共存 | `demos/react/e2e/rfc-validation.spec.ts` (`RFC-0028 advanced filtering`) | ✅ 达标 |
| **0029** | 集成图表 | `/?rfc=0029` | 拖选单元格范围并创建柱状图；图表显示所选行的姓名分类和年龄数据 | `demos/react/e2e/rfc-validation.spec.ts` (`RFC-0029 creates a bar chart from selected grid data`) | ✅ 达标 |
| **0060** | 编辑切换渲染重放 | `/?rfc=0060` | 编辑框刚插入、表格仍在渲染时按 Escape，编辑框关闭且单元格保留原值 | `demos/react/e2e/rfc-validation.spec.ts` (`RFC-0060 closes the editor...`) | ✅ 达标 |

---

## 验收规则与完成门禁 (Completion Gate Rules)

1. **唯一可信路由源**:
   `demos/react/src/rfcValidationDemos.ts` 中的 `RFC_VALIDATION_ORDER` 必须包含所有提供交互验收的 RFC。
2. **端到端自动化一致性**:
   `demos/react/e2e/coverage.spec.ts` 中的断言 `every validation demo RFC has an E2E test` 必须始终保持 100% 通过。新增任何演示 RFC 都必须在 `rfc-validation.spec.ts` 中提供对应的 `test("RFC-XXXX ...")` 用例。
3. **数据确定性保证**:
   `demos/react/src/stories/makeData.ts` 固定 `FIXTURE_SEED`，保证 Playwright 测试在不同环境与重复加载下看到完全一致的行快照。
4. **CI 门禁约束**:
   任何进入 `main` 的 PR 必须通过 GitHub Actions 中的 unit test 以及 Playwright e2e 门禁 (`CI=1 pnpm test:e2e`)。
5. **归档准则**:
   未达标或存在 browser wiring 缺口的 RFC 必须在验收矩阵中如实记录缺口并建立跟踪，不允许虚标。

## Acceptance

1. All completed RFCs are mapped to interactive validation demo routes (`/?rfc=NNNN`) and explicit verification behaviors.
2. The demo validation suite passes 100% on Playwright (`pnpm test:e2e`).
3. `e2e/coverage.spec.ts` verifies that every registered demo RFC has browser test coverage.
4. Fixture data is deterministic across reloads.
5. Known gaps (RFC-0011, RFC-0023) are formally documented and tracked.

---

## 验收结果 (Acceptance Evidence)

- **E2E 测试套件全绿**:
在单 worker 及 CI 模式下运行 `CI=1 pnpm test:e2e`，19 个端到端测试均稳定通过（覆盖 0001, 0002, 0003, 0004, 0005, 0006, 0007, 0008, 0009, 0010, 0015, 0016, 0019, 0030 及覆盖率校验与数据确定性校验）。该记录是 RFC-0034 初次交付时的历史结果；当前矩阵与回归用例以本文件各行和实时 Playwright 套件为准。
- **单元测试全绿**:
  运行 `pnpm test`，全套 28 个测试文件、204 个测试 100% 通过。
