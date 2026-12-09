# AWOP-09-19-C11-D1-R1 実行Summary

- Worker: Coordinator
- Attempt: 通常起動のFinalizer復旧通知と実DBの照合
- Outcome: partial
- Execution Repository: runner、control-plane、spec
- Updated At: 2026-12-07T06:44:44Z

## 実行結果

Runnerの通常起動はタスク実行ホストを持たず、停止済みCheckpointを照合する `SessionReceipt` の構築も省いていた。現行作業ツリーに、タスク受領を閉じたまま現在のSessionで停止済みCheckpointを照合する経路を追加した。切断前に完了したPushの観測は既存の読み取り処理を使う。

## 変更Path

- runnerの `crates/awop-runner/src/runtime.rs`
- specの `docs/migrations/rust/compatibility-matrix.md`

## 検証

- Protocol `c0fc610` のRunnerとControl PlaneをローカルHTTPSで接続し、80 Migrationを適用した隔離PostgreSQLで1件成功した。実際のRunnerが送った復旧要求本文を、認証付きのControl Plane Routerにそのまま渡した。リポジトリ紐付けとTask表示状態の応答には合成fixtureを使用した。
- 初回の `CONFIRM` は `RECORDED` となり、DB保存後に応答を破棄した。同じ要求バイト列の再送は `DUPLICATE` となり、Runnerが保存したIDは実DBの証拠IDと一致した。DBの証拠と監査は各1件で、旧命令は不変。Executionは1件のままだった。
- 実Gitの読み取りは4リクエスト、書き込みは0件。旧Checkpoint、Journal、Worktreeを保持した。試験専用PostgreSQLコンテナとメモリ領域は終了時に削除した。
- Runnerの既存チェックポイント、復旧、Heartbeatに関する5件が成功した。整形チェック、`git diff --check`、試験した `runtime.rs` と登録作業ツリーの一致を確認した。

## Findings

- 受領ホストの有無が停止済みCheckpointの照合にも影響していた。通常起動から照合を実行でき、Task Claimを組み立てる条件は引き続き実行ホストがある場合に限る。
- R1レビューの修正要否について、作業ツリーと配布版の差および実DB保存はJevで未確定。Coordinatorは現行ソースの起動経路と上記の試験結果を確認し、呼び出し漏れは修正済み、ローカルの再送と重複防止は確認済みと判断した。レビュー報告の差し戻しと、収集後に得た今回の実装検証は別の記録とする。[先行レビュー](../../../2026-12/07/20261207T060719Z-review-g2-finalizer-recovery-integrated-proof-slot-1-attempt-01.md)

## Follow-up

- 登録作業ツリーの修正を含むRunnerのCI、署名・公証済み配布物とStagingでの復旧確認。
- G1の一般Taskの受領、Lease照会、結果、取消し、再接続は別の受入条件。
