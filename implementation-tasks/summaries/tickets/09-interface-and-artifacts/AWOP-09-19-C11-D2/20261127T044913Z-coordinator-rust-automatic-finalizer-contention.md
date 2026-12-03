# AWOP-09-19-C11-D2 自動 Finalizer 受付の一時競合を再試行

- Worker: `coordinator`
- Attempt: 手動記録
- Outcome: `completed`
- Execution Repository: `control-plane`
- Updated At: 2026-11-27T04:49:13Z

## 実行結果

Runner が自動 Finalizer を要求したとき、Controller のロックが一時的に使用中ならトランザクションを開き直して短時間で再試行する。DB の直列化異常とデッドロックが保留結果の照合から返る場合も、同じ再試行を使う。各回で現在の認証、実行、検証 Snapshot、設定と保存済みの指示を確認する。

## 変更Path

- `crates/awop-control-plane/src/runner_finalizer_automatic.rs`
- `crates/awop-control-plane/src/runner_finalizer_automatic_test.rs`
- `crates/awop-control-plane/src/runner_task_liveness.rs`
- `crates/awop-control-plane/src/runner_workflow_finalizer_recovery.rs`

## 検証

- 合成 PostgreSQL の HTTP 試験で Controller のロックを一時的に保持した。修正前は `FINALIZER_AUTOMATIC_UNAVAILABLE`、修正後はロックが解放された後に保留証跡の照合へ進み、保留のないデータから指示や監査を追加しなかった。
- 自動設定 OFF の応答と、設定 ON で危険な Push／Draft PR 入力が保存されないことを再確認した。Rust 139件、専用 PostgreSQL 15件、ライブラリ Clippy と整形検査が成功。

## Findings

今回の一時競合試験には保留証跡のない Snapshot を使った。実 Git と実 Runner の連携および、最新ソースでのすべての設定組合せの照合は残る。[保留証跡のある既存データでの検証](20261126T071820Z-coordinator-rust-finalizer-continuation.md)
