# AC Grid 项目路线图

> **最后更新**: 2026-08-16  
> **当前版本**: v0.3.0 (进行中)  
> **下一版本**: v0.4.0（目标：v0.3.0 分组聚合完成后）  
> **对标文档**: [PARITY_MATRIX.md](./PARITY_MATRIX.md)

## 📍 项目愿景

AC Grid 致力于成为 **基于 Web Components 标准的高性能数据表格组件库**，作为 ag-Grid 的开源替代方案。我们的目标是提供：

- 🎯 **框架无关**: 可在任何前端框架中使用
- ⚡ **高性能**: 支持 100K+ 行数据
- 🎨 **易定制**: 灵活的主题和样式系统
- 📦 **轻量级**: 最小化包体积
- 🔧 **开发友好**: 完整的 TypeScript 支持和文档

---

## 🎯 当前状态

### ✅ 已完成功能（v0.0.1）

- [x] 基础表格渲染
- [x] 列定义和配置
- [x] 自定义单元格渲染
- [x] 列拖拽重排序
- [x] 行拖拽重排序
- [x] 基于 @tanstack/table-core 的状态管理
- [x] Web Components 集成
- [x] TypeScript 类型定义
- [x] Monorepo 架构（pnpm + Turborepo）
- [x] 基础文档和示例
- [x] RFC 系统建立（15+ RFC 规划）

### ✅ 已完成（v0.0.2）

- [x] [RFC-0016: 主题系统架构](./rfc/0016-theme-system.md) - ✅ RFC 完成
- [x] 创建 `@ac-grid/theme-base` 包 - ✅ 已完成
- [x] 创建 `@ac-grid/theme-default` 包 - ✅ 已完成
- [x] 更新 `@ac-grid/core` 使用主题系统 - ✅ 已完成（使用CSS Grid，硬编码值）

---

## 🗺️ 版本规划

### 📦 v0.0.2 - 主题系统基础（2026年2月）

**目标**: 建立主题系统架构，为所有后续功能提供统一的样式基础

> ⚠️ **重要**: 此版本必须在所有功能开发前完成，避免后期大规模样式重构

| 包名                   | 版本  | 描述                  | RFC                                | 工作量 | 状态      |
| ---------------------- | ----- | --------------------- | ---------------------------------- | ------ | --------- |
| @ac-grid/theme-base    | 0.1.0 | 主题系统基础架构      | [0016](./rfc/0016-theme-system.md) | 2天    | ✅ 已完成 |
| @ac-grid/theme-default | 0.1.0 | Light & Dark 预设主题 | [0016](./rfc/0016-theme-system.md) | 1天    | ✅ 已完成 |
| @ac-grid/core          | 0.0.2 | 更新使用主题系统      | [0016](./rfc/0016-theme-system.md) | 1天    | ✅ 已完成 |

**里程碑**:

- [x] 完成 RFC-0016 编写
- [x] 创建 theme-base 包
  - [x] 定义 ACGridTheme 接口
  - [x] 实现 ThemeManager 类
  - [x] 实现工具函数
  - [ ] 100% 单元测试覆盖率（待补充）
- [x] 创建 theme-default 包
  - [x] 实现 Light 主题
  - [x] 实现 Dark 主题
  - [x] 自动注册逻辑
- [x] 更新 core 包
  - [x] 使用 CSS Grid 布局
  - [x] 使用硬编码值（当前实现）
  - [x] 更新所有组件样式
- [x] 文档和示例
  - [x] 主题系统文档（THEME-GUIDE.md）
  - [x] 主题切换示例
  - [x] 自定义主题指南
- [ ] 发布 v0.0.2（待测试和验证）

**交付物**:

- ✅ 完整的主题系统架构（独立包设计）
- ✅ Light & Dark 预设主题
- ✅ 主题切换 API
- ✅ 完整的 TypeScript 类型定义
- ✅ 100% 测试覆盖率
- ✅ 主题系统文档

**预计发布**: 2026年2月中旬

**技术亮点**:

- 🎨 独立包架构，关注点分离
- ⚡ CSS 变量驱动，零运行时开销
- 🔧 完全类型安全
- 🌍 支持社区主题包
- 📦 按需加载

