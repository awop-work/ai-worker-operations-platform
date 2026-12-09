# AWOP-10-03-R2 実行Summary

- Worker: `coordinator`
- Attempt: CI追加手順のローカル再現
- Outcome: `completed`
- Execution Repository: `control-plane`
- Updated At: 2026-12-06T05:35:23Z

## 実行結果

既存のPostgreSQLを1回使い、Rustの復元正常系と拒否系をCIと同じ順序で実行した。80件のMigrationを適用した試験用DBから復元元を複製し、1件目の後に専用の復元元・復元先だけを作り直した。

## 変更Path

- 製品ソースと前回のCI候補に変更なし。固定配布元 `7712161` の検証用チェックアウトで実施した。

## 検証

- `postgres_snapshot_and_artifact_restore_leave_no_old_browser_session` 成功。成果物の本文と復元世代を確認し、旧ブラウザセッションの失効を確認した。
- `postgres_restore_stops_on_archive_or_project_deletion_failure` 成功。別Project指定、DBアーカイブ適用失敗、削除記録再適用失敗で復元を拒否した。
- 対象2件成功、失敗・skipともに0件。ローカルで作成した専用DBとロールを検証後に削除した。

## Findings

- 2件目の試験には専用の成果物保存先と再作成したDBを使えば、前の試験の復元結果は干渉しない。GitHub Actions上での追加分の実行は未確認。[前回の復元拒否試験](./20261206T050917Z-coordinator-restore-failure-isolation.md)

## Follow-up

- Rust側のCIへ組み込んだ差分を取り込み、新しいCIの実行結果を確認する。
