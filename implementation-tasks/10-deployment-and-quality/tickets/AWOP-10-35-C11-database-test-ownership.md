# AWOP-10-35-C11: Cancel DB fixture cleanup

- 状態：DONE
- 優先度：P0
- 見積もり：0.5人日
- 対応要件：AWOP-10-35 phase1-C/3-B meaningful DB regression, unchanged safety contracts
- 対応AC：該当なし（利用者依頼）
- 依存：local installed dependencies and PG16, no external prerequisite

## 目的

Repair reproduced cleanup-only FK failure so real Cancel rollback assertions can run against current migrated schema. Broader DB test consolidation is split into independent Claim/WAITING, HumanGate and Generation owners; it is not completed by this child.

## Write Scope

- `control-plane:tests/integration/awop-07-11-c2-cancel-auth-offline-races.test.ts`

## 対象

- [ ] Delete fixture-owned automation settings before fixture Project deletion.
- [ ] Verify unchanged realDB Cancel assertions and clean owned resources.

## 対象外

Product/schema/Protocol/CI/config/dependency changes, Audit deletion, broad reset/cleanup, other test retirement.

## 受け入れ条件

- [x] Before deleting a rollback fixture Project, delete only its trigger-created ProjectAutomationSettings row with where.projectId=fixture.projectId inside existing cleanup transaction. Preserve successful append-only Audit retention, all production code, fixture setup, test assertions and remaining cleanup order.
- [x] Run existing Cancel C0 and Cancel C2 authorization/offline/rollback tests on a dedicated migrated owned PostgreSQL16 database using shared nonempty/no-skip TAP guard; require6pass0fail/skip. Pass changed-test strict typecheck, lint and diff. No assertion relaxation, fixture leakage or existing/shared DB access.
- [x] Coordinator independently verifies exact cleanup-only diff, current source/test hashes and actual DB evidence. Preserve foreignNode/CI/C8 changes; all other DB ownership consolidation and final CP/fullCritical regression remain separate parent work.

## 検証

Existing migration46 auto-inserts ProjectAutomationSettings, FK ON DELETE RESTRICT. Existing R4 cleanup already deletes this row. Owned proposal baseline/candidate both pass6tests after this identical cleanup. Worker applies actual registered edit and strict checks; Coordinator can compare exact candidate/source hashes and run realDB on current source. Local image only --pull=never, uniquely labelled loopback DB, no .env, no client generation/install. Never touch awop-local-postgres. Existing fullcheck/whole Critical is final integrated Coordinator validation.

## Coordinator current-source DB evidence

2026-10-23: exact registered C2 SHA 1e92648f72435bf507084e6c2b0e938cb64e0d6645c0fec04df694028ff6b526, unchanged Cancel prod SHA 6e2f9fe8bca3b422954203d152ed1710b43ddfdf6e6a8a2c38ed34d6f461d065. Fresh registered source snapshot 14e23d72339acd744a6f1faa2cf73e359ec3341e0a2dd04f1f857677f2ff1b82 included C8 and actual C11 cleanup, with no temporary test patches. Both current baseline and exact C7 proposal passed existing Cancel C0/C2 six tests each, zero fail/skip/cancel/todo through shared run-database-gate action after current migrations on uniquely owned local PostgreSQL16. Label-checked owned container cleanup passed; existing local DB untouched. This establishes C11 current-source realDB criterion; Worker should verify exact hash and complete report without rerunning successful same-snapshot checks. Root also verifies only scoped child-delete was inserted. Final integrated fullcheck/Critical remains separate.

## 2026-11-18の受け入れ

現行差分、受け入れ条件、検証結果と独立レビューを照合し、Coordinator が受け入れた。[Coordinatorの現行受け入れ記録](../../summaries/tickets/10-deployment-and-quality/AWOP-10-35/20261118T080535Z-coordinator-acceptance.md)
