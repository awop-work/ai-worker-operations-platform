# AWOP-09-19-C11-D2 自動 Commit 無効時の作業ツリー検査

- Worker: `coordinator`
- Attempt: 手動記録
- Outcome: `completed`
- Execution Repository: `control-plane`
- Updated At: 2026-11-27T05:39:18Z

## 実行結果

固定旧版は自動 Commit の設定が無効でも、応答を確定する前に作業ツリーの入力を検査する。Rust 版も作業ツリーの必須項目、ブランチの一致、指定された場合のコマンド種別・版を確認するようにした。不正入力は `503 / FINALIZER_AUTOMATIC_UNAVAILABLE`、条件を満たす無効設定は `DISABLED` を返す。[対象 Ticket](../../../../09-interface-and-artifacts/tickets/AWOP-09-19-C11-D2-control-plane-finalizer.md)

## 変更Path

- `crates/awop-control-plane/src/runner_finalizer_automatic.rs`
- `crates/awop-control-plane/src/runner_finalizer_automatic_test.rs`

## 検証

- 修正前の空の作業ツリーに対する `200 / DISABLED` を隔離 PostgreSQL で再現。修正後は空の作業ツリー、異なるブランチ、不正な種別・版を拒否し、指示・監査・Task 状態に変更がないことを確認した。
- 隔離 PostgreSQL 17件。正常な Commit → Push → Draft PR と再送を含む。
