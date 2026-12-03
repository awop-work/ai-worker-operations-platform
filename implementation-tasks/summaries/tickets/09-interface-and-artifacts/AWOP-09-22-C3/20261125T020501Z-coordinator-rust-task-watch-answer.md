# AWOP-09-22-C3 Rust 版タスク監視と判断回答

- 実行担当は Coordinator。2026-11-25 UTC に `awop-runner` の作業ツリーへ反映した。
- `crates/awop-runner/src/runtime/{task_decision_cli,task_terminal,status}.rs` で、旧版が使う Task 一覧 API の権限確認後に監視通知を配信し、ターミナルから番号で回答できるようにした。監視と通常コマンドは別の接続で処理する。
- 判断回答は `crates/awop-runner/src/workflow/coordinator.rs` の永続 Journal を使う。同一操作の結果を再利用し、回答後も再開は別操作とする。合成 HTTPS ポートと旧状態ファイルを使い、回答が一度だけ送信され、同じ操作 ID の再実行で再送されないことを確認した。
- 監視の合成 Unix ソケット、旧保存形式、別実行の通知・別操作 ID の拒否を検証した。実タスク実行を担う常駐ホストとの結合は未受入。
