# AWOP-05-10-R35 実行Summary

- Worker: Coordinator
- Attempt: Rust準備通知の公開HTTP受入
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-12-06T19:51:39Z

## 実行結果

Control Plane `7712161` を基準とする作業ツリーで、Runnerの準備通知を受信し、照合に使ったDevice資格とSession、Runner・Project Binding・Grantの版、照合時刻を対象のRepository Grantに保存する変更を受け入れた。Runnerの一般受領状態とGrantの通常の版は更新しない。

## 変更Path

- `crates/awop-control-plane/src/runner_availability_device.rs`
- `crates/awop-control-plane/src/runner_session.rs`
- `crates/awop-control-plane/tests/browser_auth_http.rs`
- `prisma/migrations/20261206010000_runner_request_preparation/migration.sql`
- `prisma/models/runner.prisma`

## 検証

- 一時的な専用PostgreSQLにマイグレーション81件を適用し、`cargo test -p awop-control-plane --test browser_auth_http --locked --offline session_http_matches_cookie_csrf_and_persisted_transition -- --exact --ignored --test-threads=1` が1件成功、失敗・skipなし。
- 正常通知の6項目と通常受領状態の維持を確認した。手動停止、旧Session、別Grant、取消しの後処理が未完了の場合に拒否し、保存済みの証拠を保持した。一時DBと専用ロールを終了時に削除した。
- `npm run db:validate`、`npm run db:generate`、`cargo fmt --all -- --check`、`git diff --check` が成功した。Prisma Clientは隔離作業ツリーに生成した。Worker報告の入力試験4件とオフライン型検査も成功した。[Worker実行記録](20261206T194115Z-slot-1-attempt-04.md)

## Findings

- 初期解析の変更を統合した試験では、準備証拠のないPAUSED RunnerからのClaimが従来の503から200に変わる回帰が見つかった。受信・保存の受け入れ試験はその統合前の差分で成功している。[初期解析の正式Ticket](../../../../09-interface-and-artifacts/tickets/AWOP-09-19-C27-initial-analysis-control-delivery.md)

## Follow-up

- 初期解析の回帰を修正し、準備通知を送ったRunnerで受領・進捗・結果を公開HTTPから試験する。依頼会話での利用と実Stagingへの反映は未確認。
