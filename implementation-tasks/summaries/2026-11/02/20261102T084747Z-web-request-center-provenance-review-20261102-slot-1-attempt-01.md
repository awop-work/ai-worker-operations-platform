# web-request-center-provenance-review-20261102 実行Summary

- Task: web-request-center-provenance-review-20261102
- Worker: slot-1
- Attempt: f4153cea-8230-48cc-8c40-650b1f5612ca
- Outcome: completed
- Execution Repository: web
- Updated At: 2026-11-02T08:47:47.643Z

## 実行結果

読み取り専用レビューの結果、新規に偽造した Request Center Error は拒否されますが、発行済み Error の再投入と Browser API Error の可変プロパティにより、信頼境界を越えられます。また、一部の内部エラー分類が変わります。パッチは適用していません。

## 変更Path

- なし

## 検証

- 静的レビュー: 指定パッチ、関連する現行ソース、テスト、要件を確認。制約に従いテストやブラウザーは実行していない。

## Findings

- 報告（未検証）: [P1] 発行済み Request Center Error を依存先が再投入すると、現在の操作で発生した内部エラーとして受理される。パッチの request-center-api.ts の mapClientError は WeakSet 登録済みの Error をそのまま返す（パッチ行 245–250）。例えば以前の 403 で得た ACCESS_DENIED Error を応答の projectId getter が再送出すると、createRequest はそれを権限拒否として扱い、request-center.tsx 行 334–345 の画面処理が送信を無効化する。WeakSet は発行元を示すが、今回の処理内で発生したことは示さない。依存先呼び出しと応答プロパティの読み取りからの例外を内部分類と分離し、再投入をテストする必要がある。
- 報告（未検証）: [P1] Browser API Error の可変フィールドから機密値や例外が漏れる。src/browser/api-client.ts 行 14–26 では登録済み Error の code、status、serverCode は変更可能であり、パッチの mapClientError 行 251–289 はそれらを直接読む。依存先が取得した登録済み Error の status を機密オブジェクトに変更して投げれば、default 分岐がその値を新しい Error の cause.status に格納する。getter に差し替えた場合は getter の例外が mapClientError からそのまま伝播する。分類前に信頼できる値を安全に取得・検証し、依存先の例外として正規化する必要がある。
- 報告（未検証）: [P2] パッチ行 304–306、314–315、321–324 の内部 Error は WeakSet に登録されない。listRequests と createRequest で非レコードの payload を検出すると、mapClientError が INVALID_RESPONSE を UNAVAILABLE に変換する。sendMessage の不正な本文は catch の外で未登録 Error を投げるため、getRequestCenterErrorDetails は REQUEST_INVALID を認識できない。各内部生成経路を登録し、これらの分類をテストする必要がある。
- 報告（未検証）: 確認済みの範囲: 新たに作られた偽装 Error は WeakSet を通過せず、通常の getter が投げる未登録 Error は UNAVAILABLE に正規化される。登録済み Request Center Error とその cause は凍結されるため、message の変更や独自プロパティの追加はできない。privateRequests の非公開状態検査は維持され、UI の範囲不一致分岐は送信前に停止し、下書きを保持する。既存の回答失敗後の再試行経路はパッチ上では維持されているが、実行確認はしていない。
- 報告（未検証）: 前回 finding の本文はタスク内に提示されていないため、その具体的な再現条件との完全な照合は未確認。

## Follow-up

- なし
