# web-request-center-symbol-review-20261102 実行Summary

- Task: web-request-center-symbol-review-20261102
- Worker: slot-1
- Attempt: e3e51e35-74e8-404c-840e-2a528240491f
- Outcome: completed
- Execution Repository: web
- Updated At: 2026-11-02T09:11:25.487Z

## 実行結果

読み取り専用レビューで、構造的な tagged error を返す注入クライアントとの互換性に1件の回帰を確認しました。

## 変更Path

- なし

## 検証

- 差分、対象実装、関連テスト、要件の静的確認: 実施。パッチは適用せず、テストは実行していません。

## Findings

- 報告（未検証）: [P2] 既存の構造的 tagged error を返す注入クライアントの失敗が汎用エラーになる — src/app/request-center/request-center-api.ts:49。従来は注入クライアントが `{ _tag: "RequestCenterError", code: "ACCESS_DENIED" }` のようなデータプロパティを持つエラーを throw すると、そのまま分類されました。パッチの getRequestCenterErrorDetails は native Error と Symbol 付き cause を必須とするため、同じエラーは mapClientError で UNAVAILABLE に変換されます。作成時は権限不足の案内と送信抑止が失われ、汎用の接続エラーとして再試行可能になります。RequestCenterApi を直接注入する場合も同様に従来形式が認識されません。既存形式を返すラッパーの互換性を維持するか、移行条件を明確にする必要があります。

## Follow-up

- 既存の構造的 tagged error を返す注入クライアントと、native Error を透過的に再送出するラッパーについて、表示と再試行状態を確認するテストを追加してください。
