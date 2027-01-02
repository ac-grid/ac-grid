# Why: agent-han-fallback-implementation-4562fa27e8bd

<!-- reasongraph:v1 generated 2027-01-02 — review before sharing; edit freely, edits are preserved -->

## Intent
Paint cell editing transitions that happen while the grid is still rendering (RFC-0060, DEV-423).

## Decisions

### Reuse replayRenderIfBusy in the three editing paths
Status: approved
Touches: `Grid.wsx`, `editing.test.ts`

WSX drops a rerender requested during a render. `startEdit`, `cancelEdit` and the validation failure branch of `saveEdit` now ask for it again. A broader change to `scheduleRerender` was left out because it could loop if rendering writes state.
