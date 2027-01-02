# Why: agent-han-fallback-implementation-4562fa27e8bd

<!-- reasongraph:v1 generated 2027-01-02 — review before sharing; edit freely, edits are preserved -->

## Intent
Preserve the Multi filter OR choice when its menu is reopened, with regression coverage.

## Decisions

### Store Multi filter state on the Grid by column ID
Status: discussed
Touches: `filter-functions.ts`

The agent determined that Column objects are recreated each time the menu opens, so object-keyed WeakMap state would not survive reopening. The state was stored on the Grid instance and keyed by column ID.

### Keep generated docs table-of-contents changes out of the commit
Status: discussed
Touches: `apps/site/.wsx-press/docs-toc.json`

The agent treated the file change as generated build output and left it uncommitted to avoid including unrelated artifacts.
