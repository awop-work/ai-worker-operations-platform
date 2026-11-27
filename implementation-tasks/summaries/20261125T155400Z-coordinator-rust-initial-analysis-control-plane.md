# Control Plane Rust 初期解析のローカル検証

- 担当 Coordinator
- 実行結果 ローカル検証済み
- 対象リポジトリ control-plane
- 更新日時 2026-11-25T15:54:00Z

## 実行結果

Runner の初期解析コマンド受取、進捗報告、結果と Draft の受領を追加した。既存の登録予約から実行権限と接続状態を確認してコマンドを保存する常駐処理を、隔離 DB 用プレビューで起動できる。Draft 確定までを含め、公開契約の97操作中54操作がプレビュー実装済み。

## 変更箇所

- `crates/awop-control-plane/src/runner_initial_analysis_claim.rs`
- `crates/awop-control-plane/src/runner_initial_analysis_progress.rs`
- `crates/awop-control-plane/src/runner_initial_analysis_messages.rs`
- `crates/awop-control-plane/src/runner_initial_analysis_draft.rs`
- `crates/awop-control-plane/src/automatic_analysis.rs`
- `crates/awop-control-plane/src/main.rs`
- `crates/awop-control-plane/tests/browser_auth_http.rs`

## 検証

- 合成 PostgreSQL で一時停止中の Runner、古い接続、Repository 許可取消、同時報告、報告の順序と再送を確認した。旧 Runner が照合する JSON の項目順と SHA-256 を維持した。
- Draft の同時受領で履歴と監査が一件ずつ保存され、変更のある再送が拒否されることを確認した。確定時の Map の更新は AWOP-08-04-C1 の確認記録に記載した。
- 自動予約は手動停止、期限外 Heartbeat、管理権限の失効中に残る。条件が揃った同時実行で一件だけコマンドを保存し、過去の委譲に失敗した予約から二件目のコマンドを作らない。
- 固定 Protocol `529b0604741e1a0a2aecc2216fad9d601eb772d6` の `cargo fmt`、`cargo clippy`、`cargo test --workspace --locked --offline`、ローカルプロセスの起動・停止、Linux x86_64 ビルドと SHA-256 照合が成功した。

## 残作業

Browser の手動解析・再解析経路、Runner からの通常 Heartbeat と CLI 状態報告の受付、常駐処理全体の起動管理。実 Web・Runner との接続試験はローカル受入の範囲外。
