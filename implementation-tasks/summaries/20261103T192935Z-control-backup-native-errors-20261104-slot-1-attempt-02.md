# control-backup-native-errors-20261104 実行Summary

- Task: control-backup-native-errors-20261104
- Worker: slot-1
- Attempt: d79c60d5-a1ee-477c-9c77-1de5a9b473a4
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-03T19:29:35.152Z

## 実行結果

関連要件、既存差分、エラー処理と直接の呼び出し側を調査しました。3つのエラーファミリーの置換とテスト更新は未着手で、受け入れ条件は未達成です。既存差分は変更していません。

## 変更Path

- なし

## 検証

- 対象範囲の参照検索と git diff --stat: 実施。BackupGeneration、BackupCapture、BackupRestore の各エラーファミリーと直接のテスト参照が残っています。
- focused unit tests / typecheck: 未実行。指定どおり、関連する実装と呼び出し側の変更完了後に実行する必要があります。

## Findings

- 報告（未検証）: backup-retention.ts は復元例外の識別結果を使って整合性失敗と実行時失敗を区別しています。外部ポート由来の例外フィールドを信頼せず、この分類を維持する必要があります。
- 報告（未検証）: 対象ファイルを含め、作業領域に広範な既存差分があります。前回の backup-restore.ts の変更を含め、今回の調査では変更していません。
- 報告（未検証）: 実DB、ソケット、ブラウザーの検証は指示に従い実行していません。

## Follow-up

- 3つのエラーファミリーと直接の呼び出し側を一緒に置換し、既存テストを更新した後、指定された Jiti のパス解決設定で対象ユニットテストと型検査を実行してください。
