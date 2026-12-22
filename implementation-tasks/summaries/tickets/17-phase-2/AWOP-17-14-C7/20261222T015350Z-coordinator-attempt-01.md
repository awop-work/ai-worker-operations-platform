# AWOP-17-14-C7 実行Summary

- Worker: Coordinator
- Attempt: 01
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-12-22T01:53:50Z

## 実行結果

旧マップ拒否の応答を修正した版で、設定・受領時の認可と開始・再送の結合試験を再実行した。

## 変更Path

- crates/awop-control-plane/src/browser_finalizer_start.rs（284f2bd649ce）、runner_finalizer_automatic.rs（ee37f06bfa50）、runner_finalizer_queue.rs（ae883d8b02d2）
- crates/awop-control-plane/tests/finalizer_preconditions.rs（7d18bb58cca8）

## 検証

移行済みの空のPostgreSQL 16からテスト専用の複製を作成。`cargo test --locked --offline -p awop-control-plane --test finalizer_preconditions -- --include-ignored --test-threads=1` で通常とDemoの設定、CLI認可の2件成功。ライブラリの対象7件で設定8通り、受領した証跡、前段未成立、再送、同時配信、結果不明、手動3操作を確認した。別の複製で `browser_auth_http` の `session_http_matches_cookie_csrf_and_persisted_transition` が成功。

## Findings

既存の `browser_auth_http.rs`（716fe43ad5ee）で、古いマップからの開始は503と `FINALIZER_UNAVAILABLE` を返し、命令と配信の状態が変わらなかった。前回の実行環境での接続拒否とDB名重複はこの実測に影響していない。

## Follow-up

公開契約の固定後にRunnerからの手動開始を照合する。
