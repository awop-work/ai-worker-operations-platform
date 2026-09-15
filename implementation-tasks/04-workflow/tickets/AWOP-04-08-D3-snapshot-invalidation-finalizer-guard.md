# AWOP-04-08-D3: Snapshot無効化とFinalizer Guard

- 状態：DONE
- 優先度：P0
- 見積もり：4人日
- 対応要件：`requirements/04-workflow.md` 7.6〜7.7、7.9
- 対応AC：AC-13、AC-14
- 親チケット：AWOP-04-08
- 依存：AWOP-04-08-D0、AWOP-04-08-D1、AWOP-04-08-D2
- 所有Repository：`awop-control-plane`

## Write Scope

- `src/control-server/workflow/verification-snapshot/`（D3のfreshness判定、無効化判定、Finalizer開始前Guard。D0〜D2の確定Contractの意味は変えない）
- `src/control-server/persistence/verification-snapshot-repository.ts`（既存Snapshotを`INVALIDATED`へ遷移させる最小Repository操作。Schema／Migrationは変更しない）
- `tsconfig.control-plane-tests.json`（D3 Integration TestをTest Typecheck／Compiled targetへ含める）
- `tests/unit/awop-04-08-d3-snapshot-invalidation-finalizer-guard.test.ts`
- `tests/integration/awop-04-08-d3-snapshot-invalidation-finalizer-guard.test.ts`（専用Test DBで無効化の永続化と読取拒否を確認）

上記Pathだけを変更する。Local RunnerのGit／Worktree操作、Commit／Push／PR、Map更新、Schema／Migration、他TicketのFinalizer機能は含めない。stale Snapshotの拒否後に外部書込みCommandが作られないことをWorkflow境界で検証する。

## 目的

Code、Contract、Verified Impact変更でSnapshotを無効化し、stale SnapshotからFinalizerを開始できないようにする。

## 対象

- [x] Code変更時に合格を無効化する
- [x] Contract／Verified Impact差替え時に無効化する
- [x] Finalizer開始前にSnapshot有効性と内容一致を検査する
- [x] stale Snapshot否定Testを追加する

## 受け入れ条件

- [x] いずれかの入力変更で再検証を要求する
- [x] Finalizerが異なる内容を操作できない
- [x] stale Snapshotから外部書込みへ進めない

## 検証

- [x] 検証後変更、Contract／Impact差替え否定Test
- [x] 専用DB／Workflow Integration Test

## Coordinator開始確認（2026-09-16）

D0、D1、D2は受入済み。D1の既存Schemaは`ACTIVE`／`INVALIDATED`状態を許容し、Repository読取は無効化済みSnapshotを返さないため、MigrationなしでD3の永続無効化を実装できる。Snapshot・前Finalizer Gateの所有先は`awop-control-plane`。Code Digest、Contract Version、Verified Impact Versionの差替えとstale SnapshotのFinalizer開始拒否を専用Unit／DB Integrationで確認する。Git／Worktree処理は領域05、Commit機能は後続Ticketの範囲とし、D3の依存・Write Scope・Gateを確認してREADYへ進める。

AWOP-04-08-D3を2026-09-16にREADY化し、worker-1へ`none`／`control-plane`でDispatchした（attempt-01）。

attempt-01はpartialで回収。WorkerのDB Integration TestはDB opt-in未設定でskipだった。Coordinatorが専用`awop_test`で実行したところ、テストが作成したACTIVE Snapshotの初回`repository.read`で`VERIFICATION_SNAPSHOT_REPOSITORY_INVARIANT_VIOLATION`となり、無効化のassertionに到達しなかった。D1と同等の有効なSnapshot fixtureで永続化、読取、無効化、読取拒否、冪等再実行を検証できるよう修正し、同じTicketをretryする。Ticketは`IN_PROGRESS`を維持する。

attempt-02を2026-09-16にworker-1へ`none`／`control-plane`でDispatchした。DB Integration Testの有効なSnapshot fixture修正と、Test Typecheck／Compiled targetの再検証を依頼した。

attempt-02をpartialで回収。修正後、Coordinatorの専用`awop_test` IntegrationではSnapshot作成・ACTIVE読取の後、`repository.invalidate`が`VERIFICATION_SNAPSHOT_REPOSITORY_UNAVAILABLE`で失敗した。Prisma `updateMany`の`where`に`findUnique`用の複合キーを渡していることを独立確認した。Project IDとSnapshot IDを直接指定するProject-scoped条件へ直し、専用DBで無効化から冪等再実行まで再検証する。Ticketは`IN_PROGRESS`を維持する。

attempt-03を2026-09-16にworker-1へ`none`／`control-plane`でDispatchした。Prisma `updateMany`条件の修正とD3の専用DB統合検証を依頼した。

attempt-03をpartialで回収。Worker報告の型検査、Compiled build、関連Unit 24件、Lint、DB schema validationは成功。Coordinatorが差分とACを照合し、修正後のCompiled D3 DB Integrationを専用`awop_test`で実行して1件成功した。ACTIVE Snapshotの永続化・無効化後の読取拒否・version更新・冪等再実行を確認。Prisma `updateMany`はProject IDとSnapshot IDを直接条件に使い、Finalizer Guardのstale拒否はCommand factory未実行をUnitで確認した。実装・必須検証の未解決項目はない。

attempt-04をcompletedで回収。WorkerによるTypecheck、Compiled build、D0〜D3関連Unit 24件、Lint、差分チェックが成功し、変更Pathはなかった。Coordinatorの専用`awop_test` Integration結果と実差分・全ACを照合してAWOP-04-08-D3を受入。
