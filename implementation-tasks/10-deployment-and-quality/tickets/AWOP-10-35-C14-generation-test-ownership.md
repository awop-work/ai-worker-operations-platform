# AWOP-10-35-C14: Restore Generation transactional visibility coverage

- 状態：DONE
- 優先度：P0
- 見積もり：1人日
- 対応要件：AWOP-10-35 phase1-C and current requirements/06-task-assignment.md,07-conflict-and-gates.md,10-deployment-and-quality.md
- 対応AC：該当なし（利用者依頼）
- 依存：Current installedNode/deps/fixedSchema/localPG16; sharedCPconfig/compiler edits serialized by Coordinator, no C0formalacceptance dependency

## 目的

Restore Generation transactional visibility coverage. Preserve actual production safety conditions and meaningful executed checks. Split by authoritative safety owner rather than mechanically by file.

## Write Scope

- `control-plane:tests/integration/awop-01-04-generation-fence.test.ts`
- `control-plane:tests/integration/awop-10-04-c0-restore-generation-invalidation.test.ts`
- `control-plane:tsconfig.control-plane-tests.json`

## 対象

- [ ] Implement the precise current authoritative coverage and execution ownership below.
- [ ] Validate replacements before retiring legacy cases; preserve all selected safety assertions.

## 対象外

Runtime/schema/Protocol/auth/safety policy changes, unrelated testowners, dependencies/collector/npm redesign, changedfile selector, shared/existingDB reset.

## 受け入れ条件

- [x] Move useful transaction-local equal/older/future generation visibility case into existing restore integration owner using production assertCurrentGeneration(transaction). Use rollback-owned fixture state and a sentinel to undo alltemporarygeneration changes. Assert equalaccepted/olderfuturepublicrejections and currentgeneration/state unchanged outside rollback; no private wrapper callcount tests. Retire unregistered wrapper-only suite afterreplacement passes.
- [x] Keep existing actual restore-boundary advancement/invalidation test and assertions; remove hardcoded finally reset-to0 by preserving/restoring the actually observed prefixturecurrentgeneration and deleting only ownfixturegenerations on dedicatedDB. No production/schema/fence/error/Protocol policy change. Add explicit restore test compiler root; existing Critical/foundation source owners retained, no CImutation needed.
- [x] Pass current strict emit/root-discovery, changed-path lint/diff and migrated ownedPG16 restore tests with0fail/skip/sharedTAPguard; demonstrate original current generation survives fixture cleanup and partialfailures. Independent review and exactlegacycase mapping required. Preserve foreignNode/CI/C7/C8/C11 edits; finalfullcheck/Critical/foundationregression Rootowned.

## Current source basis

Read old154linewrappercase: commitsfixturecurrent thenfinallyunconditionallyresets0, only callbackcounter. Production usesassertCurrentGeneration301 readingwithintransaction; wrapperhasnoproductioncallers. Existingrestorecase actuallyusesPrismaBoundary client.$transactionandadvances, butfinallyalsoresets0. Newvisibilitycasecanrollbackentirefixture; existingboundarycasepreservesobservedpriorcurrentinstead0. Botharetests-only; stale/futurepublicerrorandtransactionvisibility retained.

Use [completed investigation](../../summaries/2026-10/23/20261023T025102Z-control-plane-db-coverage-ownership-20261023-slot-1-attempt-01.md) as sourced evidence and verify current full files/callers. Existing selected safety tests receive extra meaningful assertions; no currently executed assertion is removed.

## 検証と分担

Use current strict compiler configuration, targeted public integration tests and changedpath lint/diff. DB files serialized, internal raceclients remain concurrent. Use newly owned labelled loopback PostgreSQL16 localimage --pull=never/currentmigrations/awop_test, whitelistenv/no.env. Reset/remove only ownedDB afterlabelcheck, neverawop-local-postgres orotherexistingDB. NoPrismagen/install/download/network required; installedclient borrowedread-only forunchangedschema. Typedtemporarytools typechecked. If Docker socket sandboxpermission fails, request tool require_escalated if available rather than bypassing; otherwise report exactpendingDBtoCoordinator. Root owns finalDBexecution whereWorker cannot, independentreview and finalfullcheck/completeCritical/affectedscheduled. Report actuallocalcompletion withpendingRootchecks explicit; neverclaimDBsuccessorretirelegacy beforeproof. No repeatedgreenchecks atsameSnapshot.

## Coordinator follow-up evidence

Root resolved the missing real-database verification. All3 restore integration cases passed with zero failure/skip/cancel/todo using current migrations/shared mandatory guard on owned PG16. Production transaction-local equal/older/future fences, restored prior generation and nested injected failure cleanup all succeeded. Target SHA480b46bc58ae2fb857aa153c98a4c4836247578e4e7b902a526340208a6bbd36. Remaining assigned implementation is retirement of the legacy uncompiled wrapper-only file after this actual successful replacement proof; no product edit or repeat of unchanged successful cases.

## 2026-11-18の受け入れ

現行差分、受け入れ条件、検証結果と独立レビューを照合し、Coordinator が受け入れた。[Coordinatorの現行受け入れ記録](../../summaries/tickets/10-deployment-and-quality/AWOP-10-35/20261118T080535Z-coordinator-acceptance.md)
