# Why: systembugtj-dev-22-rfc-0020-tree-data

<!-- reasongraph:v1 generated 2026-11-29 — review before sharing; edit freely, edits are preserved -->

## Intent
Improve ac-grid documentation coverage with generated API reference pages, feature guides, and corrected README links.

## Decisions

### Use RFC-0050 as an index for documentation sub-RFCs
Status: discussed
Touches: `.spec/rfc/0050-documentation-coverage.md`

RFC-0050 tracks the documentation work and closes only after its three sub-RFCs are complete.

### Generate API reference pages from types and TSDoc
Status: discussed
Touches: `.spec/rfc/0051-api-reference-docs.md`, `index.ts`, `/docs/api/`

The API reference should derive from types and TSDoc so documentation follows the exported API and source comments. Acceptance criteria cover all 61 exports, fail the build when pages are missing, verify that TSDoc changes appear in the pages, and check the result in a browser.

Risk: The build check could miss gaps unless its mutation check proves that missing pages cause failure.

### Deliver feature guides in two batches with examples tied to existing behavior
Status: discussed
Touches: `.spec/rfc/0052-feature-guides.md`

The first batch covers editing, keyboard navigation, pagination, and virtual scrolling. Examples must match existing demos or end-to-end tests, and each guide requires browser review.

### Align README links, package lists, and feature status with repository sources
Status: discussed
Touches: `.spec/rfc/0053-readme-refresh.md`, `README.md`, `docs/README.md`, `pnpm-workspace.yaml`, `.spec/ROADMAP.md`

README links should pass link checks, package listings should match the workspace configuration, and feature status should match the specification roadmap. The RFC records that both READMEs link to a nonexistent root ROADMAP.md, the root README lists packages/ac-grid-react, and docs/README.md lacks an accessibility link.

### Disable grid sorting when sorting is explicitly disabled
Status: directed
Touches: `packages/core/src/components/Grid.wsx`

The grid sets `enableSorting: false` when `sortingConfig.enabled` is `false`, so table-level sorting cannot remain active against the explicit configuration.

### Add an end-to-end check for disabled sorting
Status: discussed
Touches: `demos/react/e2e/rfc-validation.spec.ts`

The test configures sorting as disabled, clicks a header twice, and checks that row order stays unchanged and no sort indicator appears. It failed before the fix and passed afterward.

### Document the effect of disabling sorting
Status: discussed
Touches: `skills/ac-grid/references/features.md`

The feature documentation clarifies that `enabled: false` disables sorting for every column.

### Use a worktree for the RFC-0047 fix
Status: directed
Touches: `/Volumes/ORICO/ws/prj/ac-grid/wt-rfc-0047`, `fix/rfc-0047-sorting-enabled`

The change was isolated in a worktree on a dedicated branch targeting `main`, keeping the fix separate from the primary checkout.

### Add completed RFCs to the validation demo and skill coverage registries
Status: discussed
Touches: `demos/react/src/rfcValidationDemos.ts`, `skills/ac-grid/references/features.md`

Completed RFC coverage checks require a validation demo and a matching RFC row in the feature registry. RFC-0047 was archived without these entries, so CI failed two coverage guards; the additions remain unfinished.

### Run validation in the worktree after RFC archival
Status: discussed
Touches: `/Volumes/ORICO/ws/prj/ac-grid/wt-rfc-0047`, `demos/react/e2e/coverage.spec.ts`

Archiving RFC-0047 changes the input checked by the completed-RFC guards. Validation must run from the worktree after archival to cover the final state.

### Keep generated build and hook-updated files out of the fix commit
Status: discussed
Touches: `packages/theme-base/tsconfig.tsbuildinfo`, `.reasongraph/why/main.md`

The build-info file is generated during package builds, and the ReasonGraph file is changed automatically by a hook. Both were identified as unrelated files that should not enter the fix commit.

### Initialize IssueGraph in stealth mode and build ReviewGraph without installing its integration
Status: discussed
Touches: `.issuegraph/`, `/Volumes/ORICO/ws/prj/ac-grid`

IssueGraph was initialized with `--stealth`, placing its data in git's local exclude configuration. ReviewGraph was built with data outside the repository; its `init` command aliases `install` and would alter agent MCP configuration.

### Set editor value and type before connecting the element
Status: discussed
Touches: `packages/core/src/components/Grid.wsx`

The editor reads `value` and `type` properties, but Grid supplied them only as attributes, leaving the initial input empty. Setting both properties through the existing ref before the element connects makes the initial render use the correct value and input type.

Risk: Number and date editor types lack dedicated unit and end-to-end coverage.

### Omit the WSX key from cells while editing
Status: discussed
Touches: `packages/core/src/components/Grid.wsx`

WSX restores focus to the previously focused keyed element after rerender. Keeping `data-wsx-key` on the editing cell lets that restoration steal focus from the input, so editing cells omit the key. Browser focus logs showed the input received focus only once.

Reviewer attention: Confirm keyed-cell behavior remains correct outside editing.

### Keep editor value assignment out of the render phase
Status: discussed
Touches: `packages/core/src/components/CellEditor.wsx`, `packages/core/test/editing.test.ts`

Assigning `input.value` after rendering caused intermittent duplicate text during save stress runs. The attempted approach failed 7 of 90 runs; the measured baseline failed 0 of 90. The render-time change was reverted, preserving the existing one-frame focus assertion.

### Test the editing bug before changing the implementation
Status: discussed
Touches: `packages/core/test/editing.test.ts`, `packages/core/test/keyboard-navigation-integration.test.ts`

The bug case was expected to fail before the fix, while two guard cases were expected to pass. This distinguishes a test that detects the reported behavior from one that merely passes against the implementation.

### Align RFC-0048 design with the implemented root cause
Status: discussed
Touches: `.spec/rfc/0048-enter-edit-focus-and-value.md`

The original design pointed to `CellEditor.wsx`, but the confirmed value and focus causes and their fixes were in `Grid.wsx`. Updating the design keeps the RFC consistent with the implementation.

### Use a separate port for Playwright runs
Status: discussed
Touches: `packages/core/test/keyboard-navigation-integration.test.ts`

Playwright configuration supports `PLAYWRIGHT_TEST_PORT`, which allows a run to avoid the occupied test port without stopping another process.

### Investigate intermittent save failures with matched stress runs
Status: discussed
Touches: `packages/core/src/components/CellEditor.wsx`, `packages/core/src/components/Grid.wsx`, `packages/core/test/editing.test.ts`

An initial stress run reproduced duplicate old and new cell text. Comparing the reverted implementation and attempted fix under the same concurrency and run count isolated the regression; a 30-run baseline was insufficient to compare against a 60-run result.

### Add RFC-0049 for Enter-triggered editing without keyboard navigation
Status: discussed
Touches: `.spec/rfc/0049-enter-trigger-without-keyboard-nav.md`

A separate RFC records the Enter-triggered editing behavior. Its implementation and completion state were not established in the available record.
