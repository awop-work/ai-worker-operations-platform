# web-request-center-parser-review-20261102 実行Summary

- Task: web-request-center-parser-review-20261102
- Worker: slot-1
- Attempt: acbcebce-b450-41eb-97c4-e270e93ca63c
- Outcome: completed
- Execution Repository: web
- Updated At: 2026-11-02T09:02:04.947Z

## 実行結果

未適用パッチを読み取り専用でレビューした。通常のエラー分類と過去操作のエラー再利用を確認した一方、HTTP状態の取得時点と、注入されたクライアントを介した操作内の由来判定に問題がある。

## 変更Path

- なし

## 検証

- git apply --check [local path omitted] 成功。パッチは作業ツリーを変更せずに適用可能と確認した。テストは実行していない。

## Findings

- 報告（未検証）: [P2] HTTP状態のスナップショットが本文解析後に取得される。パッチの src/browser/api-client.ts の sendPayload（パッチ行1038〜1040）は、response.ok の判定後に response.json() を await してから response.status を読む。注入された fetch が返す Response の json() が待機中に status を 500 から 403 に変更すると、Request Center は元の失敗を ACCESS_DENIED と分類し、作成操作を無効化し得る。既存の変更テストは Browser API の Error 生成後の変更だけを対象としている。本文を読む前に状態を取得し、その値を分類に使う必要がある。
- 報告（未検証）: [P2] 操作の origin は注入クライアントに渡されるため、同じ操作中の別リクエストから生成された失敗を区別できない。パッチの src/app/request-center/request-center-api.ts（パッチ行543〜550、575〜587）と src/browser/api-client.ts（パッチ行1014〜1019）では、注入クライアントが受け取った origin を別の Browser API 呼び出しに渡し、その 403 エラーを返すと、元の操作の ACCESS_DENIED として受理される。既存テストは前の操作のエラー再利用を検査するが、この操作内の再利用は対象外。呼び出し元が再利用できる識別子だけでなく、対象の実際の送信に由来を結び付ける必要がある。
- 報告（未検証）: 確認事項: パーサーの marker は操作ごとに生成され、以前の Request Center Error の再投入は別操作の marker と一致しない。Browser API Error の生成後に code、status、serverCode を変更しても、保存済みの値が分類に使われる。通常の 400、401/403、404、409、503 の分岐と既存の再送キー処理はパッチ上で維持されている。
- 報告（未検証）: 提案: パーサー内で同じ凍結 Error の生成式が多数重複し、各操作でパーサー関数群も作り直される。操作単位の由来保証を保った小さな内部生成関数へ集約すれば、分類や cause の形式が将来分岐するリスクを減らせる。
- 報告（未検証）: 未検証: 実行時の並行操作、実ブラウザー、型検査とテスト結果。注入された BrowserApiClient の既存ラッパーが新しい origin 引数を転送しない場合、HTTP エラーは汎用 UNAVAILABLE になるため、利用側の互換性確認も必要。

## Follow-up

- なし
