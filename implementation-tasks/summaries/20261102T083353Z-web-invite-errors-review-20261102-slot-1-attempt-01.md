# web-invite-errors-review-20261102 実行Summary

- Task: web-invite-errors-review-20261102
- Worker: slot-1
- Attempt: 062e7c10-4ace-4514-b987-323b125c23ac
- Outcome: completed
- Execution Repository: web
- Updated At: 2026-11-02T08:33:53.463Z

## 実行結果

Invite Acceptance のエラー利用箇所と、native Error への置換時に維持すべき変換・認証・CSRF・画面動作を確認した。ファイルの変更やテスト実行は行っていない。

## 変更Path

- なし

## 検証

- 読み取り専用のソース・要件・テスト調査: 実施。テストは実行していない。

## Findings

- 報告（未検証）: 観察：現在の InviteAcceptanceError は native Error ではなく、凍結された {_tag, code, operation?, status?} オブジェクト。判定は _tag と文字列 code の own data property を使う。API 内の normalize と CSRF 分岐、画面の read/action エラー処理が消費し、テストは判定関数と factory を直接使う。参照：web/src/app/tagged-error.ts:1、web/src/app/invite-acceptance/invite-acceptance-api.ts:34、web/src/app/invite-acceptance/InviteAcceptance.tsx:72、web/tests/invite-acceptance/render.integration.test.ts:11。
- 報告（未検証）: 観察：正規化は既存 Invite エラーの code と status を維持し、operation が一致すれば同じオブジェクトを返し、不一致なら現在の operation に付け替える。BrowserApiClientError の INVALID_PATH／INVALID_RESPONSE はそれぞれ INVALID_URL／INVALID_RESPONSE、409 + INVITE_ALREADY_MEMBER は ALREADY_MEMBER、403 + AUTH_CSRF_REJECTED は CSRF_REJECTED。その他の未知エラーは UNAVAILABLE。参照：web/src/app/invite-acceptance/invite-acceptance-api.ts:207、web/src/browser/api-client.ts:111。
- 報告（未検証）: 観察：HTTP 状態の既存対応は、400・422 が accept では CODE_INVALID、それ以外は UNAVAILABLE；401 は UNAUTHENTICATED；403 は read で ACCESS_DENIED、それ以外は UNAUTHENTICATED；404 は accept で CODE_INVALID、それ以外は INVALID_INVITE；409 は INVITE_ALREADY_USED；410 は INVITE_EXPIRED；429 は send-code で RESEND_LIMIT、それ以外は CODE_ATTEMPTS_EXCEEDED。503 とその他の状態は send-code／accept／decline ごとの失敗コード、read は UNAVAILABLE。参照：web/src/app/invite-acceptance/invite-acceptance-api.ts:173。
- 報告（未検証）: 観察：画面は code によりログイン、終端状態、再試行表示を分岐する。SEND_FAILED 後は再発行を試み、再発行時 INVALID_INVITE なら初回発行へフォールバックする。accept の CODE_INVALID かつ status 404 は招待を再取得して無効・終端とコード誤りを区別するため、status 欠落は画面動作を変える。拒否失敗時は確認ダイアログを維持する。参照：web/src/app/invite-acceptance/InviteAcceptance.tsx:268、web/src/app/invite-acceptance/InviteAcceptance.tsx:297、web/src/app/invite-acceptance/InviteAcceptance.tsx:332。
- 報告（未検証）: 観察：変更系は同一 origin の /api/* に送信し、Browser API Client は same-origin credentials、no-store、x-csrf-token を使用する。CSRF は 43 文字の base64url 値だけを受け入れ、欠落・不正・重複時は POST せず /api/auth/me を GET する。未認証ならログイン要求、認証済みなら CSRF_TOKEN_MISSING を返す。サーバーの CSRF 拒否もログイン要求と区別する。参照：web/src/app/invite-acceptance/invite-acceptance-api.ts:109、web/src/app/invite-acceptance/invite-acceptance-api.ts:248、web/src/browser/api-client.ts:90。
- 報告（未検証）: 観察：要件は招待 URL を開いた後の GitHub OAuth と一回限りのメール確認コード、受諾時の再確認、参加完了までの Project 名・内部データ非表示を定める。UI の非表示はサーバー認可の代替ではない。参照：spec/requirements/02-project-access.md:52、web/AGENTS.md。
- 報告（未検証）: 提案：native Error 化では code・operation・status と識別方法を明示的に維持し、通常の Error や BrowserApiClientError を Invite エラーと誤判定しない。既存の構造的な tagged object を引き続き受け入れる必要があるかは移行方針として決める。単に new Error(code) に置換すると正規化で UNAVAILABLE に落ち、CSRF の認証確認や 404 再取得が失われるリスクがある。
- 報告（未検証）: 提案：既存の web/tests/invite-acceptance/api.test.ts、logic.test.ts、render.integration.test.ts を維持し、置換後は native Error の識別、operation 付け替え時の status と同一 operation 時の挙動、未知 Error、HTTP 状態と特別な serverCode の対応を検証する。特に CSRF 欠落時の認証済み／未認証と POST 不実行、accept 404 の再取得、送信失敗後の再発行とフォールバックを確認する。既存テストはこれらの主要経路の一部を扱うが、全 status・operation の組合せや正規化の同一性を網羅していない。参照：web/tests/invite-acceptance/api.test.ts:102、web/tests/invite-acceptance/render.integration.test.ts:288、web/tests/invite-acceptance/render.integration.test.ts:417。

## Follow-up

- なし