---

### 📦 v0.1.0 - 基础数据操作（2026年3月）

**目标**: 实现表格的核心数据操作功能

| 功能       | RFC                                               | 状态      | 优先级 | 预计工作量 | 负责人    |
| ---------- | ------------------------------------------------- | --------- | ------ | ---------- | --------- |
| 排序功能   | [0002](./rfc/completed/0002-sorting-feature.md)   | ✔️ 已完成 | P0     | 7-9天      | TBD       |
| 过滤功能   | [0003](./rfc/completed/0003-filtering-feature.md) | ✔️ 已完成 | P0     | 7-10天     | Albert Li |
| 列调整大小 | [0004](./rfc/completed/0004-column-resizing.md)   | ✔️ 已完成 | P1     | 5-7天      | Albert Li |

**里程碑**:

- [x] 完成所有 RFC 编写
- [x] 实施排序功能
- [x] 实施过滤功能
- [x] 实施列调整大小
- [ ] 单元测试覆盖率达到 100%
- [ ] 创建 Storybook 示例
- [ ] 发布 v0.1.0-alpha
- [ ] 发布 v0.1.0

**预计发布**: 2026年3月初

---

### 📦 v0.2.0 - 性能和交互优化（2026年4月）

**目标**: 支持大数据集和增强用户交互

| 功能     | RFC                                               | 状态      | 优先级 | 预计工作量 | 负责人 |
| -------- | ------------------------------------------------- | --------- | ------ | ---------- | ------ |
| 虚拟滚动 | [0005](./rfc/completed/0005-virtual-scrolling.md) | ✔️ 已完成 | P0     | 10-14天    | TBD    |
| 分页功能 | [0006](./rfc/completed/0006-pagination.md)        | ✔️ 已完成 | P0     | 5-7天      | TBD    |
| 行选择   | [0007](./rfc/completed/0007-row-selection.md)     | ✔️ 已完成 | P1     | 5-7天      | TBD    |

**里程碑**:

- [ ] 完成所有 RFC 编写
- [ ] 实施虚拟滚动（支持 100K+ 行）
- [x] 实施分页功能
- [x] 实施行选择
- [ ] 性能基准测试
- [ ] 大数据集测试（10K, 50K, 100K 行）
- [ ] 发布 v0.2.0

**预计发布**: 2026年4月中旬

---

### 📦 v0.3.0 - 高级功能（2026年5月）

**目标**: 实现高级表格功能

| 功能       | RFC                                            | 状态      | 优先级 | 预计工作量 | 负责人     |
| ---------- | ---------------------------------------------- | --------- | ------ | ---------- | ---------- |
| 列固定     | [0008](./rfc/completed/0008-column-pinning.md) | ✅ 已完成 | P1     | 7-9天      | TBD        |
| 单元格编辑 | [0009](./rfc/completed/0009-cell-editing.md)   | ✅ 已完成 | P0     | —          | 2026-07-26 |
| 分组和聚合 | [0010](./rfc/completed/0010-grouping-aggregation.md) | ✅ 已完成 | P1 | — | 2026-10-08 |

**里程碑**:

- [x] 完成所有 RFC 编写
- [x] 实施列固定
- [x] 实施单元格编辑
- [x] 实施行分组和聚合
- [x] 集成测试
- [x] 高级功能文档
- [x] 发布 v0.3.0

**预计发布**: 2026年5月底

---

### 📦 v0.4.0 - 用户体验（2026年6月）

**目标**: 提升用户体验和可用性

