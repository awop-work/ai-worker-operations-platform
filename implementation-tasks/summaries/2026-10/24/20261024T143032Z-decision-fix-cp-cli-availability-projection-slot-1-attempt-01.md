# decision-fix-cp-cli-availability-projection 実行Summary

- Task: decision-fix-cp-cli-availability-projection
- Worker: slot-1
- Attempt: fad821dd-2f3c-4b18-9e06-456184121c14
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-10-24T14:30:32.573Z

## 実行結果

Separated projection decisions into ordered semantic guards and renamed the session helper to isCurrentConnectedRunnerSession. Preserved normalization, property-read order, credential policy, report binding, freshness boundaries, parser catch and UNKNOWN fallback. Added public-boundary and read-order tests.

## 変更Path

- src/control-server/persistence/runner-cli-availability-repository.ts
- tests/unit/awop-09-21-c12-d2/cli-availability.test.ts

## 検証

- node [local path omitted] original expanded production
  node [local path omitted] current expanded production: Both passed using installed TypeScript and strict production options; target source closure contained 2 files.
- node [local path omitted] original base canonical
  node [local path omitted] current base canonical
  node [local path omitted] original expanded canonical
  node [local path omitted] current expanded canonical: All passed strict canonical compilation; each dependency closure contained 331 source files. Existing import-alias rewriting used.
- JITI_TSCONFIG_PATHS=false node --import ./node_modules/jiti/lib/jiti-register.mjs --test [local path omitted]
  JITI_TSCONFIG_PATHS=false node --import ./node_modules/jiti/lib/jiti-register.mjs --test [local path omitted] Original/current source: 4/4 passed each; zero failures or skips.
- JITI_TSCONFIG_PATHS=false node --import ./node_modules/jiti/lib/jiti-register.mjs --test [local path omitted]
  JITI_TSCONFIG_PATHS=false node --import ./node_modules/jiti/lib/jiti-register.mjs --test [local path omitted] Original/current source: 58/58 passed each; zero failures or skips. All 51 recorded outputs/read-order observations matched.
- ./node_modules/.bin/eslint src/control-server/persistence/runner-cli-availability-repository.ts tests/unit/awop-09-21-c12-d2/cli-availability.test.ts: Passed with no output.
- git diff --check: Passed on final changes.
- node [local path omitted]
  node [local path omitted] Verified contract hashes, byte-identical source outside the two owners, unchanged original assertions and preservation of all 211 pre-existing dirty paths.

## Findings

- 報告（未検証）: Retained homogeneous boundaries: paired identifiers define identity; CONNECTED/unclosed defines lifecycle; normalized null checks reject unusable observations; lower/upper heartbeat bounds define freshness. No generic framework, module or state added.
- 報告（未検証）: Source grew from 334 to 350 lines; tests from 260 to 499. Existing ownership and fixtures retained. Old helper name fully replaced; no unused compatibility path introduced.
- 報告（未検証）: Parser, persistence and Error constructor emulation remain byte-identical. Constructor migration is not resolved by this task.
- 報告（未検証）: Initial validation failed on assertion getters missing return statements (60 diagnostics), and an overly broad production validation helper (152 diagnostics). Corrected tests/helper; final declared checks passed. Failure records retained.
- 報告（未検証）: Evidence retained in [local path omitted] including snapshots, hashes, commands, counts, skips, observations and review. Final source SHA-256: 5af549221d90fdfefed81ccd8c2f02c98349347cbed938df6593cf369c807163; test SHA-256: 1ea87556411987037bb0e7e59cd6b78def65f650f2eee4cabab8f18149454018.
- 報告（未検証）: Historical micro12 report/ledger were unavailable within supplied read scope. Candidate dispositions use the supplied contract; historical seven-file baseline verification was not independently repeated. No network, install, DB or Git mutation performed.

## Follow-up

- Coordinator: retain historical micro12 provenance and run final integrated Control Plane check plus required existing DB gates. No DB validation or task acceptance is claimed here.
