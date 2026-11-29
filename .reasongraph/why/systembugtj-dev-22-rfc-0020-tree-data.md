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
Touches: `Grid.wsx`, `types/*`, `apps/site/*`

Generate developer API pages from type declarations and TSDoc in the site. Configuration details currently exist in source comments, but the repository has no dedicated developer API reference. This was identified as a separate documentation gap, not part of RFC-0047.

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
Touches: `Grid.wsx`

The grid must pass `enableSorting: false` when `sortingConfig.enabled === false`. This prevents header clicks from changing row order when sorting is disabled.

### Add an end-to-end check for disabled sorting
Status: directed
Touches: `rfc-validation.spec.ts`

The end-to-end check clicks a header twice with sorting disabled and confirms that row order and sorting indicators remain unchanged. It failed before the implementation fix and passed afterward.

### Document the effect of disabling sorting
Status: directed
Touches: `features.md`

Document that setting `enabled: false` disables sorting for all columns.

### Use a worktree for the RFC-0047 fix
Status: discussed
Touches: `Grid.wsx`, `rfc-validation.spec.ts`, `features.md`

Isolate the RFC-0047 changes in a worktree for implementation and pull request delivery.

### Add completed RFCs to the validation demo and skill coverage registries
Status: discussed
Touches: `demos/react/src/rfcValidationDemos.ts`, `features.md`, `coverage.spec.ts`

Completed RFCs are checked for both a validation demo and a corresponding `features.md` entry. RFC-0047 was archived after local end-to-end validation, so those checks did not include it; CI then failed on the missing coverage entries. Add RFC-0047 to both registries and validate against the archived state.

### Run validation in the worktree after RFC archival
Status: discussed
Touches: `coverage.spec.ts`, `.spec/rfc/completed/`

Archiving an RFC changes the inputs inspected by coverage guards. Run validation after archival in the worktree so results reflect the final RFC state.

### Keep generated build and hook-updated files out of the fix commit
Status: discussed
Touches: `packages/theme-base/tsconfig.tsbuildinfo`, `.reasongraph/why/main.md`

The build-info file is generated during package builds, and the ReasonGraph file is changed automatically by a hook. Both were identified as unrelated files that should not enter the fix commit.

### Initialize IssueGraph in stealth mode and build ReviewGraph without installing its integration
Status: discussed
Touches: `.issuegraph/*`, `.git/info/exclude`

Initialize IssueGraph in stealth mode so its local data is excluded from version control. Build ReviewGraph without running its `init` alias, which would install or modify agent MCP configuration.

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

### Use CodeGraph to verify call relationships
Status: discussed
Touches: `packages/core/src/**`

通过 CodeGraph 的 callers 和 node 查询调用关系，并结合源码核实不可达分支。核查确认了 17 处死代码分支。

### Verify worker coverage results independently
Status: discussed
Touches: `packages/core/src/**/*.test.*`

独立重跑覆盖率和测试，核对 worker 报告。全量单元测试通过 51 个文件、509 个测试。

### Commit coverage tests by work unit
Status: directed
Touches: `packages/core/src/**/*.test.*`

按工作单元分别提交测试，并在提交信息中说明无法覆盖的不可达分支，避免将结果描述为 100% 覆盖。已完成五个提交。

### Keep graph initialization changes uncommitted pending a decision
Status: discussed
Touches: `.issuegraph/`, `.git/info/exclude`

IssueGraph initialization created repository-local data and added it to `.git/info/exclude`. ReviewGraph data was kept outside the repository. The graph setup was not included in the feature changes.

### Defer removal of the 17 unreachable branches
Status: discussed
Touches: `packages/core/src/**`

源码和 CodeGraph 核查均支持这些分支不可达。删除工作尚未执行，计划作为独立提交处理。

### Defer the .wsx coverage target until instrumentation is resolved
Status: discussed
Touches: `packages/core/src/**/*.wsx`, `packages/core/**/coverage*`

`.wsx` 转换结果缺少 source map，并包含约 120 行 Babel 装饰器 helper；v8 将这些转换后代码计入覆盖率，组件覆盖率因此无法达到 100%。可选处理包括排除 helper、修复插件 source map，或接受较低覆盖率，尚未选定。

### Keep RFC files under .spec/rfc limited to numbered documents
Status: discussed
Touches: `.spec/rfc/*`, `.spec/0010-kickoff-brief.md`

