# Why: chore-rfc-registry-sync-20261129

<!-- reasongraph:v1 generated 2026-11-29 — review before sharing; edit freely, edits are preserved -->

## Intent
Structure documentation coverage via specification RFCs, track them in Multica issues, and unblock PR merges by modifying repository rulesets.

## Decisions

### Structure documentation coverage as an umbrella RFC with three focused sub-RFCs
Status: discussed
Touches: `.spec/RFC-0043*`, `.spec/RFC-0044*`, `.spec/RFC-0045*`, `.spec/RFC-0046*`

Coverage work was divided into an umbrella RFC for the combined target and CI gate, plus focused RFCs for unit coverage, Playwright coverage collection, and component gaps. The drafts remained uncommitted and unpushed.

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
Touches: `.spec/rfc/0045-*.md`

The E2E coverage RFC proposes Playwright V8 coverage mapped to `packages/core/src`, collected through `test:e2e:coverage` into output separate from Vitest. Its acceptance criteria require the E2E report to contain no Vitest data.

### Add RFC-0014 to demo validation and feature coverage
Status: directed
Touches: `demos/react/src/rfcValidationDemos.ts`, `demos/react/e2e/rfc-validation.spec.ts`, `skills/ac-grid/references/features.md`

The completed RFC was added to the validation order, given a demo configuration and an end-to-end test, and listed in the feature reference. This satisfies the repository's coverage guard for completed RFCs.

### Run verification against the archived RFC state in its worktree
Status: discussed
Touches: `.spec/rfc/0047-sorting-enabled-config.md`, `demos/react/e2e/coverage.spec.ts`, `demos/react/src/rfcValidationDemos.ts`, `skills/ac-grid/references/features.md`

Archiving RFC-0047 changed which RFCs the coverage guards inspect. Verification must run in the worktree after archival so local results cover the same state as CI.

### Keep generated build and ReasonGraph files out of the change
Status: discussed
Touches: `packages/theme-base/tsconfig.tsbuildinfo`, `.reasongraph/why/main.md`

The build info file changed during package builds, and the ReasonGraph file changed through a hook. Both were identified as unrelated generated or automatically updated files to exclude from the commit.

### Use a worktree for the RFC-0047 repair
Status: discussed
Touches: `.reasongraph/.gitignore`

The `.reasongraph/.gitignore` change was kept outside the main checkout’s existing RFC work. Its ignore rules preserve `.gitignore` and `why/` while excluding other contents, including `state/`.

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

### Use CodeGraph to verify caller relationships
Status: discussed
Touches: `packages/core/src/**`

CodeGraph's caller and node queries were used alongside source inspection to verify whether reported branches were reachable. The checks supported the conclusion that 17 branches were unreachable.

### Verify worker coverage results independently
Status: discussed
Touches: `packages/core/src/**/*.test.*`

Coverage and tests were rerun independently before accepting worker results. This provided direct evidence for the reported coverage and passing test count.

### Commit coverage work by unit
Status: directed
Touches: `packages/core/src/**/*.test.*`, `demos/**`

Coverage changes were split into separate commits by work unit. Commit messages identified files blocked from full coverage by unreachable branches instead of claiming complete coverage.

### Keep dead-code removal separate and pending
Status: discussed
Touches: `.spec/rfc/0046-*.md`

The `.wsx` coverage RFC proposes deleting dead code while filling unit and E2E coverage gaps with their respective test suites. The summary records dead-code removal as separate and pending.

### Leave graph initialization artifacts uncommitted
Status: discussed
Touches: `.gitignore`, `AGENTS.md`, `.codegraph/`, `.reasongraph/config.json`

Graph initialization changed or created repository files, and those artifacts were kept out of the coverage commits while their repository treatment remained unresolved.

### Accept that current WSX coverage includes generated decorator helpers
Status: discussed
Touches: `packages/core/src/**/*.wsx`, `vitest.config.*`, `vite.config.*`

The WSX plugin emits no source map, and transformed output adds roughly 120 lines of inline Babel decorator helpers. V8 coverage counts those generated lines, preventing component coverage from reaching 100% under the current setup.

