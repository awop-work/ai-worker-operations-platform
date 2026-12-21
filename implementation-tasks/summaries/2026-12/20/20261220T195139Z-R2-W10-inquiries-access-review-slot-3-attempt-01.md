# R2-W10-inquiries-access-review 実行Summary

- Task: R2-W10-inquiries-access-review
- Worker: slot-3
- Attempt: dd4554b4-8231-4520-96ee-ff644fe72b2c
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-12-20T19:51:39.168Z

## 実行結果

phase-2/r2-w10 の基点 022a4421169b からの変更7ファイルと新規3ファイルを静的にレビューしました。AWOP-17-19-C4 の範囲で、権限失効後の閲覧、監査失敗時の開示、別報告の履歴混入、削除済みProject名の再開示につながる具体的な欠陥は確認できませんでした。

## 変更Path

- なし

## 検証

- git branch --show-current / git diff --name-status 022a4421169b / git ls-files --others --exclude-standard: 指定ブランチと対象10ファイルを確認。新規の実装、試験、移行SQLも個別に確認しました。
- 要件・公開契約と管理APIの静的照合: requirements/16-awop-feedback.md:55-81、requirements/12-acceptance-scenarios.md:473-480、openapi/browser-work.yaml:1367-1464、browser-api/admin.ts:566-569 と実装が整合しています。固定リビジョン ef78f92d3a12 と指定されたProtocolの3ファイルに差分はありません。
- 認証・監査・履歴の試験コード確認: tests/admin_auth/inquiries.rs:104-261、tests/admin_auth.rs:434-584、tests/http_contract.rs:823-860 で通常利用者の拒否、両管理者の閲覧、監査失敗、期限切れ、登録解除・再登録、復元後の失効、対象の重複指定、移動前後の履歴分離を確認しました。
- 収集・削除・移行・復元の静的照合: tests/project_deletion_http.rs:1425-1526、tests/admin_auth/inquiries.rs:28-91、src/backup_local_test.rs:375-489,643-665,986-1075 で競合、移行失敗時のロールバック、台帳適用後の匿名化と他Projectの保持を確認しました。専用DBの成功は依頼時の提供情報です。読取専用のため再実行していません。

## Findings

- 報告（未検証）: 認可と監査。crates/awop-control-plane/src/inquiries.rs:28-55,61-91 は管理者登録を照合し、一覧・詳細で返す各報告の閲覧記録と件数を確認してから、セッションを再照合してコミットします。admin_auth/store.rs:57-89 と awop_administrators.rs:51-56,69-99,114-137 により、管理者2種、登録ID、認証世代、復元世代、有効期限を確認します。登録変更も同じ管理状態をロックするため、解除確定後の取得に旧登録を利用できません。
- 報告（未検証）: 開示範囲と履歴。crates/awop-control-plane/src/admin_auth.rs:274-287,369-384 と inquiries.rs:18-33,63-71,94-117 は、履歴の対象を1件に限定し、問い合わせIDで閲覧・移動を抽出します。本文は受付済みの4項目に限定され、管理用の識別子と版を除き、報告者、確認方法、元のTask、権限変更履歴を返す経路はありません。
- 報告（未検証）: 削除と収集。crates/awop-control-plane/src/feedback_reports/collection.rs:51-92 と project_deletion.rs:211-235,311-338,353-395 を照合しました。収集はProjectの書込可否を確認し、報告IDを問い合わせIDとして同一トランザクションで保存します。削除は受付済みの対象IDだけを匿名化してから元の報告を削除します。削除が先の場合は保留または削除済みのProjectから収集できません。
- 報告（未検証）: 移行と復元。prisma/migrations/20261222020000_inquiry_history/migration.sql:1-33 は受付済みの元報告が消えた既存データを匿名化し、履歴を追記専用にします。crates/awop-control-plane/src/backup_projects.rs:51-69,172-209 は復元対象外のProjectと元報告のない問い合わせを匿名化し、他Projectの受付済み報告を保持します。
- 報告（未検証）: 確認限界。登録解除と閲覧の同時実行はロック順序から判断しました。試験コードでは解除後の拒否と、監査待機中の期限切れを確認しています。提案間移動は保存済みの紐付けと履歴を使った読取試験であり、実際の移動と監査の同時確定は AWOP-17-19-C5 の確認範囲です。

## Follow-up

- なし