The RFC directory is reserved for `NNNN-*.md` documents, with `.spec/ROADMAP.md` serving as the index. Legacy guides, summaries, templates, and the completed kickoff brief were removed because the current roadmap and `specify deliver` workflow supersede them.

### Move parity and issue registries to the .spec root
Status: discussed
Touches: `.spec/PARITY_MATRIX.md`, `.spec/ISSUE_REGISTRY.md`

These registries remain useful and are referenced by the roadmap, multiple RFCs, and workflow documentation. Keeping them at the `.spec` root preserves those references while keeping non-RFC files out of `.spec/rfc/`.

### Close obsolete RFC pull requests instead of forcing their changes into main
Status: discussed
Touches: `.spec/rfc/*`, `packages/core/*`

The data-export branch had no changes after rebasing onto main. The column-pinning behavior was already present through an earlier merge, and the old implementation conflicted with main. Closing both pull requests avoided merging empty or conflicting changes.

### Require each worktree to have a pushed pull request before cleanup
Status: discussed
Touches: `wt-rfc-0047`

The RFC-0047 worktree has a pushed pull request. Cleanup remained unfinished while the required graph-index evidence check blocked further actions.

### Remove completed RFC-0014 from the pending feature matrix
Status: discussed
Touches: `feature-matrix.json`, `.spec/ROADMAP.md`

RFC-0014 was already merged and marked completed in the roadmap. Keeping it in the pending list made the feature guard treat a completed RFC as stale, so its pending entry was removed.

### Update CellEditor tests for the removal of blur-triggered saves
Status: discussed
Touches: `packages/core/*CellEditor*`

The two CellEditor unit tests were changed to match the behavior introduced when automatic saving on blur was removed. The session summary reports 519 tests across 52 files passing.

### Fix the RFC-0022 parity matrix link
Status: discussed
Touches: `.spec/rfc/*0022*.md`

The RFC contained a broken link to `PARITY_MATRIX.md`. The link was corrected in a separate commit so it resolves to the registry's new location.

### Preserve the gh-pages branch used for site deployment
Status: discussed
Touches: `gh-pages`

The branch remains in use for site deployment and was retained during branch cleanup.

### Measure grouping performance with thread CPU time
Status: directed
Touches: `packages/core/test/grouping.test.ts`

The test measures `process.threadCpuUsage` so unrelated process activity and V8 helper threads do not consume its performance budget. The 500 ms and 16 ms budgets remain unchanged. Repeated runs passed 30/30 times, and injected slowdowns exceeded the budgets.

Considered/rejected: `process.cpuUsage` includes CPU time from V8 helper threads and caused intermittent failures; wall-clock timing was affected by machine load.

### Create RFC 0055 for dependency alerts
Status: directed
Touches: `.spec/rfc/0055*`, `ROADMAP.md`, `TASK_TRACKING.md`

RFC 0055 records the dependency alert work and its tracking entries. The RFC was validated, but implementation had not started in the transcript.

### Split pending commits by concern
Status: directed
Touches: `packages/core/test/grouping.test.ts`, `RFC 0055 file`, `ROADMAP.md`, `TASK_TRACKING.md`, `.reasongraph/why/main.md`, `packages/core/test/cov-comp-simple.test.ts`

Pending changes were split into four commits with explicit paths to keep separate work units reviewable. The commits remained local and were not pushed.

Risk: A commit summary appeared inconsistent with its expected file scope; the transcript does not state the final resolution. Verify each commit's paths before relying on the split.

### Expand grid-state behavior coverage
Status: directed
Touches: `packages/core/test/grid-state.test.ts`

The test suite grew from 3 to 35 cases and checks observable behavior for invalid inputs, invalid field values, pagination, scroll offsets, and ignored patch versions.

### Remove unreachable grid-state fallback
Status: directed
Touches: `packages/core/src/utils/grid-state.ts`

`mergeGridState` no longer uses the unreachable `?? current` fallback. An internal `buildGridState` helper holds the construction logic while exported function signatures and behavior remain unchanged.

### Archive RFC 0044 after pushing its lifecycle change
Status: directed
Touches: `.spec/rfc/0044*`, `docs/specs/**`

RFC 0044 was marked Implemented and archived after its implementation and lifecycle commits were pushed and local and remote HEADs were confirmed equal. The transcript also reports `sync-check` passing.
