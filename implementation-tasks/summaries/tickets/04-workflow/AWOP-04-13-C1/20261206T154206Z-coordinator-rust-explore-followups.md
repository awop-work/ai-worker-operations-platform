# AWOP-04-13-C1 実行Summary

- Worker: Coordinator
- Attempt: 手動確認
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-12-06T15:42:06Z

## 実行結果

旧TypeScriptの探索後4分岐を、Rustの認証済みHTTP経路とPostgreSQLで照合した。配布元 `7712161` の既存試験は `NO_ACTION` を検証していた。同じ試験に `EXPLORE`、`HUMAN_GATE`、`IMPLEMENTATION` の3ケースを追加した。1つの隔離DBを使い、Runnerが保持できるLeaseを1件に保って順番に確認した。

## 変更Path

- `crates/awop-control-plane/tests/browser_auth_http.rs`

探索結果の受理時は親Taskが `IN_PROGRESS` を維持し、Supervisor受理後に `DONE` へ進む。再探索と実装では元の担当者に子Taskが1件割り当てられ、Human Gateでは親TaskにGateが1件作られる。各分岐で証拠の保存、履歴の件数、Snapshotが増えないこと、同一再送と別ID・変更再送の拒否を確認した。実装子TaskのIDが親と重なる場合は拒否し、Task状態、結果、証拠、履歴に変更を残さないことを照合した。

## 検証

- `7712161` を基点とする候補の試験ファイル `03cafcb` を使用。既存のローカルPostgreSQLに隔離DBを作り、マイグレーション80件を適用した。
- `cargo test -p awop-control-plane --test browser_auth_http --locked --offline session_http_matches_cookie_csrf_and_persisted_transition -- --exact --ignored --test-threads=1` は対象1件成功、失敗0、対象内のskip 0。試験用のDBとロールを終了時に整理した。
- `cargo fmt --all -- --check` と `git diff --check` を確認した。

## Follow-up

試験の追加分はローカル候補で確認済み。PR CIでの実行と、G1受入後の旧CI撤去は残る。
