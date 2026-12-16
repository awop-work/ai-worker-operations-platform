# R2-W03-PR203-backup-test 実行Summary

- Task: R2-W03-PR203-backup-test
- Worker: slot-1
- Attempt: 68957c0c-9bd2-4b8e-afc7-b52cacdd6c2a
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-12-15T17:00:30.288Z

## 実行結果

専用DBを使う scheduled_failure_rechecks_membership を独立した結合試験に移設しました。既存の認証・HTTPヘルパーを共有し、試験本体と検査内容を維持しました。製品、CI、DB構成、移行には変更ありません。

## 変更Path

- crates/awop-control-plane/tests/browser_auth_http.rs
- crates/awop-control-plane/tests/browser_auth/backup_notifications.rs
- crates/awop-control-plane/tests/backup_notifications.rs

## 検証

- cargo fmt --all -- --check: 成功。整形差分なし。
- cargo test --locked --offline -p awop-control-plane --test browser_auth_http -- --ignored --list: 成功。移設前10件、移設後9件。対象の1件を除いた既存試験の一覧と完全一致。
- cargo test --locked --offline -p awop-control-plane --test backup_notifications -- --ignored --list: 成功。scheduled_failure_rechecks_membership の1件のみ登録。
- git diff --check: 成功。空白エラーなし。
- 移設前のHEADと移設後のソース比較: 成功。対象試験の本体、共有ヘルパーの処理、旧ターゲットの残りの試験が一致。新規ファイルの行末空白なし。

## Findings

- 報告（未検証）: 指定ブランチ phase-2/r2-w03、HEAD 8ff8e7aa1aa で作業しました。
- 報告（未検証）: 移行前の既存状態、移行適用、二重起動、メール、通知、所属喪失の検査を維持しました。
- 報告（未検証）: 専用DBでの実行は担当範囲外のため、移設後のDB・メールを伴う動作は未確認です。

## Follow-up

- Coordinatorは20261215060000まで移行した新規の専用DB awop_cp_backup_schedule と database-backup-schedule を用意し、ループバック通信が可能な環境で cargo test --locked --offline -p awop-control-plane --test backup_notifications -- --ignored --exact scheduled_failure_rechecks_membership を実行してください。
