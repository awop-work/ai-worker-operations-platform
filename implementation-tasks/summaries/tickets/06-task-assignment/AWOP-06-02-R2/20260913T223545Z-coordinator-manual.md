# AWOP-06-02-R2 実行Summary

- Worker: `coordinator`
- Attempt: `manual-review-pr20`
- Outcome: `completed`
- Execution Repository: `control-plane`
- Updated At: `2026-09-13T22:35:45Z`

## 実行結果

PR #20の最新High指摘を要件03 §6.5、06 §9.1、07 §10.7、AWOP-03-08のWrite Scopeへ照合した。Claim TransactionにRequest／Task Plan／最新Requester-approved Contract Versionのserver-side fenceを追加し、再承認Transactionが同じProject行ロックを先に取得するよう修正した。再承認中および旧Versionの受領を副作用前に拒否し、Task停止／WAITING生成と新ExecutionはAWOP-03-08の対象外として維持した。

Result Commitはawop-control-plane `e5e526e9595012e74625a4ffd0ae19a33d5e00d5`、対象PRは[#20](https://github.com/awop-work/awop-control-plane/pull/20)である。

## 変更Path

- `src/control-server/task-assignment/claim-reservation/claim-reservation-transaction.ts`
- `src/control-server/request/reapproval.ts`
- `tests/unit/awop-06-02-C1-command-outbox-transaction.test.ts`
- `tests/integration/awop-02-07-project-scope.test.ts`
- `tests/integration/awop-06-02-claim-reservation-transaction.test.ts`
- `tests/integration/awop-06-02-C1-command-outbox-transaction.test.ts`
- `tests/integration/awop-06-02-C2-claim-failure-recovery.test.ts`
- `tests/integration/awop-06-03-overlap-fault-concurrency.test.ts`
- `tests/integration/awop-06-03-same-task-concurrency.test.ts`
- `tests/integration/awop-06-04-child-task-receipt-transaction.test.ts`
- `tests/integration/awop-09-02-C0-durable-command-outbox.test.ts`

## 検証

- `npm run typecheck:control-plane-tests`：成功。
- 変更Source／Testのscoped ESLint：成功。
- `npm run build:control-plane-tests:compiled`：成功。対象Unit／非DB Integrationは14成功、1 skip。
- `npm run db:validate`：成功。
- `git diff --check`：成功。
- PR #20 CI run `34786882418`：成功。通常チェック、全必須Integration Gate（AWOP-02-08、03-06、03-07、04-02、04-01、03-05、09-02、03-03、03-08、07-05、12-02）が成功。

## Findings

- 確定：Project lockの共有とClaim側current Contract fenceにより、再承認先行の旧受領は`CLAIM_RESERVATION_INELIGIBLE`で副作用なしに終了する。
- 確定：既存の実DBFixtureへRequester approvalを追加し、current approved Version照合を再現した。
- 未確認：ローカル専用PostgreSQLが未設定のため、追加した06-02再承認先行テストのローカル実DB実行はしていない。PR CIの実DBサービスと既存必須Gateは成功している。

## Follow-up

なし。Task停止／WAITING状態遷移、新Execution、再計画の実装はAWOP-03-08の対象外として別責務に残す。
