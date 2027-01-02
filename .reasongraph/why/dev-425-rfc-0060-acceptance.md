# Why: dev-425-rfc-0060-acceptance

<!-- reasongraph:v1 generated 2027-01-02 — review before sharing; edit freely, edits are preserved -->

## Intent
Keep the multi-filter OR choice when its menu is reopened by storing the choice on the Grid instance by column ID.

## Decisions

### Store multi-filter OR state by column ID on the Grid instance
Status: discussed
Touches: `filter-functions.ts`

Column objects are recreated each time the menu opens, so an object-keyed WeakMap cannot reliably retain the choice. Storing state by column ID on the Grid instance preserves the OR selection across menu reopen.

Considered/rejected: A WeakMap keyed by Column object was rejected because menu reopen creates new Column objects.

### Leave timestamp date filtering to the separate issue
Status: discussed
Touches: `filter-functions.ts`

The timestamp date regression was assigned to a separate issue. This change therefore left `filter-functions.ts` untouched for that fix.

### Treat the RFC-0009 E2E failure as an existing flaky test
Status: discussed
Touches: `apps/site/.wsx-press/docs-toc.json`

The RFC-0009 E2E test also failed intermittently on the main baseline: 4 failures in 40 runs. The failure was treated as pre-existing and kept outside this change.

### Keep the generated docs table-of-contents change out of the commit
Status: discussed
Touches: `apps/site/.wsx-press/docs-toc.json`

The file contains a build-generated local change. It was left uncommitted so generated output would not enter the code change.
