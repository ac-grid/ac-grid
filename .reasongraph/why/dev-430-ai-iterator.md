# Why: dev-430-ai-iterator

<!-- reasongraph:v1 generated 2027-01-02 — review before sharing; edit freely, edits are preserved -->

## Intent
修复 Multi filter 的 OR 选择在重开菜单后丢失的问题。

## Decisions

### 按列 ID 在 Grid 实例中保存筛选状态
Status: discussed
Touches: `filter-functions.ts`

列对象每次打开菜单都会重建，因此用对象作为键的 WeakMap 无法稳定保留选择。按列 ID 保存状态可跨菜单重开复用。

### 将时间戳日期过滤交由 DEV-391 处理
Status: discussed
Touches: `filter-functions.ts`

该问题由 DEV-391 负责，因此本分支未修改相关过滤逻辑，避免两个 issue 重复处理同一问题。

### 不提交构建生成的目录索引改动
Status: discussed
Touches: `apps/site/.wsx-press/docs-toc.json`

该文件的改动由构建生成，与本次筛选修复无关，因此保留为未提交改动。
