# web-browser-client-error-review-20261102 実行Summary

- Task: web-browser-client-error-review-20261102
- Worker: slot-1
- Attempt: 3ffe8d11-3b8f-40da-8285-eb16d163ee32
- Outcome: completed
- Execution Repository: web
- Updated At: 2026-11-02T08:32:20.895Z

## 実行結果

読み取り専用で Browser API Error の直接利用箇所、分類動作、セキュリティ境界、代表的なテストを確認した。現行ファクトリーはすでにネイティブ Error を生成しており、リファクタリングでは利用側の識別とエラー分類を維持する必要がある。

## 変更Path

- なし

## 検証

- src と tests の参照検索、および指定 requirements の関連箇所の読み取り: 実施済み。テストや実装コマンドは実行していない。

## Findings

- 報告（未検証）: 観測: src/browser/api-client.ts:14 は new Error(code) に code、status、serverCode を付与し、name を設定して WeakSet に登録する。判定関数は登録済みオブジェクトだけを受け入れる。プロダクションでファクトリーを直接呼ぶ別ファイルは src/app/project-settings/project-settings-api.ts:1027、1035 のみで、PATCH／POST／DELETE のフォールバック応答から生成する。
- 報告（未検証）: 観測: project-settings のフォールバックは失敗応答の error または reasonCode を serverCode の own property として後付けする（src/app/project-settings/project-settings-api.ts:959、965）。同ファイルの errorStatus と serverErrorCode は own property を読むため、プロトタイプ上の getter への変更や凍結は既存の分類を壊し得る。後付け失敗時は status による汎用分類へ戻る。
- 報告（未検証）: 観測: 判定関数のプロダクション利用先は project-dashboard、task-assignee、request-contract-approval、invite-acceptance、runner-settings、human-gates、project-settings、task-finalizer、project-maps、request-center、current-user の各 API モジュール。code と status は認証・権限拒否、競合、無効応答、再試行可能な失敗などの表示分類に使われる。例えば task-assignee-api.ts:122 は 401、403、404、409 を区別し、current-user-api.ts:460 は REQUEST_FAILED と INVALID_RESPONSE を区別する。
- 報告（未検証）: 観測: serverCode は invite-acceptance-api.ts:222 で 409／INVITE_ALREADY_MEMBER と 403／AUTH_CSRF_REJECTED を、request-center-api.ts:317 で 503／REQUEST_RUNNER_UNAVAILABLE を区別する。project-settings-api.ts:1214 以降でも安全拒否、招待競合、Repository 検証失敗、削除失敗などを分類する。
- 報告（未検証）: 観測: api-client.ts:33 は正規化後も same-origin の /api/ に限定し、送信は same-origin credentials、no-store、必要な CSRF header を使う。失敗時の message は固定 code で、レスポンス本文や入力 path を含めない。payload メソッドだけが error を /^[A-Z][A-Z0-9_]{0,99}$/ に適合する場合 serverCode として保持する（同:111）。この形式検査は任意の秘密情報を完全に識別・除去する保証ではない。project-settings の別経路は文字列を同じ正規表現で制限せず取得するが、既知値との比較で分類する。
- 報告（未検証）: 観測: HTTP 失敗は REQUEST_FAILED と status を保持する。成功応答の不正 JSON／非 object は INVALID_RESPONSE となり、envelope メソッドは status を付けず、payload メソッドは付ける。deleteEmpty は成功時 204 を要求し、fetch 自体の例外はそのまま伝播する（src/browser/api-client.ts:72、111、179、tests/api-client.test.ts:275）。
- 報告（未検証）: セキュリティ要件と実装詳細の区別: requirements/02-project-access.md:115 は Control Server が Session と参加状況から認可することを要求し、requirements/09-interface-and-artifacts.md:63 は特定の整理失敗画面で絶対パス、Raw Log、Command 出力、Secret を表示しないと定める。固定 message、限定的な serverCode、偽装オブジェクトを受理しない識別は現行の防御動作だが、WeakSet やプロパティ列挙順そのものを一般的な仕様要件として断定する根拠は確認できない。
- 報告（未検証）: 代表テスト: tests/api-client.test.ts:16、238、261、275 は path・送信境界、各メソッドの HTTP エラー、serverCode の形式と長さ、無効応答、fetch 例外を確認する。同:294 はネイティブ Error、own property、偽装・Proxy の拒否を確認し、同:318 は独立した render stub の形状を固定する。tests/project-settings/api.test.ts:704、975、1016 は利用者向けの分類を確認する。Object.keys の順序、stub 固有の name や省略フィールドはテスト上の実装詳細であり、互換性を検討したうえで変更可能。
- 報告（未検証）: 提案: 最小安全範囲は src/browser/api-client.ts のエラー表現と、必要な場合のみ直接生成する project-settings のフォールバックおよび関連テスト。既存の code・status・serverCode の意味、識別対象、own property の読み取りと後付け、本文を message に漏らさない動作を維持し、消費側の分類や通信経路を広く変更しない。変更後は api-client と project-settings、invite-acceptance、request-center の対象テストと型検査を選ぶ。

## Follow-up

- 未解決: 「native Error refactoring」が現行の new Error と WeakSet をどの表現に変更することを意図するかは契約に指定されていない。識別方式や公開形状を変える場合は、偽装拒否と既存テストの互換性を個別に判断する。
