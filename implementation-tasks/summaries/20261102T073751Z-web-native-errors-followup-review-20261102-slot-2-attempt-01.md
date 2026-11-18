# web-native-errors-followup-review-20261102 実行Summary

- Task: web-native-errors-followup-review-20261102
- Worker: slot-2
- Attempt: 409cd93a-6da1-41a0-aa3a-8f999101cbbc
- Outcome: completed
- Execution Repository: web
- Updated At: 2026-11-02T07:37:51.668Z

## 実行結果

指定された4件のパッチを、直接の呼び出し元とテストに照らしてレビューしました。信頼できない Error の処理に、画面表示を壊し得る回帰が1件あります。

## 変更Path

- なし

## 検証

- 指定パッチ、影響先のソース・テスト、関連 requirements の読み取り: 完了。HTTP ステータス変換と通常の状態遷移を静的に比較しました。
- テスト実行: 未実行。読み取り専用レビューのため、動作確認は静的な調査に限ります。

## Findings

- 報告（未検証）: [P2] 信頼できない Error のアクセサーを検証後に再評価すると、失敗表示が壊れます。src/app/project-maps/project-maps-api.ts:94 の判定は message を読み、成功後に同ファイル:285 や src/app/project-maps/project-maps.tsx:118 が再び message を読みます。最初は許可済みコードを返し、次に例外を投げる getter を持つ Error が拒否値として渡ると、正規化や表示処理から例外が漏れます。src/app/human-gates/human-gates-api.ts:71 と src/app/task-finalizer/task-finalizer-api.ts:41、src/app/runner-settings/runner-settings-logic.ts:75 も検証した message を再読取しており、Human Gate では未検証の戻り値がメッセージ選択に使われます。変更前の tagged-error.ts は own data descriptor を検査し、getter を実行しませんでした。各エラーのコードを安全に一度だけ取得し、その検証済み値だけを呼び出し元へ渡すことを推奨します。既存の hostile error テストは getPrototypeOf が投げる場合のみで、このケースを覆っていません。

## Follow-up

- なし
