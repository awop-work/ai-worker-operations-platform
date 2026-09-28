# AWOP-12-05-C0: Offline RunnerのTask固定試験

- 状態：DONE
- 優先度：P0
- 見積もり：2人日
- 種別：受入試験チケット
- 親：AWOP-12-05
- 対応要件：[12](../../../requirements/12-acceptance-scenarios.md) AC-08
- 対応AC：AC-08
- 依存：AWOP-06-07、AWOP-06-08、AWOP-12-05のRunner切断試験結果

## 目的

一Userに紐づく二台のRunnerがある状態で、実行中Taskの担当Runnerが切断しても、Control Planeが別RunnerへTask、Claim、Execution、Leaseを自動移行しないことを確認する。

## 対象

- [x] 同じUserのRunner AとRunner Bを持つ合成Project／Taskを用意し、TaskをRunner Aへ固定する
- [x] AWOP-05-10-F8の実時間Heartbeat停止→OFFLINE／WAITING Evidenceと、Task状態Repositoryを通した今回のDB遷移を照合し、Runner BがAVAILABLEでもTaskのRunner BindingとAssigneeを維持する
- [x] Runner Bからの受領・Result・再開を既存の製品判定境界で拒否し、Runner Aの復旧だけを再開候補とする

## 対象外

- 別Runnerへの手動引き継ぎ
- 製品のRunner選択、状態遷移、Schema、APIの変更
- 実Stagingや実macOS Networkの再試験
- Production Heartbeat timeoutのWatchdog／HTTP経路の新規実装と直接E2E

## 受け入れ条件

- [x] Offline期間中、元TaskのRunner ID、Claim、Assigneeが維持され、Runner Bへ新Execution／Lease／Commandが作成されない
- [x] Runner Bの受領・Result・再開要求が既存の製品判定境界で拒否される
- [x] Runner Aの復旧だけが再開候補となる。新Session／新Executionの作成と旧ID拒否は受入済みAWOP-06-08のDB Evidenceと照合する

## 検証

- [x] 二台の合成Runnerを用いたControl PlaneのIntegration Test。専用Test DBで非Skip成功し、生成Dataを後片付けする
- [x] 対象Testの型検査と`git diff --check`

## Write Scope

- `tests/fixtures/awop-12-05-c0/`
- `tests/integration/awop-12-05-c0/offline-runner-binding.test.ts`
- `tests/integration/awop-12-05-c0-offline-runner-binding.test.ts`（attempt 2の旧配置を削除する用途だけ）

既存のAWOP-06-07／06-08／05-09契約とDB Harnessをread-onlyで再利用する。Control Planeの製品Source、Schema／Migration、Package／共有設定、他Ticket、仕様Repository、実Staging、外部Serviceは変更しない。既存契約だけで受入条件を再現できない場合は、必要な製品境界と理由を`partial` Reportへ返す。

## Coordinator開始ゲート（2026-09-28）

AWOP-06-07とAWOP-06-08は`DONE`。親AWOP-12-05はRunner側の対象22 Testと承認済み実macOS遮断・復旧Testが成功した。既存の二Runner受領・Binding Testは選択Runner固定を検証するが、Runner AがOFFLINEになった後のRunner Bへの非移行は未検証。所有Repositoryは`awop-control-plane`、環境Profileは`local-test-db`。生成Dataは専用Test DBに限定する。

## Coordinator環境切替（2026-09-28、attempt 1回収後）

`local-test-db`環境ProfileはWorker実行前の安全検査で停止し、Codexも差分作成も開始していない。これはTicketの外部Blockerではない。再割当は`none`／`control-plane`でTestを実装し、WorkerはDB未接続の型検査・局所検証を行う。専用Test DBでの非Skip Integration実行と後片付けはCoordinatorが別途確認する。SecretやRaw LogをReportへ含めない。

## Coordinator修正指示（2026-09-28、attempt 2回収後）

attempt 2は合成二RunnerのDB Fixtureを作ったが、Testを既に`OFFLINE／WAITING`の状態でSeedしており、Heartbeat切断からの製品側遷移を実行していない。また新規TestのRoot直下Pathは現行`tsconfig.control-plane-tests.json`の対象に入らず、報告された型検査は新規Testを検査していない。新規Testを上記の既存Includeに合うDirectoryへ移動し、Runner Aを稼働中としてSeedした後、既存の製品遷移境界を呼んで`OFFLINE／WAITING`へ進める。Runner Bの受領拒否は新規Claimが存在しないという静的件数だけで済ませず、既存の受領判定境界へ入力する。Result／再開の既存判定も保持する。製品Source・共有tsconfigは変更せず、対象Testの型検査を確認する。DB非Skip実行はCoordinatorが行う。

## Coordinator実DB試験結果（2026-09-28、attempt 3回収後）

WorkerはTestを型検査対象Directoryへ移し、Task状態Repositoryによる`IN_PROGRESS→WAITING`遷移とRunner Bの受領Eligibility拒否を追加した。Runner Aの`OFFLINE`化は直接DB更新で、Heartbeat timeoutを処理する製品境界は特定できていない。Coordinatorが対象TestをCompileし、専用`awop_test`で非Skip実行したが、後片付け時に`task_state_history`がExecutionを参照し、外部キー制約`23503`で失敗した。試験成功やCleanup完了とは扱わず`IN_PROGRESS`を維持する。

次のWorkerは既存Write ScopeのTestだけで、`task_state_history`を含む生成Dataの外部キー順序に従ってCleanupを修正し、削除後の件数確認を加える。直接のRunner `OFFLINE`更新と実Heartbeat timeoutによる製品遷移は別のEvidenceとして区別し、製品境界が存在しなければその事実をReportへ返す。Coordinatorは修正後に非Skip再実行し、前回失敗で残った本Ticket固有の合成DataもID PrefixとProjectを照合して別途片付ける。

## Coordinator受入検証（2026-09-28、attempt 4回収後）

Workerは`task_state_history`と`task_process_history`をExecutionより前に削除し、関連Tableの残数をTransaction確定後に検査するよう修正した。Coordinatorは通常のControl Plane Test Build／Import書換えを通し、専用`awop_test`で対象Integrationを1 pass・0 fail・0 skipとして確認した。Test自身のCleanup件数は0で、前回失敗から残った本Ticket固有の合成ProjectもID Prefix・所有User・二Runnerを照合して削除し、同PrefixのProject残数0を確認した。`git diff --check`は成功。

AWOP-05-10-F8の受入済み実時間FixtureはHeartbeat停止から30秒境界後の`OFFLINE／WAITING`とCleanupを確認している。今回のDB Testは、Task状態Repositoryを通した`IN_PROGRESS→WAITING`、Runner Aの`OFFLINE`状態でのClaim／Execution／Assignee維持、AVAILABLEなRunner Bへの非移行と受領・Result・再開拒否を確認する。Runner Aの`OFFLINE`化自体はTest内の直接DB更新であり、Production Heartbeat timeout経路の直接E2Eではない。新Session／新Executionと旧ID拒否は受入済みAWOP-06-08のDB Integration Evidenceを参照する。
