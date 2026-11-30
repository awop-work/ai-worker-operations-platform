# web-current-user-errors-review-20261102 実行Summary

- Task: web-current-user-errors-review-20261102
- Worker: slot-1
- Attempt: 06a2ad68-7c27-40c0-92f3-71a70c607989
- Outcome: completed
- Execution Repository: web
- Updated At: 2026-11-02T08:43:28.116Z

## 実行結果

読み取り専用で、Current User と Runner 操作の5種類のエラー、HTTP変換、利用側の状態遷移、関連要件とテストを確認した。ファクトリーの置換では、エラー識別だけでなく、認証時の遷移、競合後の再取得、失敗時に成功を表示しない挙動を維持する必要がある。

## 変更Path

- なし

## 検証

- 静的調査: src、tests、requirements の対象ファイルを参照: 完了。テスト実行は依頼されていないため行っていない。

## Findings

- 報告（未検証）: 観測: 5種類はいずれも frozen なプレーンオブジェクトで、own data property の `_tag` と文字列 `code` で識別される。guard は code の列挙値を検証せず、getter や不正な Proxy を拒否する。CurrentUserError のみ任意の status を持つ。置換時に Error インスタンスの識別やコード検証を導入すると既存の識別条件が変わる。根拠: src/app/tagged-error.ts:1、src/app/current-user/current-user-api.ts:53、:144、:172。
- 報告（未検証）: 観測: CurrentUserError は UNAUTHENTICATED、ACCESS_DENIED、INVALID_RESPONSE、UNAVAILABLE、CSRF_TOKEN_MISSING、LOGOUT_FAILED、LOGOUT_UNAVAILABLE。GET /api/auth/me の REQUEST_FAILED 401/403 はそれぞれ UNAUTHENTICATED/ACCESS_DENIED、INVALID_RESPONSE は同名、それ以外は UNAVAILABLE。status は該当する場合に保持する。logout の標準経路は 204 のみ成功、401/403 は status 付き UNAUTHENTICATED、その他は LOGOUT_FAILED。CSRF 欠落は送信前に拒否する。根拠: src/app/current-user/current-user-api.ts:144、:457、:494、:544、:733。
- 報告（未検証）: 観測: CurrentUserRunnerSettingsError は ACCESS_DENIED、INVALID_RESPONSE、PROJECT_SCOPE_MISMATCH、UNAVAILABLE。REQUEST_FAILED の 401/403 は ACCESS_DENIED、Browser API の INVALID_RESPONSE は同名、その他は UNAVAILABLE。Project ID の不一致は独立したエラーで、Runner 情報の取得不能と空一覧も区別する。根拠: src/app/current-user/current-user-api.ts:172、:364、:417、:475。
- 報告（未検証）: 観測: RunnerAvailabilityError は AUTHENTICATION_REQUIRED、ACCESS_DENIED、CSRF_TOKEN_MISSING、NOT_FOUND、CONFLICT、INVALID_REQUEST、INVALID_RESPONSE、UNAVAILABLE。Browser API の INVALID_RESPONSE を優先し、HTTP 401→AUTHENTICATION_REQUIRED、403→ACCESS_DENIED、404/410→NOT_FOUND、409→CONFLICT、400/422→INVALID_REQUEST、それ以外→UNAVAILABLE。POST は action と非負の安全な整数 version、CSRF を送信前に検証する。応答は Runner ID、正確なフィールド集合、状態・意思・理由の整合性を検証する。根拠: src/app/current-user/current-user-api.ts:53、:64、:79、:111、:639。
- 報告（未検証）: 観測: RunnerPairingCodeError は AUTHENTICATION_REQUIRED、CSRF_REJECTED、CSRF_TOKEN_MISSING、INVALID_REQUEST、INVALID_RESPONSE、UNAVAILABLE。REQUEST_FAILED の 401/403/400 を順に認証・CSRF・不正要求へ変換し、Browser API の INVALID_RESPONSE は同名、その他は UNAVAILABLE。発行は空 body と CSRF を使い、応答の厳密なフィールド、日時、認証情報を含まない HTTPS origin を検証する。根拠: src/app/current-user/current-user-api.ts:178、:580、:695。
- 報告（未検証）: 観測: RunnerRegistrationRemovalError は AUTHENTICATION_REQUIRED、CSRF_REJECTED、CSRF_TOKEN_MISSING、NOT_FOUND、UNAVAILABLE。REQUEST_FAILED の 401/403/404 を順に変換し、その他の失敗は UNAVAILABLE。transport または CSRF がない場合は削除成功を装わない。根拠: src/app/current-user/current-user-api.ts:186、:662。
- 報告（未検証）: 観測: 本番利用箇所は CurrentUser と共有 Project shell、Project dashboard、Request center、Project maps、CurrentUserMenu、Runner setup、RunnerAvailabilityControl、RunnerRegistrationRemoval。Project maps は Current User、Runner settings、availability を利用する。根拠: src/app/project-shell-data.tsx:104、src/app/project-dashboard/project-dashboard.tsx:907、src/app/request-center/request-center.tsx:184、src/app/project-maps/project-maps-api.ts:333、src/app/current-user/CurrentUserMenu.tsx:174、src/app/runner/setup/RunnerSetupActions.tsx:301。
- 報告（未検証）: 観測: CurrentUser のログイン遷移は active な UNAUTHENTICATED かつ status 401 に限定され、古い応答は適用しない。ログアウト失敗は成功として扱わない。認可の根拠はサーバーであり、表示上のユーザー ID は非権威的な絞り込み用。根拠: src/app/current-user/CurrentUser.tsx:49、:159、:166、src/app/current-user/CurrentUserMenu.tsx:41、src/app/current-user/current-user-api.ts:20、requirements/02-project-access.md:115。
- 報告（未検証）: 観測: availability は失敗時に raw error を表示せず、409 では古い状態を破棄して GET し、mutation を自動再実行しない。認証・権限・対象不在・不正応答等では古い availability を消去する。初回の CONFLICT/UNAVAILABLE のみ回数を制限して再試行し、操作ロックと generation で重複・古い応答を抑止する。根拠: src/app/current-user/RunnerAvailabilityControl.tsx:15、:79、:153、:182。
- 報告（未検証）: 観測: 登録削除は対象名を確認し、成功時だけ一覧を更新する。失敗時は確認画面と再試行を残し、操作中の重複と古い完了を抑止する。要件上、削除や権限喪失時の接続中 Runner の停止と Credential の失効はサーバー側の責務であり、UI の成功表示を失効完了の独立した証拠にしない。根拠: src/app/current-user/RunnerRegistrationRemoval.tsx:60、:91、requirements/05-local-runner.md:46。
- 報告（未検証）: 観測: Pairing Code は10分有効・単回使用で、Runner Credential は Runner ID、Owner、Server に紐付け Keychain に保存する。再開は受領意思の変更であり、安全条件を満たすまで AVAILABLE と表示しない。Project の権限喪失時は Browser と Runner の権限を失効し、実行中 Task を安全に停止する。根拠: requirements/05-local-runner.md:40、:46、:56、:60、requirements/02-project-access.md:119。
- 報告（未検証）: 提案: 置換の対象を current-user-api.ts の5ファクトリーとその guard・直接生成箇所に限定し、各 family の tag、code、status の有無、正規化順序、例外の再送出、raw 詳細を公開しない性質を保持する。特に 401 の status と 409 の識別は UI の制御フローに必要。Browser API エラー検査のプロパティ読み取り順も既存テストが指定している。
- 報告（未検証）: 観測: 関連テストは tests/current-user/api.test.ts の各 HTTP 変換、CSRF、DTO、availability 整合性と property read order、tests/current-user/interaction.integration.test.ts の削除失敗・競合・重複・stale 応答・focus、tests/current-user/render.integration.test.ts と tests/unauthenticated-login-redirect.test.ts の認証遷移、tests/runner-setup/interaction.integration.test.ts の発行・期限・再試行・stale 応答、tests/session-activity.test.ts の Cookie と activity。実行結果は未確認。
- 報告（未検証）: 未解決: 置換先のエラー実装や具体的な差分は提示されていないため、互換性の実証や追加修正の要否は判断できない。Control Plane と Runner の実装は指定された読み取り範囲外であり、Credential の実際の失効処理は検証していない。

## Follow-up

- なし
