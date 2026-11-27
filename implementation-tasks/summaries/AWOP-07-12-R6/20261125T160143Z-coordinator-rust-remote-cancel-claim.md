# AWOP-07-12-R6 Rust 版の取消コマンド受取

- 担当 Coordinator
- 実行結果 ローカル検証済み
- 対象リポジトリ control-plane
- 更新日時 2026-11-25T16:01:43Z

## 実行結果

既存の Remote Cancel handoff を登録済み Runner が取得する経路を移植した。受領時に有効な端末・セッションと担当者を検査し、Task、Cancel Review、Verification Snapshot、Change Reservation を照合する。PR のクローズを示す Evidence がある場合に、後続の枝削除コマンドを取得できる。

## 変更箇所

- `crates/awop-control-plane/src/runner_remote_cancel_claim.rs`
- `crates/awop-control-plane/src/runner_session.rs`
- `crates/awop-control-plane/src/main.rs`
- `crates/awop-control-plane/tests/browser_auth_http.rs`
- `README.md`

## 検証

- 隔離 PostgreSQL の HTTP 試験で古いセッション、担当者の不一致、同時請求、期限後の再取得、クローズ Evidence が揃うまでの枝削除保留を確認した。
- `cargo fmt`、`cargo clippy --workspace --all-targets --locked --offline -- -D warnings`、`cargo test --workspace --locked --offline`、Linux x86_64 ビルドが成功した。公開契約の97操作中55操作がプレビュー実装済み。

## 残作業

保存済み handoff の結果受付、取消完了時の予約解放、統合済み Revert の再確認。実 Runner と Git プロバイダーを使った試験はローカル受入の範囲外。
