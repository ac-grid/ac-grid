# Why: agent-han-fallback-implementation-5556eddd69c5

<!-- reasongraph:v1 generated 2027-01-02 — review before sharing; edit freely, edits are preserved -->

## Intent
让 Multi filter 的 OR 选择在重新打开菜单后保持，并为修复补充回归测试和 changeset。

## Decisions

### 按列 ID 在 Grid 实例中保存 OR 选择
Status: discussed
Touches: `Multi filter 相关代码路径（日志未列出具体文件）`

菜单每次打开都会重建 Column 对象，因此以对象为键的 WeakMap 无法可靠保留选择。改用列 ID，并将状态存于 Grid 实例，使 OR 选择跨菜单重开保持。

Considered/rejected: 未采用 WeakMap，因为 Column 对象身份会变化。

### 将时间戳日期过滤留给 DEV-391
Status: discussed
Touches: `filter-functions.ts`

该问题由 DEV-391 处理，因此此分支没有修改 `filter-functions.ts`，并基于对应提交进行 rebase。

### 将基线也会出现的 RFC-0009 E2E 偶发失败单独跟进
Status: discussed
Touches: `RFC-0009 E2E 测试路径（日志未列出具体文件）`

该用例在 main 基线上重复 40 次出现 4 次失败，说明问题并非本次改动引入。建议另开 issue 跟进。

Reviewer attention: 确认该 flaky 用例作为独立问题跟踪。
