# AWOP-10-35-C13: Human Gate DB concurrency ownership

- 状態：DONE
- 優先度：P0
- 見積もり：1人日
- 対応要件：AWOP-10-35 phase1-C and current requirements/06-task-assignment.md,07-conflict-and-gates.md,10-deployment-and-quality.md
- 対応AC：該当なし（利用者依頼）
- 依存：Current installedNode/deps/fixedSchema/localPG16; sharedCPconfig/compiler edits serialized by Coordinator, no C0formalacceptance dependency

## 目的

Human Gate DB concurrency ownership. Preserve actual production safety conditions and meaningful executed checks. Split by authoritative safety owner rather than mechanically by file.

## Write Scope

- `control-plane:tests/integration/awop-07-07-c2-gate-auth-race.test.ts`
- `control-plane:tests/integration/awop-09-04-c1-i1-human-gate-browser-api.test.ts`
- `control-plane:tsconfig.control-plane-tests.json`
- `control-plane:.github/workflows/ci.yml`
- `control-plane:.github/actions/run-product-database-gates/action.yml`

## 対象

- [ ] Implement the precise current authoritative coverage and execution ownership below.
- [ ] Validate replacements before retiring legacy cases; preserve all selected safety assertions.

## 対象外

Runtime/schema/Protocol/auth/safety policy changes, unrelated testowners, dependencies/collector/npm redesign, changedfile selector, shared/existingDB reset.

## 受け入れ条件

- [x] Narrow unregistered Gate C2 to dedicated-DB configuration and existing two-client concurrent exactly-one winner/version/history/Decision/Audit assertions. Extend selected Browser RETURN/RESUBMIT case with direct terminal refusal before RESUBMIT and unchanged Gate version/Decision/Audit counts. Retire only duplicate positive ESCALATE and old terminal test after replacement passes; preserve all existing selected Browser assertions/policy.
- [x] Add explicit Gate C2 compiler root and Critical source path plus scheduled product compiled owner via existing shared serializedDBgate. Preserve every prior gate/name/condition/cache/credential/isolation/nonempty/no-skip/exit/TAP guard/C0build. No product/auth/Schema/Protocol/collector/selector/npm/dependency changes. Do not mislabel concurrency as authorization-revocation race.
- [x] Pass relevant strict emit/clean root-discovery-exclusion checks, changed-path lint/diff and migrated dedicatedPG16 GateC2+Browser tests with0fail/skip. Independent review and percase authoritative coverage mapping required. Root owns finalfullcheck/completeCritical/affectedscheduled. Preserve foreignNode/C7/C8/C11/otherCI edits.

## Current source basis

Read C2fullcase316-449: simultaneous repositories via twoPrismaClients produceonewinner andone persistedGate/history/Decision/Audit. ExistingBrowser440RETURN/RESUBMIT coverssameGatehistory; addterminalrefusal beforefirstRESUBMIT. ExistingBrowser700 coverssequentialescalation/reassignment; oldpositiveESCALATE is not revocationrace. C2neithercompilerrootnorregistered; selectedBrowseronlygains assertions.

Use [completed investigation](../../summaries/2026-10/23/20261023T025102Z-control-plane-db-coverage-ownership-20261023-slot-1-attempt-01.md) as sourced evidence and verify current full files/callers. Existing selected safety tests receive extra meaningful assertions; no currently executed assertion is removed.

## 検証と分担

### Coordinator実DB確認後の修正

現行migrationを適用した専用PG16で、Browser側8件は成功した。一方、C2の同時決定と旧重複2ケースは認可エラーで失敗した。現在の`HUMAN_GATE_REQUIRED_OPERATION`は`PROJECT_VIEW`だが、旧C2 fixtureのPermissionと`decisionInput`は`TASK_EXECUTE`を指定している。成功したBrowser fixtureは`PROJECT_VIEW`を許可し、`TASK_EXECUTE`を明示的に無効にしている。製品の認可処理は変更せず、C2 fixtureの操作キーのみ現在の契約に合わせる。同時実行の成功1件、競合拒否1件、Gate/version/history/Decision/Auditの既存assertionは維持する。修正後の実DB確認が成功するまでは旧2ケースを残す。

Root evidence: source `ec4126afda982cb4dea9f340349bd5b8395210f44e40edafaa8e5c025ff9fc07`、C2 `0406d7ec6916152a4854899193aeb7b4e1649b1d2f5e4819f580d608a49b4094`、Browser `b409674d77cc8f62546fd3d65f9e965d3abac44bda174dd13d4f9e010d8a965b`。共有必須guardで失敗を検出し、所有ラベル確認後の専用Container削除は成功した。

Use current strict compiler configuration, targeted public integration tests and changedpath lint/diff. DB files serialized, internal raceclients remain concurrent. Use newly owned labelled loopback PostgreSQL16 localimage --pull=never/currentmigrations/awop_test, whitelistenv/no.env. Reset/remove only ownedDB afterlabelcheck, neverawop-local-postgres orotherexistingDB. NoPrismagen/install/download/network required; installedclient borrowedread-only forunchangedschema. Typedtemporarytools typechecked. If Docker socket sandboxpermission fails, request tool require_escalated if available rather than bypassing; otherwise report exactpendingDBtoCoordinator. Root owns finalDBexecution whereWorker cannot, independentreview and finalfullcheck/completeCritical/affectedscheduled. Report actuallocalcompletion withpendingRootchecks explicit; neverclaimDBsuccessorretirelegacy beforeproof. No repeatedgreenchecks atsameSnapshot.

### Corrected replacement DB result

Root ran the corrected C2 plus unchanged Browser on current migrated owned PostgreSQL16:12 tests,12pass,0fail/cancel/skip/todo. Both human_gates and human_gate_decisions are empty after fixture cleanup. All stages including shared guard and ownership-checked Container removal succeeded. Executed C2 SHA7486ffb76bd540d105ce759eacb685e5a69aff8092304e29d8bab194f972f702; Browser SHAb409674d77cc8f62546fd3d65f9e965d3abac44bda174dd13d4f9e010d8a965b. The current authorization fixture is now verified. Remaining assigned implementation: retire only the mapped old direct-terminal and positive ESCALATE cases, remove only their now-unused support, preserve the exactly-one-winner test and selected Browser assertions. Root will validate the changed narrowed target; do not repeat the unchanged Browser suite.

## 2026-11-18の受け入れ

現行差分、受け入れ条件、検証結果と独立レビューを照合し、Coordinator が受け入れた。[Coordinatorの現行受け入れ記録](../../summaries/tickets/10-deployment-and-quality/AWOP-10-35/20261118T080535Z-coordinator-acceptance.md)
