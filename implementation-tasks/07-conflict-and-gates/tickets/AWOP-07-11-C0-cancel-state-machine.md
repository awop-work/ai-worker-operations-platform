# AWOP-07-11-C0: Cancel状態機械とExecution無効化

- 状態：DONE
- 優先度：P0
- 見積もり：5人日
- 対応要件：[07 競合、範囲変更、Human Gate](../../../requirements/07-conflict-and-gates.md) 節12.5
- 対応AC：AC-08、AC-18
- 親チケット：AWOP-07-11
- 依存：AWOP-07-08、AWOP-05-09、AWOP-06-06

## 目的

Task状態別のCancel開始条件とCANCELING遷移を定義し、旧Executionからの更新・再開・Finalizerを無効化する。

## Write Scope

- `src/control-server/task-assignment/cancel-state-machine.ts`（Task状態別のCancel受付、CANCELING遷移、旧Execution無効化判定を既存Task state／Execution契約へ接続する新規境界だけ）
- `src/control-server/task-assignment/task-state-repository.ts`（上記Cancel境界を既存Transactionへ接続する最小変更だけ。新しい状態、Schema／Migration、Remote操作は追加しない）
- `tests/unit/awop-07-11-c0-cancel-state-machine.test.ts`（状態別Cancel、権限、DONE拒否、旧Execution拒否のUnitだけ）
- `tests/integration/awop-07-11-c0-cancel-state-machine.test.ts`（専用DBでTask／ExecutionのCancel遷移とstale更新拒否を検証するIntegrationだけ）

Cancel Reviewの差異判定、Snapshot比較、Remote PR／Branch操作、Cancel画面、再接続後の4 attempt整理、Protocol、Runner、既存の別Workflow、Schema／Migration、`package.json`、共有設定、他Ticket、Ticket status、README、`EXECUTION_ORDER.md`、mainは変更しない。既存の認証・認可とProject Contextを迂回せず、推測値や新しい公開Endpointを追加しない。

## 対象

- [x] Cancel権限と状態別開始条件を実装する
- [x] CANCELING遷移とExecution無効化を行う
- [x] 旧ExecutionのResult、Artifact、再開、Finalizerを拒否する
- [x] ClaimとLeaseを解放する条件を定義する

## 受け入れ条件

- [x] Cancel受付後に旧Executionの全更新とGit操作を拒否する
- [x] DONE TaskのCancelを拒否してRevert Requestを案内する
- [x] Cancel時に新差分・Test・Checkpointを作らない

## 検証

- [x] 状態別遷移・権限Unit Test

## Coordinator開始ゲート（2026-09-17）

- AWOP-07-08、AWOP-05-09、AWOP-06-06はすべて`DONE`として受入済みで、C0の先行依存を満たす。B-03承認済み境界に従い、C0はCancel状態機械と旧Execution無効化だけを扱う。
- 所有Repositoryは`awop-control-plane`。専用DB／認可／状態別否定系を含むValidationを行い、C1のSnapshot差異・Cancel Review、C2の認可競合・Offline race、UI、Remote操作、Schema／Migrationは追加しない。
- 親AWOP-07-11を`IN_PROGRESS`、C0を`READY`として初回Dispatch可能と判定した。C0受入後にC1、C1受入後にC2を再判定する。

## Coordinator回収記録（2026-09-17、attempt-01）

- Worker-2のattempt-01 ReportをRuntime Rootから確認し、`_collect AWOP-07-11-C0`で`REVIEW / completed`として回収した。変更PathはCancel状態機械、既存Task state repository接続、Unit／Integration Testの4個で、TicketのWrite Scopeに一致する。
- Report上は専用Unit 4/4、Control Plane test typecheck／compile、scoped lint、全体lint、DB validate、architecture boundary checker、`git diff --check`が成功した。
- 専用`awop_test` DB Integrationは未実施で、Prisma generateのunlink権限エラーによりfull typecheck／architecture npm commandも未取得である。未充足のDB Integration EvidenceがあるためC0は`IN_PROGRESS`を維持し、`_accept`／`_block`は実行しない。次回はlocal `awop_test` DBとIntegration opt-inで専用Integrationを再実行する。

## Coordinator再試行記録（2026-09-17、attempt-02/03）