### Define 100% coverage as the union of unit and end-to-end coverage
Status: directed
Touches: `.spec/rfc/0043-*.md`

The coverage requirement uses two independent reports and requires each suite to reach 100%. Combining the reports could hide code that end-to-end tests never execute.

### Allow justified and registered coverage exclusions
Status: discussed
Touches: `.spec/rfc/0043-*.md`, `.spec/rfc/0044-*.md`, `.spec/rfc/0045-*.md`, `.spec/rfc/0046-*.md`

Coverage exclusions are limited to `v8 ignore` annotations with written reasons, a registry entry, and a cap.

### Keep coverage thresholds ratcheted upward
Status: discussed
Touches: `packages/core/vite.config.ts`, `.spec/rfc/0043-*.md`, `.spec/rfc/0044-*.md`, `.spec/rfc/0045-*.md`

Coverage thresholds remain enforced and may only increase. The session reported thresholds of 58/55/35/56 and measured values of 56.85/36.01/56.06/59.14 for statements, branches, functions, and lines; the mapping needs checking because the statement result appears below its reported floor.

### Split the data export work into focused commits
Status: discussed
Touches: `packages/core/src/utils/export.ts`, `packages/core/src/types/export.ts`, `packages/core/src/Grid.wsx`, `packages/core/src/utils/export.test.ts`, `.spec/ROADMAP.md`, `.spec/TASK_TRACKING.md`, `.gitignore`, `.reasongraph/.gitignore`, `.birdify/*`

The local data export branch groups export implementation, repository and ReasonGraph housekeeping, and Birdify artifacts into separate commits. The branch was not pushed, and the export tests were not run.

### Ignore ReasonGraph state while retaining why documentation
Status: discussed
Touches: `.reasongraph/.gitignore`

The nested ignore rules exclude ReasonGraph state while preserving the tracked why documentation. This keeps generated state out of repository changes without hiding the rationale files.

### Do not push the data export branch without authorization
Status: discussed
Touches: `.git`, `packages/core/src/utils/export.ts`

The export branch and its three commits remain local and unpushed. The export tests also remain unrun, so the next step is to verify them before treating the change as validated.

### Require 100% unit coverage and P0/P1/P2 feature coverage in E2E
Status: discussed
Touches: `.spec/0043-*.md`, `.spec/0044-*.md`, `.spec/0045-*.md`, `.spec/0046-*.md`, `ROADMAP.md`

The RFCs define unit coverage as 100% code coverage and E2E coverage as a check for every P0, P1, and P2 feature listed in the roadmap. These are separate measures; E2E does not collect V8 line coverage or offset unit coverage.

Considered/rejected: A combined unit and E2E coverage number was rejected because E2E gaps could be hidden by unit coverage.

### Disallow coverage exclusions and remove dead code separately
Status: discussed
Touches: `.spec/0044-*.md`, `.spec/0046-*.md`

The RFCs prohibit using coverage exclusions to reach 100%. Unreachable branches and dead code are removed in a separate commit, while test-environment gaps are handled with test stubs rather than product-code changes.

Considered/rejected: A justified exclusion list with a cap was removed because it would allow incomplete coverage to count as 100%.

### Expose CSV export through the Grid API
Status: discussed
Touches: `packages/core/src/utils/export.ts`, `packages/core/src/types/export.ts`, `packages/core/src/components/Grid.wsx`, `packages/core/src/index.ts`

CSV generation and browser download handling live in a utility, while Grid exposes export methods and shared option types. Export supports all, selected, and visible rows, column selection, and custom formatting.

### Validate the legacy data export RFC by updating its format
Status: discussed
Touches: `.spec/rfc/0014-data-export.md`

The RFC was converted to the validator's expected English status and summary headings, and checklist markers were changed to regular bullets. This allowed validation to pass before implementation proceeded.

### Advance and archive RFC 0014 after implementation
Status: discussed
Touches: `.spec/rfc/0014-data-export.md`, `.spec/rfc/completed/0014-data-export.md`, `.spec/TASK_TRACKING.md`

