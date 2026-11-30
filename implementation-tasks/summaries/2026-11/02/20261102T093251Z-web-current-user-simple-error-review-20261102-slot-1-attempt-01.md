# web-current-user-simple-error-review-20261102 実行Summary

- Task: web-current-user-simple-error-review-20261102
- Worker: slot-1
- Attempt: cad020d1-af95-4600-82b8-b0099e97e599
- Outcome: completed
- Execution Repository: web
- Updated At: 2026-11-02T09:32:51.590Z

## 実行結果

候補には、実際の Browser API エラーから HTTP status が失われる差分があります。確認した通常の認証ルーティング、ログアウト、表示、古い応答の扱いに利用者向けの回帰は見つかりませんでした。

## 変更Path

- なし

## 検証

- baseline.json の SHA-256 照合と候補10ファイルの差分確認: 現行ファイルはすべて記録されたベースラインと一致。
- 静的な呼び出し経路と関連テストの確認: 読み取り専用レビューとして実施。テストの実行はしていない。

## Findings

- 報告（未検証）: 確認された差分: 候補の current-user-api.ts:459 は BrowserApiClientError の判定より先に message/cause を判定する。実際の /api/auth/me が不正な JSON または非オブジェクトを返すと、src/browser/api-client.ts:125-134 は message が INVALID_RESPONSE、status が HTTP status のエラーを生成する。候補はこれを CurrentUser エラーと誤認し、status プロパティを読まず cause 未指定として再生成するため、現行コードが保持する status を失う。現在確認した UI は INVALID_RESPONSE の status を参照しないため、利用者に見える回帰は確認できない。
- 報告（未検証）: 提案: 候補の normalizeCurrentUserError で BrowserApiClientError の判定を先に行い、その status を保持する。/api/auth/me の不正 JSON 応答について code と status の両方を検証すると、この実経路を確認できる。
- 報告（未検証）: 認証ルーティング: 実際の HTTP 401 は UNAUTHENTICATED と status 401 に変換され、src/app/current-user/CurrentUser.tsx:61-70,166-176 から Project layout の /login 遷移につながる。403 は ACCESS_DENIED、その他の HTTP 失敗は UNAVAILABLE のままで、通常経路に差はない。
- 報告（未検証）: ログアウト: CSRF 不足、成功時の遷移、失敗時の再試行表示は現行と同じ。標準 Browser API client には logout メソッドがなく、src/app/current-user/current-user-api.ts:544-573 の fetch 経路を使う。そこでの 401/403 は UNAUTHENTICATED、その他の失敗は LOGOUT_FAILED のままで、メニューは失敗時にログイン遷移せずエラーを表示する。
- 報告（未検証）: foreign error: 候補は同じ message と数値または未指定の cause を持つ任意の同一 realm の Error を CurrentUser エラーとして受け入れる一方、現行はタグを確認する。BrowserApiClientError の INVALID_RESPONSE 衝突は上記の実例だが、確認した通常の呼び出し経路では、別由来の UNAUTHENTICATED と cause 401 が誤ったログイン遷移を起こす具体例は見つからなかった。
- 報告（未検証）: stale 応答と UI: src/app/current-user/CurrentUser.tsx:49-80 と src/app/project-shell-data.tsx:52-73 の active フラグと API/load の照合は変更されていない。本人情報取得失敗時に担当 Task を表示しない動作も維持され、requirements/09-interface-and-artifacts.md:48 の境界に関する差分は確認できない。

## Follow-up

- なし
