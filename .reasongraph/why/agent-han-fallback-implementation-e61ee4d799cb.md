# Why: agent-han-fallback-implementation-e61ee4d799cb

<!-- reasongraph:v1 generated 2027-01-02 — review before sharing; edit freely, edits are preserved -->

## Intent
让 Multi filter 的 OR 选择在菜单关闭并重新打开后仍能保留。

## Decisions

### 不提交构建生成的目录索引
Status: discussed
Touches: `apps/site/.wsx-press/docs-toc.json`

该文件是构建生成的改动，与 Multi filter 修复无关，因此保持未提交，避免把无关产物带入变更。
