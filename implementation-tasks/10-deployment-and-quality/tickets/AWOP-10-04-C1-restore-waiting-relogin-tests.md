# AWOP-10-04-C1: Restore後WAITING・再Login・障害試験

- 状態：DONE
- 優先度：P0
- 見積もり：5人日
- 対応要件：[10](../../../requirements/10-deployment-and-quality.md) 18.3
- 対応AC：AC-17、20.1
- 親チケット：AWOP-10-04
- 依存：AWOP-10-04-C0

## Write Scope

- `src/control-server/backup/backup-restore.ts`（Restore完了境界とTask待機化の接続）
- `src/control-server/workflow/execution-management.ts`（復元前Executionを実行可能状態へ戻さない境界）
- `src/control-server/task-assignment/task-state-repository.ts`（既存のTask状態履歴を通じた`IN_PROGRESS`→`WAITING`遷移）
- `tests/unit/awop-10-04-c1-restore-waiting-relogin.test.ts`
- `tests/integration/awop-10-04-c1-restore-waiting-relogin.test.ts`

AWOP-10-04-C0で確定した共通Restore世代、Session／Credential失効、Lease／Command失効、Generation Fenceを再利用する。Prisma Schema／Migration、Runner、Web、Protocol、外部Backup／S3／IAM／Credential、公開API、UI、別Ticketの実装、Ticket、README、`EXECUTION_ORDER.md`、mainは変更しない。既存の`RUNNER_RECONNECT`待機理由とTask状態履歴境界を使い、追加Schemaが必要になった場合は実装を広げずpartial Reportで返す。実外部Resource、Data送信、実Credential操作は行わない。

## 目的

Restore後の実行中TaskをWAITINGへ移し、Browser再LoginとRunner再認証を要求しながら復元途中失敗を検証する。

## 対象

- [x] 実行中TaskをWAITINGへ移す
- [x] Browserへ再Loginを要求する
- [x] 復元前Executionを自動再開しない
- [x] Backup巻戻し／復元途中失敗を試験する

## 受け入れ条件

- [x] 復元前認証で操作できない
- [x] 旧Executionを自動再開しない
- [x] 復元途中失敗を新世代成功扱いしない

## 検証

- [x] Backup巻戻し／途中失敗Test

## Coordinator回収記録（2026-09-21、attempt-01）

- Runtime Rootのworker-2 Reportを確認し、`_collect AWOP-10-04-C1`を実行した。結果は`REVIEW / partial`で、worker-2はIDLEへ戻った。Reportの変更Path 4件は本TicketのWrite Scope内であり、実装は復元前ExecutionのWAITING化、`RUNNER_RECONNECT`待機情報、TaskStateHistory記録、復元途中失敗時の世代Advance防止まで進んでいる。
- Coordinator環境でC1 Integrationの復元途中失敗Testは1/1成功した。専用DB Integrationは未実行である。
- Coordinator環境でC1 Unitを再実行したところ、WAITING化自体は進むが、TaskStateHistoryの`taskVersion`が期待8に対して9となる失敗を確認した。Task更新後のmutableなTask参照からVersionを再計算している疑いがあり、受入条件と最終Validationは未充足である。
- C1はpartial／実行継続可能な状態のため`IN_PROGRESS`を維持し、`_accept`／`_block`は実行しない。次attemptでUnit失敗を修正し、C1 Unit／Integrationと専用`awop_test` Integrationを再実行する。

## Coordinator回収記録（2026-09-21、attempt-02）

- attempt-02のReportを確認し、`_collect AWOP-10-04-C1`を実行した。前回のTaskStateHistory `taskVersion`不一致は修正され、worker-2 ReportのC1 Unit 2/2、C1 Integration 1/1、対象Lint、`npm run db:validate`、`git diff --check`を確認した。
- CoordinatorでもC1 Unit 2/2とC1 Integration 1/1を再実行して成功し、C1変更後の同一SnapshotでC0専用`awop_test` Integration 1/1も成功した。
- ただし、C1の専用DB Testはまだ存在せず、実Prisma Transactionで旧ExecutionをTask `WAITING`へ移し、`RUNNER_RECONNECT`待機情報とTaskStateHistoryを保存するEvidenceが未取得である。親ACの実永続化確認が残るため、C1は`IN_PROGRESS`を維持し、`_accept`／`_block`は実行しない。
- 次attemptでは既存のC1 Integration Testへloopback専用`awop_test` Guard付きDBケースとfixture cleanupを追加し、Coordinatorが専用DBでskipなしに実行する。既存C0の共通世代・失効境界と途中失敗Testを変更しない。

## Coordinator回収記録（2026-09-21、attempt-03）

- attempt-03のReportを確認し、`_collect AWOP-10-04-C1`を実行した。結果は`REVIEW / partial`で、実装処理、専用`awop_test`ケース、fixture cleanupまで追加されていたが、Worker環境では依存未配置とDB未設定のため、専用DB Evidenceは未取得だった。
- CoordinatorでC1 Unit 2/2と途中失敗Integration 1/1は成功した。専用DBを実行すると、処理前のfixtureで`restore_generations`の残留非current行と`current + 1`の衝突が発生したため、C1は未受入とした。
- C1は実行継続可能なpartialであり、`_accept`／`_block`は実行しない。fixtureを独立した世代で初期化し、成功・失敗時に生成行を掃除する修正を依頼し、attempt-04をworker-1へ`none / control-plane`でDispatchした。専用DBのWAITING、`RUNNER_RECONNECT`、TaskStateHistory永続化が確認できるまで親は`IN_PROGRESS`を維持する。

## Coordinator回収記録（2026-09-21、attempt-04）

- attempt-04のReportを確認し、`_collect AWOP-10-04-C1`を実行した。結果は`REVIEW / partial`で、fixtureはWorker所有のcurrent／next世代を分離し、boundary後の両世代をcleanupする形へ修正された。Worker環境では依存とPostgreSQLが未設定で、必須Testは未実行だった。
- Coordinatorで同一SnapshotのC1 Unit 2/2、途中失敗Integration 1/1、専用`awop_test`永続化Integration 1/1を実行して成功した。専用DBではTask `WAITING`、`RUNNER_RECONNECT`待機情報、Execution `WAITING`、TaskStateHistoryの`taskVersion`／sequence、途中失敗時の世代未公開を確認した。
- Workerの実行エラーではなく、受入に必要なEvidenceはCoordinator側で揃ったため、最終Report確認用の再Attemptを依頼する。C1の実装差分、親AC、C0との境界を確認してから`_accept`し、親Ticketへ反映する。

## Coordinator受入記録（2026-09-21）

- attempt-05のcompleted Reportを確認し、`_collect AWOP-10-04-C1`を実行した。変更PathはWrite Scope内で、C0の挙動を変更していないことを確認した。
- CoordinatorでC1 Unit 2/2、途中失敗Integration 1/1、専用loopback `awop_test`永続化Integration 1/1、`npm run db:validate`、`git diff --check`を確認した。WAITING、`RUNNER_RECONNECT`待機情報、Execution WAITING、TaskStateHistory、世代rollback／cleanup、途中失敗時の新世代未公開を確認した。
- 受入条件と親ACのC1担当範囲を満たしたため、`_accept AWOP-10-04-C1`を実行し、C1を`DONE`へ更新した。
