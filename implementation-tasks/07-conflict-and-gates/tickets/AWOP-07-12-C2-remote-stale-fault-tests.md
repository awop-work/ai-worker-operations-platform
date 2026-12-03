# AWOP-07-12-C2: Remote stale・通知喪失障害試験

- 状態：DONE
- 優先度：P0
- 見積もり：4人日
- 対応要件：[07 競合、範囲変更、Human Gate](../../../requirements/07-conflict-and-gates.md) 節12.5
- 対応AC：AC-18
- 親チケット：AWOP-07-12
- 依存：AWOP-07-12-C0、AWOP-07-12-C1

## Write Scope

- `src/control-server/workflow/finalizer/remote-cancel-result-reconcile.ts`（C0のClose／Task専用Remote Branch削除Resultについて、Operation ID・Snapshot・Remote refを検証し、成功・重複・stale・逆順・通知喪失・Remote更新・認証失効を無条件再実行なしでReconcile待ちへ分類する最小契約だけ）
- `src/control-server/workflow/finalizer/index.ts`（C2 Result Reconcile契約の公開Facadeへの最小Exportだけ）
- `tests/integration/awop-07-12-c2-remote-stale-fault-tests.test.ts`（C0 Resultのstale／逆順／重複／通知喪失／Remote更新／認証失効、late Push／PR／Merge、C1 Revert、Runner恒久喪失の既存契約をMockで接続して検証する専用障害Integration Testだけ）
- `tests/integration/awop-07-12-local-git-fixture.test.ts`（使い捨てlocal Git fixtureとMock Finalizerを接続し、C0のClose／Branch削除Commandがfixtureの対象ref・Snapshotへ固定されることだけを検証する専用Integration Test）
- `tests/unit/awop-07-12-remote-cancel-contracts.test.ts`（C0のRemote操作選択とC1のRevert終端条件を純粋な契約Unitとして検証する専用Unit Testだけ）
- `implementation-tasks/summaries/tickets/07-conflict-and-gates/AWOP-07-12-C2/`（担当Workerが本Ticket用に新規作成するSummaryだけ）

ProductのGit／GitHub CLI process、実Remote操作、外部サービス、Schema／Migration、Cancel Review永続化、UI、C0／C1の既存実装変更、AWOP-07-11の既存契約変更、Transport、直接base branch revert、無関係な既存Test、Ticket statusは変更しない。専用Test内では使い捨てlocal Git fixtureの初期化・commit・cleanupに限りGit processを実行し、Provider／Remoteへ接続しない。Runner恒久喪失はAWOP-07-11の中央側Recovery契約を再利用し、C2でRunnerやQueueを直接操作しない。追加Pathが必要な場合は実装を広げず、必要範囲と理由を`partial` ReportでCoordinatorへ返す。

## 目的

通知喪失、Remote更新、後発Merge、認証失効、Runner恒久喪失を再現し、stale ResultでCancel状態を進めない。

## 対象

- [x] stale／逆順／重複Resultを試験する
- [x] 結果通知喪失時にRemote実状態を確認する
- [x] Cancel後のlate Push／PR／Mergeを検出する
- [x] Runner恒久喪失時の中央終端を実装する
- [x] Mock Finalizerと使い捨てlocal Git fixtureでClose／Branch削除Commandの対象refを検証する
- [x] Remote操作の選択とRevert終端条件を純粋な契約Unitで検証する

## 受け入れ条件

- [x] 通知喪失時に同じRemote操作を無条件再実行しない
- [x] stale Resultで状態を進めない
- [x] Runnerが戻らなくてもQueueを無期限待機させない
- [x] local Git fixtureで確認した対象ref・Snapshotと一致しないCommandを受け入れない
- [x] Unit契約でも不一致・確認前の終端を許可しない

## 検証

- [x] Remote障害注入Test
- [x] Mock Finalizerとlocal Git fixtureのIntegration Test
- [x] Remote操作選択・終端条件のUnit Test

## Coordinator開始ゲート（2026-09-17）

- AWOP-07-12-C0とC1をCoordinator受入して`DONE`とし、C2の依存を解消した。AWOP-07-11のCancel／Runner恒久喪失Recovery契約と、最新mainのIP-04 Finalizer Commit／Push／Draft PR Result Reconcile契約を再確認した。
- 所有Repositoryは`awop-control-plane`、Integration targetは`main`、Canonical Group Branchは`coordination/awop-07-12-parent-20260917`である。C2はC0 Close／Branch削除ResultのReconcile境界と障害試験だけを追加し、既存のC0／C1契約とAWOP-07-11中央Recoveryを変更しない。
- ProductのGit／GitHub CLI process、実Remote操作、Schema／Migration、UI、Transport、直接base branch revertはScope外とする。専用Test内の使い捨てlocal Git fixtureだけを許可し、`none`／`control-plane`で同じGroup BranchへDispatchする。

