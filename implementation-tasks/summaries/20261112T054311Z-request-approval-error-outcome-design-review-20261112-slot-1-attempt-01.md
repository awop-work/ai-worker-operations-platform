# request-approval-error-outcome-design-review-20261112 実行Summary

- Task: request-approval-error-outcome-design-review-20261112
- Worker: slot-1
- Attempt: 095ef52e-4a0b-44a8-9cc9-961a1ff71200
- Outcome: completed
- Execution Repository: web
- Updated At: 2026-11-12T05:43:11.743Z

## 実行結果

最小の安全な移行は、承認 API とその UI 呼び出し側を一緒に明示的な結果型へ変更することです。HTTP、CSRF、入力・応答検証の失敗は発生箇所で結果として返し、任意の例外の message や cause から意味を推測する処理を除きます。パーサーまで境界を広げる必要があります。

## 変更Path

- なし

## 検証

- 指定された read scope のソース、テスト、要件および awop-web-ui/SKILL.md の読み取り: 確認済み。ファイル変更、テスト実行、ブラウザー操作、外部接続は行っていません。

## Findings

- 報告（未検証）: 観察: src/app/request-contract-approval-api.ts:63 の API は getRepositoryNames、getRequest、getConversation、sendMessage、retryMessage、approve、getTaskPlan、reviewTaskPlan を提供します。後ろの2つと retryMessage、getRepositoryNames は任意です。getRepositoryNames は別の Project Settings API の結果を名前一覧または空配列に変換し、他の7操作とは失敗契約が異なります。
- 報告（未検証）: 観察: 同ファイル:111 の getRequestContractApprovalErrorDetails は Error の message と cause を検査し、:708 の mapUnexpectedError が一致する任意の例外を認識済み失敗として再包装します。:716 の mapClientFailure は HTTP 400、401/403、404、409、503 と不正応答を変換します。409 は汎用 CONFLICT、Plan の 503 は UNAVAILABLE、その他の 503 は RUNNER_WAITING です。src/browser/api-client.ts は失敗時 serverCode を取得できるものの、承認 API は現在それを使っていません。移行だけでこの分類を変える根拠はありません。
- 報告（未検証）: 観察: 同ファイル:156–644 と :750 以降のパーサーは INVALID_RESPONSE または CONTRACT_SCOPE_MISMATCH を合成 Error として投げます。src/app/request-conversation-state.ts:11 の replyState パーサーは TypeError を投げ、現在は承認 API の catch によって UNAVAILABLE になります。外部 protocol の parseRepositoryScopeAssessments の例外も :365 で INVALID_RESPONSE に変換されます。これらの既存の分類差と検査順序を、変更時に明示して扱う必要があります。
- 報告（未検証）: 観察: src/app/request-contract-approval.tsx:74 はエラーコードを表示文へ変換し、:511 の Request と conversation の並列取得、:605 の Plan 取得、および :658 以降の送信・再送・承認・Plan 見直しで失敗を処理します。質問の失効と承認直前の版変更も UI 自身が合成 Error を作ります。src/app/request-center/request-center-api.ts は独自の明示結果型を既に使っており、承認 API の直接呼び出し側ではありません。両者は src/app/request-message-idempotency.ts を共有します。
- 報告（未検証）: 提案: 承認 API 内に {ok:true,value} と {ok:false,code,status?,reason?} の判別共用体を置き、HTTP の結果、CSRF 不足、承認前提条件、不正応答、スコープ不一致をそれぞれ発生地点で返します。CSRF は有効な override または一意で正しい cookie だけを許可し、失敗時は POST 前に終了します。追加の Error factory や型の export 専用ファイルは不要です。
- 報告（未検証）: 提案: 合成 Error の判別を完全に除くには、承認 API のパーサー群と replyState パーサーも結果値で失敗を伝える必要があります。任意例外の catch は原因を検査せず安全な UNAVAILABLE として扱うか、想定外の例外として上位の汎用失敗表示に渡します。外部 protocol パーサーの例外は、当該呼び出しの狭い境界でのみ既存の INVALID_RESPONSE に変換します。TypeError をすべて不正データと決めつけないよう、replyState 自体の検証失敗を明示結果にします。従来 UNAVAILABLE だった不正 replyState を INVALID_RESPONSE に変更する場合は表示とテストの差を確認する必要があります。
- 報告（未検証）: 提案: UI は結果の失敗分岐を直接処理し、ローカルの質問失効・承認版変更も明示コードで処理します。並列 refresh は両方を並列に開始したまま結果を評価し、ACCESS_DENIED／NOT_FOUND を他方の一時失敗より優先して Request、会話、選択、Plan を消去し再取得を停止します。両方成功した場合だけ組として反映し、既存の active guard、Project／Request／viewer の scope key、Plan polling と mutation 中の停止を維持します。Promise.all が結果値で早期 reject しなくなるため、この優先順位は明示的に設計・検証が必要です。
- 報告（未検証）: 提案: メッセージの同一性は Project、Request、本文、questionId の署名で維持し、完全に検証された送信成功後だけ complete します。失敗や不確定な応答では同じ key を維持し、保存済みメッセージの retry は別の messageId 操作として扱います。Plan 見直しは expectedPlanVersion、成功時の projection 更新と再承認判定を維持し、Plan の null と 404、503 を混同しません。承認前の最新 Request 再取得と版照合も維持します。
- 報告（未検証）: 根拠: requirements/03-request-contract.md:96 は Plan 見直しの本人・権限・版・競合確認を要求し、:130–140 は承認前 Request の存在と承認後も会話履歴の非公開を要求します。UI 制御はサーバー認可の代替ではありません。requirements/09-interface-and-artifacts.md:35 は Web での Request と Plan の相談・承認を要求します。
- 報告（未検証）: テスト移行: tests/request-contract-approval.test.ts の不正応答、CSRF、409/503、承認前提条件、旧 Error 分類を結果値の assertion に変更します。特に :404 の偽装 Error を認識済み失敗としてコピーする期待は、任意例外を分類しない期待へ反転します。tests/request-contract-approval/scope.integration.test.ts の API fixture は成功値と失敗値を新契約に合わせ、既存のアクセス拒否、スコープ変更、Plan、失われた応答の検証を維持します。tests/request-message-retry.test.ts は失敗後の key 再利用、成功後の更新、保存済み messageId の検証を結果値に移します。
- 報告（未検証）: 追加すべき検証: 並列取得で一方が ACCESS_DENIED／NOT_FOUND、他方が UNAVAILABLE または遅延成功する両順序で機密状態が消え再取得が止まること、旧 scope の遅延結果が表示されないこと、偽装 message/cause や accessor を持つ予期しない例外が認可失敗に化けないこと、replyState の不正と他の例外の区別、CSRF 不正時に POST しないこと、送信成功後の再取得失敗で二重投稿しないこと、Plan 404・503・null と版競合・再承認を区別することです。

## Follow-up

- 実装時には、replyState の不正データを既存どおり UNAVAILABLE とするか INVALID_RESPONSE として扱うかを、既存表示への影響とともに決定してください。
- 指定範囲外の呼び出し側や外部 protocol パーサーの例外契約は調査していません。実装前に変更対象の全参照と、その契約を許可された範囲で確認してください。
