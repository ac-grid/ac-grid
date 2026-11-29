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

### Honor sortingConfig.enabled when configuring grid sorting
Status: discussed
Touches: `packages/core/src/components/Grid.wsx`

The grid passes `enableSorting: false` when `sortingConfig.enabled` is false, so the table cannot sort despite the default behavior. This preserves existing sorting behavior when the option is enabled.

### Add an end-to-end check for disabled sorting
Status: discussed
Touches: `demos/react/e2e/rfc-validation.spec.ts`

The check disables sorting, clicks a column header twice, and verifies that row order and sorting indicators do not change. It caught the regression before the implementation fix.

### Add archived RFCs to validation demos and feature coverage
Status: discussed
Touches: `demos/react/src/rfcValidationDemos.ts`, `skills/ac-grid/references/features.md`

Coverage guards require every completed RFC to have a validation demo and a corresponding feature entry. RFC-0047 was archived without either addition, so the CI checks failed even though the sorting-specific end-to-end check passed.

### Run verification against the archived RFC state in its worktree
Status: discussed
Touches: `.spec/rfc/0047-sorting-enabled-config.md`, `demos/react/e2e/coverage.spec.ts`, `demos/react/src/rfcValidationDemos.ts`, `skills/ac-grid/references/features.md`

Archiving RFC-0047 changed which RFCs the coverage guards inspect. Verification must run in the worktree after archival so local results cover the same state as CI.

### Keep generated build and ReasonGraph files out of the change
Status: discussed
Touches: `packages/theme-base/tsconfig.tsbuildinfo`, `.reasongraph/why/main.md`

The build info file changed during package builds, and the ReasonGraph file changed through a hook. Both were identified as unrelated generated or automatically updated files to exclude from the commit.

### Use a worktree for the RFC-0047 repair
Status: directed
Touches: `/Volumes/ORICO/ws/prj/ac-grid/wt-rfc-0047`, `fix/rfc-0047-sorting-enabled`

The repair and its checks are scoped to the dedicated worktree and branch, keeping them isolated from the primary checkout.

### Initialize IssueGraph in stealth mode
Status: discussed
Touches: `.issuegraph/`

IssueGraph initialization uses stealth mode and adds its data directory to `.git/info/exclude`, keeping the local index out of repository commits.

### Build ReviewGraph without running its init alias
Status: discussed
Touches: `.reviewgraph/`

ReviewGraph data is built outside the repository. Its `init` command aliases `install` and would modify agent MCP configuration, so the recorded approach uses `build` instead.

### Set editor value and type before connecting the input
Status: discussed
Touches: `packages/core/src/components/Grid.wsx`, `packages/core/test/editing.test.ts`

Grid passes `value` and `type` as attributes, but the editor reads them as properties during its initial render. Set both properties through the existing ref before the element connects so the input initializes with the correct value and type.

### Remove data-wsx-key from cells while editing
Status: discussed
Touches: `packages/core/src/components/Grid.wsx`, `packages/core/test/editing.test.ts`

WSX restores focus to the previously focused keyed element after rerender. An editing cell retaining `data-wsx-key` can reclaim focus from its input, so omit the key while editing.

### Reject post-render input value assignment in CellEditor
Status: discussed
Touches: `packages/core/src/components/CellEditor.wsx`, `packages/core/test/editing.test.ts`

Assigning `input.value` after rendering caused saved text to appear alongside the old text under load. With six-way concurrency, that approach failed 7/90 runs while the baseline failed 0/90, so the change was reverted.

### Test the bug case before changing Grid behavior
Status: discussed
Touches: `packages/core/test/editing.test.ts`, `packages/core/test/keyboard-navigation-integration.test.ts`

The bug test failed before the fix while two guard tests passed, confirming the tests distinguished the defect from existing behavior. The full core suite and two full end-to-end runs later passed.

### Align RFC-0048 design with the Grid implementation
Status: discussed
Touches: `.spec/rfc/0048-enter-edit-focus-and-value.md`

The documented design expected a `CellEditor.wsx` change, but the verified root causes and fix were in `Grid.wsx`. Update the design to match the implementation.

### Create and approve an RFC before changing Grid editing behavior
Status: discussed
Touches: `.spec/rfc/0048-enter-edit-focus-and-value.md`, `.spec/rfc/0049-enter-trigger-without-keyboard-nav.md`

Changing `Grid.wsx` alters product behavior, so the work was gated on RFC delivery and approval before implementation.