## Coordinator受入記録（2026-09-17）

- attempt-01のReportを確認して`_collect AWOP-07-12-C2`を実行した。変更はWrite Scope内の`src/control-server/workflow/finalizer/index.ts`、`src/control-server/workflow/finalizer/remote-cancel-result-reconcile.ts`、専用障害Integration Testだけであり、他Workerの差分は取り込んでいない。
- C0のClose／Task専用Remote Branch削除ResultについてOperation ID、Snapshot、Remote refを検証し、stale／重複／逆順／通知喪失／Remote更新／認証失効をReconcile待ちへ分類する。通知喪失時の無条件再実行、stale Resultによる状態前進、CANCELEDへの直接遷移を禁止し、late Push／PR／MergeはRemote更新として保留する。
- AWOP-07-11の中央側Runner恒久喪失Recoveryを再利用し、Queue待機なし、旧Executionのstale／late Result拒否、Task Receipt禁止を専用Testで確認した。Git／Provider実行、Runner／Queue直接操作、C0／C1変更は行っていない。
- `coordination/awop-07-12-parent-20260917`へC2をCommit `19310f8`として統合した。C0／C1、AWOP-07-11依存、最新main `f3887f0`を含む同一Group BranchでC0／C1／C2専用Integration 15/15、C2専用7/7、`npm run typecheck:control-plane-tests`、全体tsc、対象ESLint、`npm run check:architecture`、`git diff --check`を成功確認した。C2の既存実装範囲は受入済みだが、親の必須検証「Mock Finalizerとlocal Git fixture」のEvidenceが未確認のため、親完了前の追加検証としてC2を再開する。

## Coordinator追加検証ゲート（2026-09-17）

- 親Ticketの検証欄に明記された「Mock Finalizerとlocal Git fixture」が既存のC0／C1／C2専用Testでは満たされていないことを確認した。既存の純粋な契約・Mock検証をDONEの根拠へ拡張せず、C2へ使い捨てlocal Git fixtureの初期化・commit・cleanupとMock Finalizerを接続する専用Testだけを追加する。
- `Product`のGit／GitHub CLI process、実Remote、Provider、Schema／Migration、UI、C0／C1／AWOP-07-11既存契約は変更しない。C2の再Dispatchは同じCanonical Group Branchで行い、fixture Testと既存C2障害Testの両方を最終Snapshotで再確認する。

## Coordinator追加検証ゲート（2026-09-17・Unit）

- attempt-02で親のIntegration Test Gateは満たしたが、親の検証欄に明記された「Remote操作の選択と終端条件のUnit Test」は未実施である。Integration TestをUnit Evidenceへ読み替えず、純粋なC0／C1契約を直接検証するUnit Testだけを追加する。
- Product実装、既存C0／C1／C2 Test、AWOP-07-11契約、実Remote、Schema／Migration、UIは変更しない。Unit Testの追加後、同じGroup Branchで全C0／C1／C2／fixture検証を再実行する。

## Coordinator再受入記録（2026-09-17）

- attempt-02のReportを確認して`_collect AWOP-07-12-C2`を実行した。`tests/integration/awop-07-12-local-git-fixture.test.ts`だけをWrite Scope内の追加差分として確認し、使い捨てlocal Git fixtureの対象branch ref・Snapshot一致、Snapshot不一致拒否、`CANCELING`／Reservation保持を検証した。専用fixture 2/2、既存C0 2/2、C2 7/7、型検査、対象Lint、差分検査を成功確認し、Group BranchへCommit `9858fdc`として統合した。
- attempt-03のReportを確認して`_collect AWOP-07-12-C2`を実行した。`tests/unit/awop-07-12-remote-cancel-contracts.test.ts`だけを追加差分として確認し、C0のClose→Branch削除選択・不正状態拒否と、C1の確認前Reservation保持・一致後終端を純粋なUnitで検証した。Unit／C0／C1／C2／fixture合計20/20、`npm run typecheck:control-plane-tests`、対象Lint、`git diff --check`を成功確認し、Group BranchへCommit `9b8aa25`として統合した。
- 既存C0／C1／C2実装、AWOP-07-11依存、最新main、fixture、Unitを含む最終Group Branchで`npm run check:architecture`、全体tsc、全体Testを再確認した。C2の対象・受入条件・検証欄をすべて完了として受入し、C2を`DONE`で確定する。全体TestのDB系skipは環境条件によるもので、C2の専用必須Testにはskipがない。
