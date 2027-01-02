# Why: dev-427-sparse

<!-- reasongraph:v1 generated 2027-01-02 — review before sharing; edit freely, edits are preserved -->

## Intent
Keep multi-filter OR selections when a menu is reopened.

## Decisions

### Store multi-filter state by column ID on the Grid instance
Status: discussed
Touches: `filter-functions.ts`

Menu reopening creates new Column objects, so object-keyed WeakMap state would not survive. The implementation stores state on the Grid instance by column ID.

Considered/rejected: WeakMap keyed by Column object; recreated objects make the key unstable.

### Leave timestamp date filtering to its separate workstream
Status: discussed
Touches: `filter-functions.ts`

The timestamp date issue was assigned to a separate workstream. This branch leaves that file untouched and limits its scope to the other fixes.

### Keep generated table-of-contents output out of the change
Status: discussed
Touches: `apps/site/.wsx-press/docs-toc.json`

The file contains a build-generated local change unrelated to the fix. It was left uncommitted to avoid mixing generated output into the code change.
