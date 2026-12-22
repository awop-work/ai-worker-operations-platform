# AWOP-17-20-C5 実行Summary

- Worker: Coordinator
- Attempt: 01
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-12-22T01:53:50Z

## 実行結果

Workerの初回試験がDB接続で停止したため、同じ復元実装で分離したPostgreSQL 16と合成データを使って検証した。

## 変更Path

- crates/awop-control-plane/src/backup_projects.rs（ae293aab5d60）、restore.rs（7091970dad30）
- crates/awop-control-plane/tests/restore_ledger.rs（096562641301）、restore_database.rs（06530f44fc75）

## 検証

`restore_ledger` で2件を保存後に一方を削除し、実際にダンプと復元を行った。除外・匿名化、失敗時の世代0と公開なし、成功時の世代8、旧消去待ちと同じIDの添付を別ボリュームで再起動後まで確認。`runner_session_http` の復元後再認証、`ordinary_results_and_git_reports_are_durable_and_not_redelivered` に各1件成功。`browser_auth_http` と `runner_session_http` のセッション準備各1件の後、複製で `restore_rolls_back_conflicts_and_invalidates_old_work_atomically` も1件成功。

## Findings

台帳試験を再ビルドし、同一の実行ファイル、引数、DBで権限だけを変えて確認。通常権限では264行の接続で停止し、接続を許可した実行では1件成功。失敗した実行はデータ投入前だった。実データ、外部バックアップは使用していない。

## Follow-up

本番相当の外部ストレージからの隔離復元は AWOP-17-25-C5 で別途確認する。
