# AWOP-17-18-C17 実行Summary

- Worker: Coordinator
- Attempt: 01
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-12-23T09:01:22Z

## 実行結果

Control Planeの第2回差分を専用のPostgreSQL 16で検証した。通常の検証受付、集計、権限変更との競合、移行前後の復元を確認した。報告に残っていた環境依存の未検証項目を補った。

## 変更Path

- awop-control-plane `8cf8bc487fad` 上の追跡差分 `f6c0cf44`。新規移行 `20261223010000_evaluation_verifications` のファイルは `75483d73`、新規試験 `tests/improvement_analysis/verification.rs` は `a4e306b0`。
- 受付は `src/runner_task_workflow_replay.rs`、照会は `src/browser_improvement_analysis.rs` と `src/improvement_analysis/records.rs`、復元は `src/backup_projects.rs`。試験は同クレートの `tests/improvement_analysis.rs`、同名ディレクトリと `src/backup_local_test.rs`。

## 検証

- `awop-db apply-local` で従来の113件に新規移行を適用した。`evaluation_upgrade_and_access_race` はロールバック、旧記録の保全、集計の追加なし、完了前の非開示、別予約者と別Projectの拒否、権限失効と照会の競合まで合格した。
- `evaluation_verifications_http` は手戻り前の評価6件、競合する根拠、期間後の独立検証、重複送信、1件だけの取消しと再送、権限確認中の取消し、全失効を確認した。条件ごとの取消しは既存DB権限で呼べる内部関数で行った。ほかのProjectや異なる結果・検査IDの指定は反映されなかった。
- 別の隔離試験で、同じHTTPハンドラーが発行した検証命令からRunner `59936ba687d4` の検証報告を作成した。保護された許可を模擬し、4件の一時ファイルの保存前後を比較した。Runnerが実測値を関連付けた報告を通常のメッセージ受付に渡し、完了済み解析のGETを記録した。実運用のRunnerや外部サービスは使用していない。
- 見逃し、誤った差し戻し、未確認、正誤確認済みは順に1/2、1/2、1/6、4/5。見逃しの根拠を取り消すと0/1、1/2、1/6、3/5。実際の未達が0件のとき見逃し率は算出不可となった。集計中の取消しは次回照会分から反映され、集計日時と取消日時の前後関係も一致した。元の判定、Task、解析と実行数は変わらなかった。
- `evaluation_archive_deletion_without_cascades` は移行前・部分移行・移行後、削除対象と残す対象、外部キー3件の再設定を検証した。さらに専用コンテナ内の新旧2世代で `pg_dump` と `pg_restore` を使い、データ復元後に模擬削除台帳で除外処理を動かした。新しい履歴5行と取消し5行を含む世代も旧世代も、対象行が残らず制約を再設定できた。
- 既存の `verified_replacement_precedes_conditional_removal` はWorker環境でソケット作成が拒否された。第2回と同じテスト実行ファイルで当該1件を再実行し合格。残る通常試験173件とClippyはWorkerが合格を確認した。

## Findings

第1回の試験は契約更新後の競合判定、別Project作成時のSQL、ロック待ちの検出に不備があった。第2回では通常の受付条件を維持して修正した。DBレビューの復元、個別取消し、集計時刻も上記で確認した。

## Follow-up

画面との照合はAWOP-17-18-C18で実施する。実際のバックアップの復元演習は別チケットで扱う。
