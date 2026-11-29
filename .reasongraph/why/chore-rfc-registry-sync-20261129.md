# Why: chore-rfc-registry-sync-20261129

<!-- reasongraph:v1 generated 2026-11-29 — review before sharing; edit freely, edits are preserved -->

## Intent
Structure documentation coverage via specification RFCs, track them in Multica issues, and unblock PR merges by modifying repository rulesets.

## Decisions

### Structure documentation coverage as an umbrella RFC with three focused sub-RFCs
Status: discussed
Touches: `.spec/rfc/0050-documentation-coverage.md`, `.spec/rfc/0051-api-reference-docs.md`, `.spec/rfc/0052-feature-guides.md`, `.spec/rfc/0053-readme-refresh.md`

RFC 0050 serves solely as an index umbrella to be closed once sub-RFCs 0051 (API references), 0052 (feature guides), and 0053 (README/docs index refresh) complete. This separates documentation domains so API generation, guide authoring, and index fixes can be evaluated independently.

Reviewer attention: Confirm all 4 draft RFCs pass schema and sync validation checks.

### Enforce strict build failure on missing API exports in RFC 0051
Status: discussed
Touches: `.spec/rfc/0051-api-reference-docs.md`

The API documentation generator must cover all 61 exports from index.ts, failing the build on any missing pages via mutation testing. This guarantees complete API documentation coverage directly generated from type definitions and TSDoc.

Reviewer attention: Verify the export count matches the index.ts export list.

### Scope initial feature guides to core grid interactions in RFC 0052
Status: discussed
Touches: `.spec/rfc/0052-feature-guides.md`

Batch one of the feature guides focuses exclusively on editing, keyboard navigation, pagination, and virtual scrolling. All documented code samples are required to map directly to existing demos or end-to-end tests to prevent drift.

Reviewer attention: Ensure guide examples map directly to existing e2e test fixtures or demos.

### Align README and docs indices with actual repository workspace packages and roadmap
Status: discussed
Touches: `.spec/rfc/0053-readme-refresh.md`

The root README and docs/README.md contained broken links to a non-existent root ROADMAP.md and referenced outdated packages. RFC 0053 reconciles package listings against pnpm-workspace.yaml, verifies links via mutation checks, and syncs feature statuses with .spec/ROADMAP.md.

### Remove update restriction from GitHub ruleset to allow PR merges on main
Status: directed
Touches: `.github/*`

The repository's active ruleset on main blocked pull request merges with 'Cannot update this protected ref' due to the 'update' rule. The rule was deleted while retaining deletion, non_fast_forward, required_status_checks, and creation protections, restoring PR #62 to a clean mergeable state.

Considered/rejected: Merging PR #62 directly using admin override flags was weighed, but removing the rule was selected to allow normal PR merges through the standard web interface.
Risk: Removing the update restriction allows any collaborator with write access to merge pull requests into main without admin-bypass enforcement.
Reviewer attention: Confirm whether the update restriction rule should eventually be restored using the external backup JSON.
