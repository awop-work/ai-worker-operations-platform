# AWOP-10-35-C12: Committed receipt replay DB coverage

- 状態：DONE
- 優先度：P0
- 見積もり：1人日
- 対応要件：AWOP-10-35 phase1-C and current requirements/06-task-assignment.md,07-conflict-and-gates.md,10-deployment-and-quality.md
- 対応AC：該当なし（利用者依頼）
- 依存：Current installedNode/deps/fixedSchema/localPG16; sharedCPconfig/compiler edits serialized by Coordinator, no C0formalacceptance dependency

## 目的

Committed receipt replay DB coverage. Preserve actual production safety conditions and meaningful executed checks. Split by authoritative safety owner rather than mechanically by file.

## Write Scope

- `control-plane:tests/integration/awop-06-02-C2-claim-failure-recovery.test.ts`
- `control-plane:tests/integration/awop-06-09-project-fair-admission/admission-transaction.test.ts`

## 対象

- [ ] Implement the precise current authoritative coverage and execution ownership below.
- [ ] Validate replacements before retiring legacy cases; preserve all selected safety assertions.

## 対象外

Runtime/schema/Protocol/auth/safety policy changes, unrelated testowners, dependencies/collector/npm redesign, changedfile selector, shared/existingDB reset.

## 受け入れ条件

- [x] In existing admission integration owner, add sequential PRESENT-preflight replay of one committed receipt using current explicit admission/conflict fixture. Assert receipt equality, exactly one unchanged Claim/Lease/Reservation/Execution/outbox set and unchanged Task/Queue state+versions. Existing selected admission assertions remain unchanged. Retire uncompiled/unregistered legacy Claim C2 only after replacement realDB test passes.
- [x] Preserve stale-permission/rollback/childconstraint/retry coverage in its current selected owners; document exact mapping of retired four old cases, not private read counts. Pass strict relevant emit, changed-path lint/diff and dedicated migrated PostgreSQL16 admission tests with0fail/skip through shared guard; record current hashes/counts and test lifecycle ownership.
- [x] Independent source/test review confirms exact2file scope, no product/policy/schema/CI/collector/dependency change and preserved Node/C0/C8/C11 edits. Coordinator owns final fullcheck/completeCritical/scheduled regression; do not claim it ran.

## Current source basis

Current typedProgram proof: old ClaimC2 is not root/reachable/registered; current admission is root/reachable/Critical+scheduled. Existing603concurrentwinner/670authrace/1119atomicrollback and child1064/1258/1345 cover other old scenarios. Only missing distinct sequential committed PRESENT replay is added; no currently executed safety assertion removed.

Use [completed investigation](../../summaries/2026-10/23/20261023T025102Z-control-plane-db-coverage-ownership-20261023-slot-1-attempt-01.md) as sourced evidence and verify current full files/callers. Existing selected safety tests receive extra meaningful assertions; no currently executed assertion is removed.

## 検証と分担

Use current strict compiler configuration, targeted public integration tests and changedpath lint/diff. DB files serialized, internal raceclients remain concurrent. Use newly owned labelled loopback PostgreSQL16 localimage --pull=never/currentmigrations/awop_test, whitelistenv/no.env. Reset/remove only ownedDB afterlabelcheck, neverawop-local-postgres orotherexistingDB. NoPrismagen/install/download/network required; installedclient borrowedread-only forunchangedschema. Typedtemporarytools typechecked. If Docker socket sandboxpermission fails, request tool require_escalated if available rather than bypassing; otherwise report exactpendingDBtoCoordinator. Root owns finalDBexecution whereWorker cannot, independentreview and finalfullcheck/completeCritical/affectedscheduled. Report actuallocalcompletion withpendingRootchecks explicit; neverclaimDBsuccessorretirelegacy beforeproof. No repeatedgreenchecks atsameSnapshot.

## Coordinator follow-up evidence

Root resolved the missing real-database verification. All10 admission tests passed with zero failure/skip/cancel/todo using current migrations and the shared mandatory guard on an owned PostgreSQL16 database. Claim, Lease, Reservation, Execution and outbox fixture counts all zero afterward. Target SHA1f1f45f110d2610e4c0662683db48d262643b1179df2e45af4fc760f370bfcce. The remaining assigned implementation is retirement of the legacy uncompiled Claim C2 file after this actual successful replacement proof; no new behavior or repeated successful test run.

## 2026-11-18の受け入れ

現行差分、受け入れ条件、検証結果と独立レビューを照合し、Coordinator が受け入れた。[Coordinatorの現行受け入れ記録](../../summaries/tickets/10-deployment-and-quality/AWOP-10-35/20261118T080535Z-coordinator-acceptance.md)
