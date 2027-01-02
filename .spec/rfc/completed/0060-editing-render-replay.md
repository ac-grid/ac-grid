# RFC 0060: Replay grid renders requested during editing transitions

**Status:** Implemented

## Summary

WSX drops a rerender requested while one is in progress. The cell editing transitions do not ask for it again, so an editor can stay open, fail to appear, or lose its validation error. Replay those renders with the grid's existing `replayRenderIfBusy()`.

## Problem

A WSX render spans two animation frames. The new DOM is usable after the first frame, while `_isRendering` stays set until the second. A state change in that window is never painted. Escape or Enter then leaves the editor on screen, which makes the RFC-0009 E2E test fail intermittently.

## Goals

- `cancelEdit`, `startEdit` and the validation failure branch of `saveEdit` are painted even when called during a render.

## Non-goals

- Changing `CellEditor.wsx`, WSX itself, E2E assertions, timeouts or retries.
- Replaying renders for state changes outside cell editing.
- Showing a validation error while the editor input still has focus.

## Design

### Task 1

Add four regressions to `packages/core/test/editing.test.ts` that act inside the render window and fail before the fix.

### Task 2

In `packages/core/src/components/Grid.wsx`, call `this.replayRenderIfBusy()` before each of the three editing state writes. Add a patch changeset for `@ac-grid/core`.

### Task 3

Add the `/?rfc=0060` demo (the RFC-0009 scenario), a browser test that presses Escape while the editor is still rendering, its RFC-0034 matrix row and its `ac-grid` skill row.

## Acceptance

- The four new tests fail without the source change and pass with it.
- The RFC-0009 E2E test passes when repeated.
- The RFC-0060 E2E test fails without the source change and passes with it.
- `pnpm lint`, `test`, `build`, `check:public-exports`, `check:layer-deps` and `test:e2e` pass.
