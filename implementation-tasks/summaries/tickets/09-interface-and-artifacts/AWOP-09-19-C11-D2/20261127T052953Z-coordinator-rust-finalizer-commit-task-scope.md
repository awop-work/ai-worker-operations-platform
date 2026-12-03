# AWOP-09-19-C11-D2 自動 Commit の Task 境界を照合

- Worker: `coordinator`
- Attempt: 手動記録
- Outcome: `completed`
- Execution Repository: `control-plane`
- Updated At: 2026-11-27T05:29:53Z

## 実行結果

固定旧版の `matchesTaskScope` と設定境界に合わせ、Runner が指定した現在の Contract と検証済み Impact の Project・Task を永続化済み Snapshot と突き合わせる。別 Task は `400`、正しい Task でも自動 Commit の入力に許可されていないフィールドがあれば `503` を返す。自動 Commit が無効でも入力の対象を照合する。[受入条件](../../../../09-interface-and-artifacts/tickets/AWOP-09-19-C11-D2-control-plane-finalizer.md)

## 変更Path

- `crates/awop-control-plane/src/runner_finalizer_automatic.rs`
- `crates/awop-control-plane/src/runner_finalizer_automatic_test.rs`

## 検証

- 隔離 PostgreSQL と HTTP の試験で、修正前に別 Task が `DISABLED` として受理されることを再現。修正後は、別 Task と未定義フィールドを拒否し、指示・監査・Task 状態の差分がないことを確認した。Commit、Push、Draft PR の正常系列と再送も通過。
- キャッシュ済み依存で Rust 単体試験139件、隔離 PostgreSQL 17件とライブラリ Clippy が通過。
