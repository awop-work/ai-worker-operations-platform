# R2-W09-review-erasure 実行Summary

- Task: R2-W09-review-erasure
- Worker: slot-1
- Attempt: afc535b5-2a8c-4eb9-927a-da515facb535
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-12-20T16:17:31.204Z

## 実行結果

指定された4ファイルの差分と新規移行を静的にレビューしました。対象限定の削除、履歴保護、認可の再確認、外部キー順、台帳適用と他Project保持を確認しました。新規移行が未完了の場合の復元判定に1件の指摘があります。実DB試験は依頼条件に従い実行していません。

## 変更Path

- なし

## 検証

- git branch --show-current / git rev-parse --short=12 HEAD / git diff 4627d85ced93 / git ls-files --others --exclude-standard（指定範囲）: phase-2/r2-w09、基点4627d85ced93、変更4ファイルと未追跡の移行1件を確認。
- 要件、既存移行、新規移行、削除・復元処理の静的照合: AWOP-17-18-C13、requirements/02-project-access.md §4.6・4.8、requirements/10-deployment-and-quality.md §18.9、AC-32・35と照合。project_deletion.rs:289-326,334-417,470-495で認可再確認後の削除順と台帳処理を確認。新規migration.sql:4-56で通常操作の拒否、対象行・有効期限・管理権限の照合、削除記録の遅延検査を確認。既存行の書換えはない。
- 復元処理と専用試験、CI設定の静的照合: backup_local.rs:322-341、backup_projects.rs:159-184で制約復元前の台帳適用とトランザクションを確認。backup_local_test.rs:466-570,587-623,756-758,885-888,925-974で2件の採用、台帳書込み失敗、再試行、削除前バックアップの復元と存続側の確認を追跡。tests/project_deletion_http.rs:376-508で通常操作・失効・対象外・履歴単独削除の拒否を確認。.github/workflows/ci.yml:313-314,347-348,359-360に専用試験の実行指定あり。実行結果は未確認。

## Findings

- 報告（未検証）: [P2] 新規の履歴保護移行が未完了のバックアップを復元前に拒否する — crates/awop-control-plane/src/backup_projects.rs:14-29,51-80。20261221040000_project_proposal_deletion は新しい表を作らないため、検査対象の移行一覧に含まれていません。直前までの表と履歴が揃い、この移行だけ finished_at が NULL、rolled_back_at が NULL の場合、各検査は Some(true) の分岐で成功します。src/migrations.rs:260-275ではSQL実行前に未完了行を永続化するため、途中停止でこの状態が生じます。復元処理は台帳適用と世代更新まで進み得ますが、src/migrations.rs:304-305 と src/main.rs:175-186 は同じ履歴で起動を拒否します。移行前の履歴なしを許容しつつ、この移行の未完了を復元時に検出し、専用試験に追加することを推奨します。

## Follow-up

- backup_local_test.rs:375-409 の旧世代試験は表名と履歴を変更して削除対象一覧を検査しています。採用移行済み・feedback移行前の世代では同ファイル:472-489が存在しないfeedback表に挿入するため、この世代の復元を試験する場合はfixtureの条件を分離してください。現時点では旧世代の復元完了までの実証はありません。
- 専用PostgreSQLで既存行を含む移行、台帳書込み失敗後のロールバック、削除・復元の各試験結果を確認してください。今回のレビューは静的確認に限定されています。
