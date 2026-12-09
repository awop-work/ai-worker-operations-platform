# AWOP-05-10-R36 実行Summary

- Worker: Coordinator
- Attempt: 受付停止中に保存されたCLI依頼の再送
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-12-06T18:26:58Z

## 実行結果

Staging配布元 `7712161` の認証付きHTTPルートと専用PostgreSQLを使った。受付停止中のCLI依頼は `WAITING / RUNNER_PAUSED` を返し、依頼1件とメッセージ1件を保存した。既存の `RECONCILE` が受付可能を返した後、同じ本文と冪等キーで再送すると、元の依頼IDと操作IDを使って命令を1件作った。さらに再送すると保存済みの同じ命令が返り、Runnerの受領APIからその命令を確認した。

## 変更Path

- `crates/awop-control-plane/tests/browser_auth_http.rs`。既存の受付状態・認証付きHTTP試験に追加。検証時のGit blobは `3a4db12a73f577833b2849f11722c10f2d7163fc`。

## 検証

- `cargo fmt --all -- --check` と `git diff --check` が成功。
- `session_http_matches_cookie_csrf_and_persisted_transition` を、Migration 80件を適用した新しい専用DBで実行。再実行は成功1件、失敗・skip各0件。試験で作成したDBと一時ロールは削除した。

## Findings

- 既存のStaging記録には、読み取り専用のCLI依頼1件と `RUNNER_PAUSED` がある。ローカル試験では依頼とメッセージを重ねずに既存操作を再送できた。
- 初回は追加したFixture命令が後続の既存試験で先に取得され、試験全体が失敗した。追加した命令を試験内で受領・照合してからその命令だけを片付けるよう修正した。

## Follow-up

- 通常起動のRust Runnerが送る準備通知のControl Plane受信処理と、Stagingの既存依頼再開を検証する。今回の試験は、署名済みRunnerとStagingでの受付に代わるものではない。
