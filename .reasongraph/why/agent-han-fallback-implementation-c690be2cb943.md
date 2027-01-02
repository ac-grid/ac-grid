# Why: agent-han-fallback-implementation-c690be2cb943

<!-- reasongraph:v1 generated 2027-01-02 — review before sharing; edit freely, edits are preserved -->

## Intent
Preserve the Multi filter OR choice when its menu is reopened.

## Decisions

### Store Multi filter state by column ID on the Grid
Status: discussed
Touches: `filter-functions.ts`

Column objects are recreated each time the menu opens, so object-keyed WeakMap state would not persist. The implementation stores the choice on the Grid instance using the column ID.

Considered/rejected: WeakMap keyed by Column object was rejected because those objects are recreated.

### Keep the timestamp filter fix outside this change
Status: discussed
Touches: `filter-functions.ts`

The timestamp date-filter issue was assigned to a separate issue. This change therefore leaves that file untouched.

### Leave the generated docs table of contents out of the commit
Status: discussed
Touches: `apps/site/.wsx-press/docs-toc.json`

The file contains a build-generated local change unrelated to the fix. It was left uncommitted.
