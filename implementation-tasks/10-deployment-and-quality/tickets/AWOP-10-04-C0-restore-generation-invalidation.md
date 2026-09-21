# AWOP-10-04-C0: Restore世代と実行・Session失効

- 状態：DONE
- 優先度：P0
- 見積もり：5人日
- 対応要件：[10](../../../requirements/10-deployment-and-quality.md) 18.3
- 対応AC：AC-17、20.1
- 親チケット：AWOP-10-04
- 依存：AWOP-01-04、AWOP-10-03

## Write Scope

- `src/control-server/backup/backup-restore.ts`（Restore成功時の共通世代境界）
- `src/control-server/persistence/generation-fence.ts`（共有世代の検査・失効境界）
- `src/control-server/persistence/command-outbox/`（旧世代Command／Resultの拒否）
- `src/control-server/workflow/execution-management.ts`（旧世代Executionの失効）
- `src/control-server/task-assignment/queue/`（旧世代Leaseの失効）
- `src/control-server/runner-transport/runner-authentication.ts`（Runner Device Credentialの再認証待ち境界）
- `src/control-server/persistence/runner-registration.ts`（Runner再認証状態の接続）
- `src/auth/application-session-store.ts`（Browser／Application Sessionの失効）
- `tests/unit/awop-10-04-c0-restore-generation-invalidation.test.ts`
- `tests/integration/awop-10-04-c0-restore-generation-invalidation.test.ts`

Runner、Web、Protocol、外部Backup／S3／IAM／Credential、Prisma Schema／Migration、既存の別機能、Ticket、README、`EXECUTION_ORDER.md`、mainは変更しない。既存のRestore世代・status列とGeneration Fenceを再利用し、追加Schema／Migrationや新しいEntity別世代が必要になった場合は実装を広げずpartial Reportで返す。実外部Resource、Data送信、実Credential操作は行わない。

## 目的

Restoreごとに新しい共通世代を発行し、復元前Execution、Lease、Browser／Runner Session、未完了Commandを失効させる。

## 対象

- [ ] 共通Restore世代を発行する
- [ ] Execution、Lease、Session、Commandを失効させる
- [ ] Runner Device Credentialを再認証待ちにする

## 受け入れ条件

- [ ] 古い世代のResult／Event／Artifact／Git報告を拒否する
- [ ] Entity別独自世代を作らない
- [ ] Runner ID自体は変更しない

## 検証

- [ ] 旧世代入力否定Test

## Coordinator回収記録（2026-09-21、attempt-01）

- Runtime Rootの`worker-2` Reportを確認し、`_collect AWOP-10-04-C0`を実行した。結果は`REVIEW / blocked`で、`local-test-db`環境Profileが安全な`TEST_DATABASE_URL`を取得できず、Codex exec開始前に停止している。
- Control Planeの実行worktreeに変更Pathはなく、製品実装、Acceptance Criteria、Ticket固有ValidationのEvidenceは発生していない。
- これは固定Worker Hostの再試行可能な環境条件であり、AWOP-10-04-C0の依存・業務Prerequisite不足ではない。Ticketは`IN_PROGRESS`を維持し、`_block`と`_accept`は実行しない。次のattemptでは`none`で実装と実行可能な局所Validationを継続し、専用`awop_test`のDB EvidenceはCoordinatorが同一Snapshotで別途確認する。

## Coordinator回収記録（2026-09-21、attempt-02）

- Runtime Rootの`worker-2` Report、Summary、実worktree差分を確認し、`_collect AWOP-10-04-C0`を実行した。結果は`REVIEW / completed`で、worker-2はIDLEへ戻った。Report記載の9 PathはWrite Scope内であり、Control PlaneのRestore世代Advance、Session／Runner Credential／Execution／Lease／Queue／未完了Command失効、旧世代Fence、否定Testを確認した。
- focused Unit 6件、関連Backup／Generation Fence Test 33件、対象Lint、`npm run db:validate`、`git diff --check`は成功した。専用`awop_test` Integrationは未実行（Worker環境で利用不可）で、`npm run typecheck:control-plane-tests`は既存のRunner Registration／Protocol contract Errorが対象外Pathに残るため未完了である。
- 同じ実worktreeの`src/control-server/persistence/project-dashboard-read-model.ts`差分は、並行中のAWOP-09-05-C0-I1のWrite Scopeに属し、AWOP-10-04-C0の9 Pathへ混在させず受入対象外とした。専用DB Recovery Evidenceと対象外Typecheck Errorの整理が残るため、AWOP-10-04-C0は`IN_PROGRESS`を維持し、`_accept`／`_block`は実行しない。
- 次はAWOP-10-04-C0の同一Snapshotで専用`awop_test` IntegrationをCoordinatorが確認し、ACと不変条件を再突合する。
