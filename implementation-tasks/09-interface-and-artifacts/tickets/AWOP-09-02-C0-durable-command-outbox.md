# AWOP-09-02-C0: Runner Command耐久送信記録

- 状態：DONE
- 優先度：P0
- 見積もり：4人日
- 対応要件：[09](../../../requirements/09-interface-and-artifacts.md) 15.1
- 対応AC：AC-08、AC-13、AC-17、20.1
- 親チケット：AWOP-09-02
- 依存：AWOP-01-04、AWOP-05-06、AWOP-09-01

## Write Scope

- `src/control-server/persistence/command-outbox/`（新規。送信前Command記録の入力・永続化・未通知読出し境界）
- `src/control-server/task-assignment/claim-reservation/claim-reservation-transaction.ts`（既存受領Transactionから耐久Command記録へ接続する最小変更だけ）
- `prisma/models/operation-events.prisma`（Command OutboxのC0 Schema制約だけ）
- `prisma/migrations/00000000000029_awop_09_02_durable_command_outbox/`（新規前方Migrationだけ。既存Migrationは変更しない）
- `tests/unit/awop-09-02-C0-durable-command-outbox.test.ts`
- `tests/integration/awop-09-02-C0-durable-command-outbox.test.ts`
- `implementation-tasks/summaries/tickets/09-interface-and-artifacts/AWOP-09-02-C0/`のうち担当Workerが本Ticket用に新規作成するSummaryだけ

Runner側Operation Journal、Transport／Session、Result再送・stale Guard、Git結果Reconcile、Task状態、Request Contract、既存AWOP-06-02の専用Test、既存Migration、`package.json`、tsconfig、Ticket状態、`EXECUTION_ORDER.md`、領域READMEは変更しない。別Queue基盤を追加せず、既存Transaction境界とOperation identityを再利用する。C1が再送、C2がGit通知喪失を担当する。

## Group実行Context（2026-09-11）

- Canonical Group：`AWOP-09-02`
- Integration target：`awop-control-plane:main`（開始Base SHA：`b32fc9eff6fea139efd9586fff047f86758ab2e1`）
- Group Branch：`coordination/awop-03-03-04-01-09-02`（同一control-plane Session Worktreeで、他GroupとはWrite Scopeを分離）
- Branch owner：Coordinator
- Group Worktree：Agent Tooling管理のcontrol-plane Session Worktree
- Child Task：`AWOP-09-02-C0`。C0受入後に同一GroupのC1、C2へ進む
- 並行境界：本GroupはCommand Outbox、Claim受領接続、`operation-events.prisma`、Migration `00000000000029`だけを予約し、Request ContractおよびTask状態の領域とMigration `00000000000027`／`00000000000028`には書き込まない

## Coordinator Review（2026-09-11、Attempt 2）

Worker-3のReportを確認して`_collect`を実行した。AttemptはCodex exec開始前に固定Worker Hostの`local-test-db`環境プロファイルが安全な接続元を取得できず停止し、変更Path、実装、Ticket固有Validationはない。これは製品の依存不足や外部サービス待ちではなく、再試行可能なWorker Host環境条件であるため、Ticketは`IN_PROGRESS`を維持する。次のAttemptは`none` profileで実装と非DB局所Validationを進め、専用`awop_test`のDatabase IntegrationはCoordinatorが最終受入Gateで同一Snapshotへ補完する。

## Coordinator Review（2026-09-11、Attempt 3）

Worker-3のReportを確認して`_collect`を実行した。Command Outbox、Claim受領Transaction接続、Schema／Migration、専用Unit／Integration Testの変更はWrite Scope内で、Schema検証、型検査、Lint、Architecture／File-size check、Build、C0 Unit 4件、既存AWOP-06-02 Unit 17件、`git diff --check`が成功している。Worker実行時は専用`awop_test`のTransaction／再起動Gateが未実行だったが、Coordinatorが同一Group Snapshotへ専用`awop_test`を適用してC0 Database Integration 1件を成功させた。受入対象の実装と検証Evidenceは揃っているものの、Runtime attemptの結果は`partial`のため、コード変更を追加せずcompleted outcomeを記録する再確認Attemptを要求する。Ticketは`IN_PROGRESS`を維持し、外部／先行依存Blockerにはしない。

## 目的

Runnerへ送る論理CommandをOperation ID、Payload Digest、Execution、復元世代と同じTransaction境界で耐久化する。

## 対象

- [x] Operation ID、Payload Digest、対象Execution、復元世代を送信前に保存する
- [x] 未通知Commandを識別できる状態を持つ
- [x] 既存Transaction境界を使い別Queue基盤を追加しない

## 受け入れ条件

- [x] Server再起動後も未通知Commandを特定できる
- [x] 同じIDへ異なるPayloadを保存できない
- [x] Command記録なしに外部送信を開始しない

## 検証

- [x] Transactionと再起動のIntegration Test

## Coordinator Acceptance（2026-09-11、Attempt 4）

Attempt 3の実装Report、Summary、実差分とAttempt 4の再検証Reportを突合した。Command OutboxのContract／Repository、Claim受領Transaction接続、Schema／Migration、専用Unit／Integration Testの8PathはWrite Scope内で、Attempt 4では追加変更がない。Operation ID、Payload Digest、Execution、復元世代を含む送信前記録、PENDING／SENTの未通知読出し、同一Command IDと異なるPayloadの拒否、記録なしの外部送信を防ぐ既存Transaction境界を確認した。

`npm run db:generate`、`npm run db:validate`、TypeScript全体検査、Lint、Architecture／File-size check、Compiled Build、C0 Unit 4件、既存AWOP-06-02受領関連Unit 23件、Coordinator専用`awop_test`でのTransaction／rollback／再起動後未通知Command検出Integration 1件、`git diff --check`が成功した。Runner側Journal、Transport／Session、Result再送、Git Reconcile、Task状態は変更しておらず、C1／C2およびRepository全体回帰は後続Ticket／Group統合Snapshot／PR CIへ委譲する。
