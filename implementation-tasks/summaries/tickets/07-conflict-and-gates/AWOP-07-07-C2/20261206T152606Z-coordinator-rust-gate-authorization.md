# AWOP-07-07-C2 実行Summary

- Worker: Coordinator
- Attempt: 手動確認
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-12-06T15:26:06Z

## 実行結果

旧CIのHuman Gate競合試験と、配布元 `7712161` のRust HTTP実DB試験を照合した。既存のRust試験は、同時承認の一方が成功し、もう一方が競合で拒否され、承認のDecisionとAuditが各1件増えることを確認していた。配布元と同じGit treeのPR #177のCIで成功済みである。[CIの実行記録](https://github.com/awop-work/awop-control-plane/actions/runs/47595824693/attempts/2)

## 変更Path

- `crates/awop-control-plane/tests/browser_auth_http.rs`

既存の実DB試験に、Gateの保存状態、バージョン、終了時刻、判断履歴、監査の操作主体と更新前後のバージョンの照合を追加した。承認者の役割引き下げ、Projectからの退出、閲覧権限の失効、開いているGateに対する古いバージョンでの送信を拒否し、判断と監査が増えないことも確認する。

## 検証

- `7712161` を基点とする候補の試験ファイル `7573ff8` を使用。既存ローカルPostgreSQLの隔離DBにマイグレーション80件を適用した。
- `cargo test -p awop-control-plane --test browser_auth_http --locked --offline session_http_matches_cookie_csrf_and_persisted_transition -- --exact --ignored --test-threads=1` は対象1件成功、失敗0、対象内のskip 0。今回の隔離DBとロールを終了時に整理した。
- `cargo fmt --all -- --check` と `git diff --check` は成功。

## Follow-up

- 追加した試験はローカル候補で確認済み。PR CIへの反映とその結果の照合は残る。旧CI全体の撤去はG1と残る試験の受入後に行う。