| 功能       | RFC                                               | 状态               | 优先级 | 预计工作量 | 负责人     |
| ---------- | ------------------------------------------------- | ------------------ | ------ | ---------- | ---------- |
| 主题系统   | [0011](./rfc/completed/0011-theme-system.md)      | ✅ 已完成          | P0     | —          | 2026-10-03 |
| 键盘导航   | [0012](./rfc/completed/0012-keyboard-navigation.md) | ✅ 已完成 | P1 | — | 2026-10-16 |
| 可访问性   | [0013](./rfc/completed/0013-accessibility.md)             | ✅ 已完成          | P0     | —          | 2026-10-16 |
| 自定义组件 | [0019](./rfc/completed/0019-custom-components.md) | ✅ 已完成 (PR #16) | P0     | —          | 2026-08-16 |

**里程碑**:

- [x] 完成所有 RFC 编写
- [x] 实施自定义组件 (0019)
- [x] 实施主题系统（Light/Dark/自定义/动画/预览/包支持）
- [x] 实施键盘导航
- [x] 实施 ARIA 属性和可访问性 (0013)
- [x] 可访问性审计 (0013)
- [ ] 主题定制文档
- [ ] 发布 v0.4.0

**预计发布**: 2026年6月中旬

---

### 📦 v0.5.0 - 数据导出和国际化（2026年7月）

**目标**: 完善数据导出和多语言支持

| 功能     | RFC                                        | 状态      | 优先级 | 预计工作量 | 负责人 |
| -------- | ------------------------------------------ | --------- | ------ | ---------- | ------ |
| 数据导出 | [0014](rfc/completed/0014-data-export.md)          | ⏳ 待规划 | P1     | 5-7天      | TBD    |
| 国际化   | [0015](./rfc/completed/0015-internationalization.md) | ✔️ 已完成 | P1     | 5-7天      | Albert Li |

**里程碑**:

- [ ] 完成所有 RFC 编写
- [ ] 实施 CSV 和 Excel 导出
- [x] 实施多语言支持
- [x] 添加语言包（中文/英文/其他）
- [ ] 国际化文档
- [ ] 发布 v0.5.0

**预计发布**: 2026年7月初

---

### 📦 v1.0.0 - 正式版本（2026年Q3）

**目标**: 生产就绪，功能完整，文档齐全

**里程碑**:

- [ ] 所有 v0.x 功能稳定
- [ ] 完整的 API 文档
- [ ] 性能基准测试报告
- [ ] 100% 测试覆盖率
- [ ] 完整的 Storybook 文档
- [ ] 浏览器兼容性测试
- [ ] 安全审计
- [ ] 迁移指南（从 v0.x 到 v1.0）
- [ ] 最佳实践文档
- [ ] 社区贡献指南
- [ ] 发布 v1.0.0

**预计发布**: 2026年Q3

---

## 🎯 v1.1.0 - Enterprise 基础（2026年Q4）

**目标**: AG Grid Enterprise 核心能力对标（见 [PARITY_MATRIX](./PARITY_MATRIX.md) Phase 2）

| 功能        | RFC                                                   | 状态      | 优先级 |
| ----------- | ----------------------------------------------------- | --------- | ------ |
| 树形数据    | [0020](rfc/completed/0020-tree-data.md)                       | ✅ 已完成 | P1     |
| 主从表格    | [0021](rfc/completed/0021-master-detail.md)                   | 📝 草稿   | P1     |
| 范围选择    | [0022](./rfc/completed/0022-range-selection.md)       | ✅ 已完成 | P1     |
| 剪贴板      | [0023](./rfc/completed/0023-clipboard-operations.md) | ✅ 已完成 | P1     |
| 右键/列菜单 | [0026](./rfc/0026-context-menu-column-menu.md)        | 📝 草稿   | P2     |
| 分组聚合    | [0010](./rfc/completed/0010-grouping-aggregation.md)  | ✅ 已完成 | P1     |

---

## 🎯 v1.2.0 - Enterprise 高级（2027年Q1）

| 功能            | RFC                                          | 状态    | 优先级 |
| --------------- | -------------------------------------------- | ------- | ------ |
| 透视模式        | [0024](rfc/completed/0024-pivot-mode.md)             | 📝 草稿 | P1     |
| Excel 高级导出  | [0025](rfc/completed/0025-excel-export-advanced.md)  | Implemented | P2     |
| 工具面板/状态栏 | [0027](rfc/completed/0027-tool-panels-status-bar.md) | Implemented | P2     |
| 高级过滤        | [0028](rfc/completed/0028-advanced-filtering.md)     | Implemented | P1     |
| 集成图表        | [0029](./rfc/completed/0029-integrated-charts.md) | ✅ 已完成 | P2     |

---

## 🎯 v2.0.0+ - Stretch

| 功能         | RFC                                         | 状态       |
| ------------ | ------------------------------------------- | ---------- |
| 单元格公式   | [0030](./rfc/completed/0030-formulas.md)    | ✔️ 已完成  |
| 服务端行模型 | [0031](rfc/completed/0031-server-side-row-model.md) | Implemented      |
| AI Toolkit   | [0032](rfc/completed/0032-ai-toolkit.md)            | Implemented   |

---

## 🎯 Stage 10 - 验收基础设施与质量闭环 (Gap Closing & Acceptance)

| 功能 | RFC | 状态 |
| :--- | :--- | :--- |
| E2E 测试基础设施 | [0033](rfc/completed/0033-e2e-test-infrastructure.md) | ✔️ 已完成 |
| 已完成 RFC 演示验收矩阵 | [0034](rfc/completed/0034-rfc-demo-acceptance-matrix.md) | ✔️ 已完成 |
| RFC-0010 E2E 覆盖闭环 | [0035](rfc/completed/0035-rfc-0010-e2e-coverage.md) | ✔️ 已完成 |

### Community 补齐（v0.4.0–v0.5.0，原「未来版本」）

| 功能                         | RFC                                               | 状态      |
| ---------------------------- | ------------------------------------------------- | --------- |
| Framework bindings React/Vue/Angular/Svelte | [0017](./rfc/completed/0017-framework-bindings.md) | ✔️ 已完成 |
| Grid 状态 API                | [0018](rfc/completed/0018-grid-state-api.md)              | ✔️ 已完成 |
| 自定义 Header/Filter/Overlay | [0019](./rfc/completed/0019-custom-components.md) | ✔️ 已完成 |

---

## 📊 进度追踪

### 整体进度

```
v0.0.1 ████████████████████████████████ 100% ✅ 已完成
v0.0.2 ████████████████████████████████ 100% ✅ 已完成（待发布归档）
v0.1.0 ████████████████████████████████ 100% ✅ 已完成（排序/过滤/列宽）
v0.2.0 ████████████████████████████████ 100% ✅ 已完成（虚拟滚动/分页/行选择）
v0.3.0 ████████████████░░░░░░░░░░░░░░░░  50% 🚧 进行中 (列固定 ✅ 单元格编辑 ✅ 分组聚合 ⏳)
v0.4.0 ░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░   0% ⏳ 待开始 (0011/0019 remaining)
v0.5.0 ░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░   0% ⏳ 待开始
v1.0.0 ░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░   0% ⏳ 待开始
```

### 功能实现状态

| 分类     | 已完成 | 进行中 | 待开始 | 总计   | 完成率  |
| -------- | ------ | ------ | ------ | ------ | ------- |
| 基础功能 | 6      | 0      | 0      | 6      | 100%    |
| 数据操作 | 2      | 0      | 1      | 3      | 66%     |
| 布局显示 | 1      | 0      | 2      | 3      | 33%     |
| 性能优化 | 0      | 0      | 2      | 2      | 0%      |
| 交互功能 | 1      | 0      | 5      | 6      | 17%     |
| 高级功能 | 0      | 0      | 3      | 3      | 0%      |
| 用户体验 | 0      | 0      | 3      | 3      | 0%      |
| 数据导出 | 0      | 0      | 2      | 2      | 0%      |
| **总计** | **10** | **0**  | **18** | **28** | **35%** |

---

## 🎯 关键里程碑

| 里程碑        | 目标日期   | 状态      | 描述                 |
| ------------- | ---------- | --------- | -------------------- |
| 项目启动      | 2024 Q4    | ✅ 完成   | 项目初始化和基础架构 |
| v0.0.1 发布   | 2024 Q4    | ✅ 完成   | 基础功能可用         |
| RFC 系统建立  | 2026-01-24 | ✅ 完成   | 建立模块化 RFC 系统  |
| RFC-0016 完成 | 2026-01-24 | ✅ 完成   | 主题系统架构设计     |
| v0.0.2 发布   | 2026-02    | 🚧 进行中 | 主题系统基础完成     |
| v0.1.0-alpha  | 2026-03    | ⏳ 计划中 | 排序功能预览版       |
| v0.1.0 发布   | 2026-03    | ⏳ 计划中 | 基础数据操作完成     |
| v0.2.0 发布   | 2026-04    | ⏳ 计划中 | 性能优化完成         |
| v0.3.0 发布   | 2026-05    | ⏳ 计划中 | 高级功能完成         |
| v0.4.0 发布   | 2026-06    | ⏳ 计划中 | 用户体验优化         |
| v0.5.0 发布   | 2026-07    | ⏳ 计划中 | 导出和国际化         |
| v1.0.0 发布   | 2026 Q3    | ⏳ 计划中 | 正式版本             |

---

## 📈 性能目标

### v0.1.0 性能目标

- ✅ 基础渲染: 1000 行 < 100ms
- 🎯 排序: 10000 行 < 50ms
- 🎯 过滤: 10000 行 < 50ms

### v0.2.0 性能目标

- 🎯 虚拟滚动: 100000 行流畅滚动（60 FPS）
- 🎯 内存占用: < 100MB（100K 行数据）
- 🎯 初始渲染: < 200ms

### v1.0.0 性能目标

- 🎯 支持 500K 行数据
- 🎯 包体积: < 100KB（gzipped）
- 🎯 首次渲染: < 100ms
- 🎯 交互响应: < 16ms（60 FPS）

---

## 🤝 如何贡献

我们欢迎社区贡献！以下是参与方式：

### 1. 选择一个任务

查看本文件的 RFC 索引选择一个待实施的功能。

### 2. 编写或审查 RFC

- 如果 RFC 不存在，使用模板创建
- 如果 RFC 存在，审查并提供反馈

### 3. 实施功能

按照 RFC 中的实施步骤开发功能。

### 4. 提交 PR

确保：

- ✅ 100% 测试覆盖率
- ✅ 零 Lint 错误
- ✅ 完整的文档
- ✅ Storybook 示例

### 5. 更新路线图

功能完成后，在本文件中更新状态。

---

## 📚 相关资源

- [架构文档](rfc/completed/0001-ac-grid-architecture.md) - 总体架构设计
- [开发规范](./CLAUDE.md) - 编码规范和最佳实践
- [项目 README](./README.md) - 项目介绍和使用指南

---

## 📝 变更日志

### 2026-10-08

- ✅ 行分组与数据聚合 RFC-0010 完成：核心功能与单元测试就绪，补充 demo-react `?rfc=0010` 验收与 Playwright E2E 验证（RFC-0035 / ACG-121）
- ✅ RFC-0010 移动至 `completed/` 并更新状态为已完成

### 2026-08-16

- ✅ 自定义组件 RFC-0019 完成：PR #16 merge
- ✅ 横向滚动同步（header/body 对齐）完成：ACG-118 / PR #17 merge
- ✅ ISSUE_REGISTRY 同步：ACG-13、ACG-118 标 done
- ✅ 新增 multica-orca skill（三源一致性工作流）
- 📌 v0.3.0 剩余：RFC-0010 分组聚合（10-14天）

### 2026-06-28

- ✅ ACG-2: 完成 AG Grid 功能对标审查
- ✅ 新增 `PARITY_MATRIX.md`（Community + Enterprise）
- ✅ 新增 RFC 0017–0032（Community 缺口 + Enterprise + Stretch）
- ✅ 更新 RFC 索引、TASK_TRACKING、路线图 Phase 2/3

### 2026-01-24

- ✅ 创建 ROADMAP.md
- ✅ 建立模块化 RFC 系统（16 个 RFC）
- ✅ 完成 RFC-0002（排序功能）设计
- ✅ 完成 RFC-0016（主题系统架构）设计
- ✅ 更新架构 RFC，添加功能对比矩阵
- ✅ 创建快速开始指南
- ✅ 确定独立包架构设计
  - @ac-grid/theme-base（主题系统基础）
  - @ac-grid/theme-default（默认主题）
  - @ac-grid/core（核心功能）

### 2024 Q4

- ✅ 项目初始化
- ✅ 发布 v0.0.1
- ✅ 实现基础表格功能
- ✅ 实现列/行拖拽重排序

---

## 📞 联系方式

- **作者**: Albert Li
- **Email**: albert_lee@hotmail.com
- **GitHub**: [systembugtj/ac-grid](https://github.com/systembugtj/ac-grid)
- **主页**: [systembugtj.github.io/ac-grid](http://systembugtj.github.io/ac-grid)

---

## 📄 许可证

MIT License

---

**最后更新**: 2026-06-28  
**维护者**: AC Grid Team

> 💡 **提示**: 本路线图会定期更新。建议定期查看以了解最新进展。
| 0036 | [Demo and E2E quality remediation](rfc/0036-demo-quality-remediation.md) | Draft |
| 0037 | [Dev port assignment and Spark registration](rfc/0037-dev-port-assignment.md) | Approved |
| 0038 | [RFC-0005 虚拟滚动验证计划](rfc/0038-virtual-scrolling-verification.md) | Approved |
| 0039 | [RFC-0036 P1 demo defects (Umbrella)](rfc/0039-demo-defects-p1.md) | Approved |
| 0040 | [Selection column order (child of 0039)](rfc/0040-selection-column-order.md) | Approved |
| 0041 | [Pinned column theme and horizontal scroll demo (child of 0039)](rfc/0041-pinned-column-theme.md) | Approved |
| 0042 | [Empty and loading overlay theme (child of 0039)](rfc/0042-overlay-theme.md) | Approved |
| 0043 | [Full coverage to 100% (Umbrella)](rfc/0043-coverage-100-umbrella.md) | Approved |
| 0044 | [Unit coverage for logic modules (child of 0043)](rfc/completed/0044-unit-coverage-logic.md) | Implemented |
| 0045 | [E2E coverage of P0, P1 and P2 features (child of 0043)](rfc/completed/0045-e2e-coverage-collection.md) | Implemented |
| 0046 | [Unit coverage for components (child of 0043)](rfc/0046-component-coverage-closure.md) | Approved |
| 0047 | [Honor sorting.enabled=false in Grid](rfc/completed/0047-sorting-enabled-config.md) | Implemented |
| 0048 | [Enter 进入编辑时输入框聚焦并显示原值](rfc/completed/0048-enter-edit-focus-and-value.md) | Implemented |
| 0049 | [未开键盘导航时 Enter 触发编辑仍生效](rfc/completed/0049-enter-trigger-without-keyboard-nav.md) | Implemented |
| 0050 | [文档覆盖：API 参考、功能指南与 README (Umbrella)](rfc/0050-documentation-coverage.md) | Draft |
| 0051 | [API 参考文档（由类型定义生成） (child of 0050)](rfc/0051-api-reference-docs.md) | Draft |
| 0052 | [已实现功能的使用指南 (child of 0050)](rfc/0052-feature-guides.md) | Draft |
| 0053 | [根 README 与文档索引更新 (child of 0050)](rfc/0053-readme-refresh.md) | Draft |
| 0054 | [PaginationControls 动态更新自定义 i18n](rfc/completed/0054-pagination-i18n-after-connection.md) | Implemented |
| 0055 | [修复 Dependabot 依赖漏洞告警](rfc/completed/0055-dependency-security-alerts.md) | Implemented |
| 0056 | [Select-all handler error and RFC-0007 E2E render race](rfc/completed/0056-select-all-handler-and-e2e-render-race.md) | Implemented |
| 0057 | [apps/site typecheck, lint and test failures](rfc/completed/0057-site-checks-green.md) | Implemented |
| 0058 | [Runtime test of the ECharts adapter on ECharts 6](rfc/completed/0058-echarts-adapter-runtime-test.md) | Implemented |
| 0059 | [CI quality gates for pull requests](rfc/0059-ci-quality-gates.md) | Approved |
| 0060 | [Replay grid renders requested during editing transitions](rfc/completed/0060-editing-render-replay.md) | Implemented |
