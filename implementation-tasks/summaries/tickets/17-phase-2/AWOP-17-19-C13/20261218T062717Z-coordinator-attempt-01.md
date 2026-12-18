# AWOP-17-19-C13 作業中止試験での復元世代の切り替え

- Worker: `coordinator`
- Attempt: 手動記録／01
- Outcome: `completed`
- Execution Repository: `control-plane`
- Updated At: 2026-12-18T06:58:54Z

## 実行結果

[Control Plane #206](https://github.com/awop-work/awop-control-plane/pull/206) の `290e39008412` で中止試験の失敗を再現した。修正した `c2b7b3bd0515` では、現在の世代を切り替えるときに管理者台帳が参照するレコードを保持する。

## 変更Path

- `crates/awop-control-plane/src/cancel_repository_test.rs` の試験データの準備のみ。製品のSQL、外部キー、試験の合否判定は変更していない。

## 検証

- 専用PostgreSQL 16に全移行とCIと同じ初期データを適用した。修正前は世代番号の更新が外部キー違反で失敗した。
- 修正後はブラウザー認証の試験で作ったデータと中止試験用データを別のDBに用意した。CIで同時に実行する中止、実行枠、結果の保存などの7件がすべて通った。上限を超えた世代では中止を拒否し、作業状態を維持した。通常の世代へ戻した後も既存の判定が通った。
- `cargo fmt --all -- --check`、全ターゲットの `cargo check` と `cargo clippy`、`git diff --check` が通った。

## Findings

本体の `crates/awop-control-plane/src/restore.rs` は現在の世代を履歴に残して次の世代を追加する。旧試験だけが世代番号を書き換えていた。試験でも世代の選択をトランザクション内で切り替えるようにした。

## Follow-up

[中止試験を修正したコミットのCI](https://github.com/awop-work/awop-control-plane/actions/runs/50239972817) は中止試験を通過した。後続で判明した[自動修正用の一時DBの不足](../AWOP-17-10-C2/20261218T064709Z-coordinator-attempt-01.md)は別の変更で対応した。
