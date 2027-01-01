# RFC 0059: CI quality gates for pull requests

**Status:** Approved

## Summary

Add a `checks` (`Checks`) job to `.github/workflows/pull-request.yml` so pull requests to `main` run build, lint, site typecheck, public-export verification, and layer-dependency verification alongside the existing `unit` and `e2e` jobs.

## Problem

Pull request CI currently runs only `unit` (`pnpm test`) and `e2e` (`pnpm test:e2e`). PR #73 was green in CI while `pnpm build` failed in `@ac-grid/angular`, and this squad auto-merges on green CI.

## Goals

Run all five repository quality gates (`pnpm build`, `pnpm lint`, `pnpm --filter @ac-grid/site typecheck`, `pnpm check:public-exports`, `pnpm check:layer-deps`) sequentially in a dedicated `checks` (`Checks`) job on every pull request targeting `main`, while preserving the existing `unit` and `e2e` jobs unchanged.

## Non-goals

- Prettier formatting check (14 files fail on `main`).
- Coverage thresholds (covered by RFC-0043).
- GitHub branch ruleset settings.
- Publish or deploy workflows (`.github/workflows/release.yml`, `.github/workflows/pages.yml`).

## Design

In `.github/workflows/pull-request.yml`, add job `checks` (`name: Checks`, `runs-on: ubuntu-latest`, `timeout-minutes: 20`) reusing the exact setup steps of `unit` (`actions/checkout@v4`, `pnpm/action-setup@v4`, `actions/setup-node@v4` with `node-version: 22.23.2` and `cache: pnpm`, `pnpm install --frozen-lockfile`), followed in order by:

1. `pnpm build`
2. `pnpm lint`
3. `pnpm --filter @ac-grid/site typecheck`
4. `pnpm check:public-exports`
5. `pnpm check:layer-deps`

All five commands passed on `main` at `b580ce9`. No application source modules are modified.

## Acceptance

The `Checks` job appears and passes on the pull request that adds it. Existing `Unit tests` and `Playwright e2e` jobs continue to run and pass. `specify validate` and `specify sync-check` pass.
