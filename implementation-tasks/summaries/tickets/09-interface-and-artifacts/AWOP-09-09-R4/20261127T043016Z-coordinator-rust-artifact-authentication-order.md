# AWOP-09-09-R4 Runner 添付受信の認証順

- Worker: `coordinator`
- Attempt: 手動記録
- Outcome: `completed`
- Execution Repository: `control-plane`
- Updated At: 2026-11-27T04:30:16Z

固定旧版の `/api/runner/v1/messages` は形式検査、Runner 認証、ペイロードダイジェストの順に検査する。Rust の添付受信だけはダイジェストを先に検査していた。共通の認証とダイジェスト照合を同じ順で通し、添付のステージングと保存の間では従来どおり現在の権限を照合する。

- 無効な認証と不一致のダイジェストを含む要求は、修正前400、修正後401。
- 有効な認証と不一致のダイジェストでは従来どおり400。形式・ダイジェスト・配置に失敗した入力でステージングや保存へ進まない。
- migration 79件を適用した空 DB の HTTP 通し試験が通過。

変更は `crates/awop-control-plane/src/{runner_task_liveness,runner_artifact_ingress}.rs` と `crates/awop-control-plane/tests/browser_auth_http.rs`。Runner メッセージ全体では、Workflow 結果に関する旧版照合を続ける。
