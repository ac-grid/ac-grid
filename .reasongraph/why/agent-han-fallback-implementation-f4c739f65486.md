# Why: agent-han-fallback-implementation-f4c739f65486

<!-- reasongraph:v1 generated 2027-01-02 — review before sharing; edit freely, edits are preserved -->

## Intent
Preserve a multi filter’s OR choice when its menu is reopened.

## Decisions

### Keep timestamp filtering out of this change
Status: discussed
Touches: `filter-functions.ts`

The timestamp date-filter issue was assigned to separate work. This change leaves `filter-functions.ts` untouched to keep the fixes scoped.

### Keep generated documentation output out of the commit
Status: discussed
Touches: `apps/site/.wsx-press/docs-toc.json`

The file contains a build-generated change unrelated to the filter fix. It was left uncommitted to avoid including generated output.
