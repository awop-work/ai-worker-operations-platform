# AWOP-09-19-C11-D2 旧Finalizerの再取得

- Worker: Coordinator
- Attempt: 旧Control Planeの割当と結果保存を実DBで検証
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-12-05T12:14:57Z

## 実行結果

同じRunnerが同じ復元世代で再接続した場合、旧Control Planeは期限切れのFinalizer割当を新セッションへ再割当した。対象Executionは旧セッションのままで、検証Snapshotは有効だった。再取得前の停止結果はセッション不一致で拒否した。再取得後は新セッションの `SAFE_STOPPED` を受理し、同じ割当の行に終了結果を保存した。Taskは `REVIEW`、内部状態は `REVIEWING` のままだった。

## 変更Path

- 製品コードの変更なし。

## 検証

- 既存のローカルPostgreSQLに、合成データ専用DBを用意した。RustのDBコマンドで80件のMigrationを適用し、現行の `crates/awop-control-plane/tests/fixtures/finalizer_ci.sql@7eee6cf4` を読み込んだ。
- 旧版 `26d9455` と同じ `src/control-server/persistence/runner-finalizer-command-queue.ts@10bb21f1`、`src/control-server/authorization/project-scope-runner.ts@4143662d` をNodeとPrismaで実行した。認証済みRunnerの情報だけを試験で渡し、Project Scopeの検査、再取得、結果保存には実装を使用した。旧版のHTTP認証はこの試験の対象外。
- 初回割当、再取得前の配送拒否、新セッションの再割当、結果保存を確認した。初回のセットアップで認証情報の形式とダイジェストが試験実装の要件を満たしていないことを確認し、合成データの設定を修正した。

## Findings

- 旧Runnerが通常の復旧で模擬Control Planeへ送った `SAFE_STOPPED` を、旧Control Planeが保存できる条件を実DBで確認した。Git操作の成功や実際の再実行は検証していない。[旧Runnerの再取得とファイルJournalの検証](../../../2026-12/05/20261205T115824Z-coordinator-finalizer-and-analysis-stop.md)

## Follow-up

- 同じ合成Fixtureから作った専用DBで、Rust HTTPルーターの割当応答と既存行を比較する。現行のExecution所有条件は維持する。