- attempt-02とattempt-03のReportをRuntime Rootから確認し、各々`_collect AWOP-07-11-C0`を実行した。いずれもWorker Hostの`local-test-db`プロファイル検査でCodex開始前に停止し、`changed_paths`は空、製品差分とValidation Evidenceはない。
- これはWorker Hostの再試行可能な実行条件であり、Ticketの外部前提Blockerではない。C0は`IN_PROGRESS`を維持し、`_block`は実行しない。Coordinator環境では秘密値を出力せずloopbackの`awop_test`接続を確認し、Integration fixtureの外部キー不足を再現したため、fixture修正を`_request-changes`で依頼した。
- 修正依頼後、`none`／`control-plane`でWorker-1のattempt-04へ再Dispatch済みである。C0の専用DB Integrationと受入確認が完了するまで、C1／C2は開始しない。

## Coordinator回収記録（2026-09-17、attempt-04）

- Worker-1のattempt-04 ReportをRuntime Rootから確認し、`_collect AWOP-07-11-C0`で`REVIEW / partial`として回収した。変更はIntegration Fixtureへの`MEMBER` Project Roleと`ACTIVE` Membership追加、およびcleanup追加の1 Pathだけで、C0のTest Write Scope内にある。
- Worker ReportではControl Plane test typecheck／compile、Unit 4/4、対象Lint、`git diff --check`が成功した。Worker Hostでは専用`awop_test` Integrationが環境不足で2件skipだったため、Coordinator側で接続を組み立てて実行した。
- Coordinator実行ではCancel assertionまで到達したが、cleanupの`task_state_history_project_id_execution_id_fkey`違反を確認した。これはテストFixtureの削除順序の問題で、製品／Schema変更ではないため、`_request-changes`で履歴をExecutionより先に削除する修正を依頼した。C0は`IN_PROGRESS`を維持し、attempt-05へ再Dispatch済みである。

## Coordinator回収記録（2026-09-17、attempt-05）

- Worker-1のattempt-05 ReportをRuntime Rootから確認し、`_collect AWOP-07-11-C0`で`REVIEW / partial`として回収した。Integration Fixtureのcleanup削除順序を修正し、Worker側の型検査、Compile、Unit 4/4、対象Lint、差分検査は成功した。
- Coordinator側で専用`awop_test` Integrationを実行した結果、2ケースはskipされず、Cancel遷移・旧Execution無効化とDONE拒否を検証できた。ただしstale更新の拒否理由が既存`evaluateExecutionValidity`の`CLAIM_INVALID`となり、Testの期待値に含まれず失敗した。
- `execution-management.ts`はC0のWrite Scope外で既存契約を変更せず、Integrationの期待値を`CLAIM_INVALID`へ合わせる修正を`_request-changes`で依頼した。C0は`IN_PROGRESS`を維持し、attempt-06へ再Dispatch済みである。

## Coordinator回収記録（2026-09-17、attempt-06）

- Worker-1のattempt-06 ReportをRuntime Rootから確認し、`_collect AWOP-07-11-C0`で`REVIEW / partial`として回収した。Integrationのstale更新期待値修正、型検査、Compile、Unit 4/4、対象Lint、差分検査は成功した。
- Worker Hostでは専用DBの到達不可によりIntegration setupが失敗したが、Coordinator環境の同一C0 Snapshotでは専用`awop_test` Integration 2/2とcleanupが成功済みである。製品／Schema／設定差分はない。
- Toolingの受入条件を満たすため、Coordinator側で完了済みのDB Evidenceを前提に最終Scope／静的再確認だけを行うretryを依頼し、C0は`IN_PROGRESS`を維持する。C1／C2はC0受入後まで開始しない。

## Coordinator受入記録（2026-09-17）

- attempt-07の`completed` ReportをRuntime Rootから確認し、`_collect AWOP-07-11-C0`後に実差分をGroup Branchへ統合した。変更はTicketの4 Pathだけで、Commitは`64e8a0d`である。既存のPROP差分、Schema／Migration、共有設定、mainは含めていない。
- 状態別Cancel受付とRequester／Assignee権限、CANCELING遷移、旧Executionの無効化、Result／Artifact／Resume／Finalizer／Gitのstale操作拒否、Claim／Lease解放、DONE時のRevert Request案内をUnit 4/4と専用`awop_test` DB Integration 2/2（skipなし、cleanup完了）で確認した。Cancel処理は新しい差分・Test結果・Checkpointを作らない実装境界であることも差分と永続化結果から確認した。
- `npm run typecheck`、`npm run lint`（既存warning 2件のみ）、`npm run check:architecture`、`npm run db:validate`、`git diff --check`を確認し、C0の対象と受入条件を満たしたため`_accept AWOP-07-11-C0`を実行して`DONE`へ更新した。
