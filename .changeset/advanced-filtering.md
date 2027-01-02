---
"@ac-grid/core": minor
---

Add advanced filtering (RFC-0028): set filter, AND / OR multi filter, and number / date ranges.

**Breaking for TypeScript consumers:** `columnFilters` values are now `ColumnFilterValue` (`FilterCondition | string | SetFilterModel | MultiFilterModel`). Code that reads `.value` must narrow first, for example:

```ts
const filter = state.columnFilters.name;
if (typeof filter === "object" && !("type" in filter)) filter.value;
```
