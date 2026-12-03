# AWOP-08-04-C1 Rust 移植の確認記録

- 担当 Coordinator
- 実行結果 ローカル検証済み
- 対象リポジトリ control-plane
- 更新日時 2026-11-25T15:43:13Z

## 実行結果

Draft の提出と管理者による確定を Rust プレビューに追加した。確定時に Repository Code Graph と Initial Impact を保存し、対象外の Repository の Map と Evidence を引き継ぐ。Draft、Map Root、履歴、監査の変更は同じトランザクションで行う。

## 変更箇所

- `crates/awop-control-plane/src/baseline_draft_edit.rs`
- `crates/awop-control-plane/src/browser_baseline_draft.rs`
- `crates/awop-control-plane/src/baseline_map_publish.rs`
- `crates/awop-control-plane/src/baseline_impact_publish.rs`
- `crates/awop-control-plane/src/baseline_publish_digest.rs`
- `crates/awop-control-plane/tests/browser_auth_http.rs`
- `README.md`

## 検証

- 隔離 PostgreSQL 上の HTTP 試験で提出前の確定拒否、Admin 権限、同時確定、Code Graph の CALLS、Impact の IMPLEMENTS、別 Repository の Map と Evidence の引き継ぎを確認した。
- 固定 Protocol `529b0604741e1a0a2aecc2216fad9d601eb772d6` で `cargo fmt --all -- --check`、`cargo clippy --workspace --all-targets --locked --offline -- -D warnings`、`cargo test --workspace --locked --offline` が成功した。
- Linux x86_64 ビルドと SHA-256 検証が成功した。確定を反映した時点で97操作中51操作がプレビュー実装済み。

## 残作業

初期解析の予約、委譲、Runner から受領した Draft の保存は別の確認項目。実 Web・Runner との接続試験は今回のローカル受入の範囲外。
