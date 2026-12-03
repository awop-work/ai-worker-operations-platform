# AWOP-07-12-C0: PR Close・Remote Branch削除Orchestration

- 状態：DONE
- 優先度：P0
- 見積もり：5人日
- 対応要件：[07 競合、範囲変更、Human Gate](../../../requirements/07-conflict-and-gates.md) 節12.5
- 対応AC：AC-18
- 親チケット：AWOP-07-12
- 依存：AWOP-07-11、IP-04のFinalizerとGit内容照合

## Write Scope

- `src/control-server/workflow/finalizer/`（既存のIP-04 Finalizer Command／Result契約へ、PR CloseとTask専用Remote Branch削除のCommand選択、安全な入力固定、Reservation保持を接続する最小変更だけ）
- `tests/integration/awop-07-12-c0-remote-close-delete-orchestration.test.ts`（Mock FinalizerへのCommand内容、Operation ID／Snapshot／Remote ref、確認前のReservation保持を検証する最小Integration Test）
- `implementation-tasks/summaries/tickets/07-conflict-and-gates/AWOP-07-12-C0/`（担当Workerが本Ticket用に新規作成するSummaryだけ）

Git／GitHub CLI process、Remote操作の実行本体、Schema／Migration、Revert、stale障害試験、UI、IP-07への実装複製、無関係な既存Test、Ticket statusは変更しない。追加Pathが必要な場合は実装を広げず、必要範囲と理由を`partial` ReportでCoordinatorへ返す。

## 目的

Cancel Reviewでキャンセルを選択した未統合Taskについて、FinalizerへPR CloseとTask専用Remote Branch削除を依頼し、実状態確認までCANCELINGを維持する。

## 対象

- [x] open PR Close Commandを発行する
- [x] Task専用Remote Branch削除Commandを発行する
- [x] Operation ID、Snapshot、Remote refを固定する
- [x] Remote確認までReservationを維持する

## 受け入れ条件

- [x] Remote操作をFinalizerだけへ依頼する
- [x] PR Close／Branch削除確認前にCANCELEDへ進めない
- [x] Git操作実装をIP-07へ複製しない

## 検証

- [x] Mock Finalizer Integration Test

## Coordinator開始ゲート（2026-09-17）

- 親AWOP-07-12の先行依存AWOP-07-11と、IP-04の検証Snapshot／Finalizer契約AWOP-04-08、AWOP-04-09、AWOP-04-10を`DONE`として確認した。B-05 Revision 1のCommit→Push→Draft PR順序、Operation ID、Snapshot照合、結果不明時のReconcile契約も利用可能である。
- 所有Repositoryは`awop-control-plane`、Integration targetは`main`、Group Branchは`coordination/awop-07-12-parent-20260917`である。変更はFinalizer Commandの選択・安全な入力固定・Reservation保持境界とMock Integration Testに限定する。
- Git／GitHub CLI process、Remote操作、Branch／PRの実削除、Revert、Schema／Migration、UI、IP-07への実装複製、C1／C2のstale・通知喪失試験は実装しない。C0を`READY`へ昇格後、`none`／`control-plane`でDispatchする。

## Coordinator受入記録（2026-09-17）

- Reportを確認して`_collect AWOP-07-12-C0`を実行した。変更はWrite Scope内の`src/control-server/workflow/finalizer/index.ts`、`src/control-server/workflow/finalizer/remote-close-delete-orchestration.ts`、専用Integration Testだけであり、共有Runtimeの他Ticket差分は取り込んでいない。
- `coordination/awop-07-12-parent-20260917`へAWOP-07-11受入済み依存と最新Control Plane main `f3887f0`を統合し、C0 Commit `0e4933e`を作成した。C0はSnapshot検証後にPR Close→Task専用Remote Branch削除をFinalizer Portへ順序付きで依頼し、Operation ID／Snapshot ID／Remote refをCommandへ固定し、Remote確認までは`CANCELING`とReservation保持を返す。Git／GitHub実行とReservation解放は実装していない。
- 専用Group BranchでC0 Mock Finalizer Integration 2/2、`npm run typecheck:control-plane-tests`、変更PathのESLint、`npm run check:architecture`、`git diff --check`を再確認して成功した。Worker環境ではarchitecture checkがPrisma generateの`EPERM`で未完了だったが、専用Branch上の再実行で解消した。
