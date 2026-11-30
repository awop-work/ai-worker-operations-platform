# web-current-user-namespaced-review-20261102 実行Summary

- Task: web-current-user-namespaced-review-20261102
- Worker: slot-1
- Attempt: b9ce0031-fd64-4582-b7f2-f41db43276ee
- Outcome: completed
- Execution Repository: web
- Updated At: 2026-11-02T09:46:03.297Z

## 実行結果

読み取り専用で候補をレビューし、通常の UNAUTHENTICATED エラーの分離、401・403、ログアウト、stale 応答、呼び出し元の移行を静的に確認した。malformed response のステータス保持には未達のケースがある。

## 変更Path

- なし

## 検証

- 候補の10ファイルと現行ファイルの差分確認、および baseline.json の SHA-256 照合: 10ファイルすべてが指定された baseline と一致した。
- src、tests、requirements の関連箇所を静的確認: テストやブラウザーは実行していない。候補のテストは実際の HTTP 401 から redirect までを一続きには検証していない。

## Findings

- 報告（未検証）: [P2] 不正な current-user DTO では HTTP ステータスが失われる。候補の src/app/current-user/current-user-api.ts:698-702 は getPayload の結果を parseCurrentUser に渡すが、同:395-407 の必須フィールド検証は status のない CURRENT_USER.INVALID_RESPONSE を投げる。そのため HTTP 200 の JSON がオブジェクトでも userId や displayName が不正なら、getCurrentUserErrorDetails の status は undefined となり、malformed response の status 保持という受入条件を満たさない。tests/current-user/api.test.ts:170-175 は不正な JSON のみを確認している。DTO 不正時も status を保持し、そのケースを検証することを提案する。
- 報告（未検証）: 観察: 候補の src/app/current-user/current-user-api.ts:158-170 は CURRENT_USER. 接頭辞を要求し、通常の Error("UNAUTHENTICATED", { cause: 401 }) を識別しない。src/browser/api-client.ts:111-122 の実際の HTTP 401 はブラウザー API エラーとなり、候補の current-user-api.ts:415-426 が status 付きの名前空間エラーに変換する。CurrentUser.tsx:61-77, 165-175 はその401だけで redirect を要求し、古い応答は active フラグで無視する。
- 報告（未検証）: 観察: 403 と JSON 構文不正については候補の current-user-api.ts:418-426 が status を保持する。ログアウトの分岐と stale 応答制御は名前空間以外に変更がなく、src 内の current-user エラー利用箇所と候補の移行対象を照合した。

## Follow-up

- なし