The RFC was advanced through Approved and Implemented, archived, and reflected in task tracking after CSV export work. A sync check was used to confirm RFC state consistency.

### Use a dedicated unit test file for CSV export behavior
Status: discussed
Touches: `packages/core/test/export.test.ts`, `packages/core/src/utils/export.ts`

Export utility behavior was covered with focused unit tests, including CSV handling and export options. The dedicated test file reported 10 passing tests.

### Rebuild theme-base to resolve stale theme integration behavior
Status: discussed
Touches: `packages/theme-base/src/manager/ThemeManager.ts`, `packages/core/test/theme-integration.test.ts`

Theme integration failures were resolved by rebuilding the theme-base package, indicating its built output was stale relative to source. Moving theme application in create-grid was unnecessary and was reverted; the core suite then reported 244 passing tests.

### Preserve the existing i18n exports when adding export API exports
Status: discussed
Touches: `packages/core/src/index.ts`, `packages/core/src/i18n/index.ts`

The package entry point must retain its i18n value exports alongside new exports. Restoring the i18n export block made zhCN available in the built package and resolved the demo import error.

### Rebuild the core package to refresh demo-consumed exports
Status: discussed
Touches: `packages/core/src/index.ts`, `packages/core/dist/index.js`

The demo imports package exports from the built core entry point, so source changes alone did not update the module served to the demo. Rebuilding core refreshed the output after restoring the missing i18n exports.

### Treat function-related RFCs as requiring dedicated demo coverage
Status: discussed
Touches: `.spec/rfc/0034-rfc-demo-acceptance-matrix.md`, `demos/react/e2e/rfc-validation.spec.ts`, `demos/react/src/rfcValidationDemos.ts`

Function-related RFC completion was tied to a dedicated demo page and end-to-end coverage. RFC 0014 was identified as still needing both after its core implementation.

### Keep custom cell editors as column-provided functions
Status: discussed
Touches: `packages/core/src/types/editing.ts`, `packages/core/src/utils/editing-utils.ts`

Custom editor support is detected through a function-valued column editor. The built-in editor type union remains limited to text, number, and date.

### Disable React StrictMode in the demo
Status: directed
Touches: `demos/react/src/main.tsx`

The demo disables StrictMode to avoid development-only remount behavior that was suspected of closing the editor. The change affects the demo app, not production builds of the core package.

### Remove blur-triggered saving from CellEditor
Status: directed
Touches: `packages/core/src/components/CellEditor.wsx`

The editor no longer saves on blur because losing focus could close the editor unexpectedly. Saving remains tied to Enter, while Escape cancels.

### Remove the redundant table update from startEdit
Status: discussed
Touches: `packages/core/src/components/Grid.wsx`

The extra updateTable call was removed because editingState is reactive and should trigger rendering itself. The additional update was considered capable of interfering with editor display.

### Update grid data when saving an edit
Status: discussed
Touches: `packages/core/src/components/Grid.wsx`

saveEdit now writes the coerced value into the grid's internal data so edits remain visible when no onEditSave callback is provided. The optional callback remains available for consumer persistence.

### Always synchronize CellEditor input value from its value property
Status: discussed
Touches: `packages/core/src/components/CellEditor.wsx`

The value setter no longer skips synchronization when the incoming value equals the stored value. Connection handling also initializes the input from the component's current value to preserve the original cell value.

### Create a pull request for the inline editing changes
Status: directed
Touches: `packages/core/src/components/CellEditor.wsx`, `packages/core/src/components/Grid.wsx`, `demos/react/src/main.tsx`, `demos/react/src/rfcValidationDemos.ts`, `demos/react/e2e/rfc-validation.spec.ts`, `skills/ac-grid/references/features.md`

The changes were committed on a dedicated branch and submitted as a pull request so they could be merged without losing work.

### Use a worktree to return to main without switching the current branch
Status: directed
Touches: `../ac-grid-main`

A separate worktree was chosen for main so the current checkout would not need to switch branches. The transcript shows the worktree-add command, but does not show its result.
