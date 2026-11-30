# web-api-failure-flow-review-20261102 実行Summary

- Task: web-api-failure-flow-review-20261102
- Worker: slot-1
- Attempt: 77026e21-604f-4b23-9514-2c47a6611c28
- Outcome: completed
- Execution Repository: web
- Updated At: 2026-11-02T12:15:18.601Z

## 実行結果

読み取り専用で Browser API の失敗伝播と全製品側の共有エラー利用箇所を確認した。共有 factory はオブジェクトの発行元を識別するが、現在の操作との対応は保証しない。各 transport 呼び出しが返す結果をその場で分類し、例外は HTTP 応答として扱わない移行を推奨する。

## 変更Path

- なし

## 検証

- src と tests の共有エラー型・guard・factory の参照検索、および関連実装とテストの読取: 完了。ファイル変更、テスト実行、外部接続は行っていない。

## Findings

- 報告（未検証）: 観測: src/browser/api-client.ts は公開 factory で可変 Error を WeakSet に登録し、guard は登録済みかだけを判定する。登録済みエラーの再送や status/serverCode の変更を現在の要求から生じたものとして受け入れ得る。構造を模倣した Error や別モジュールのエラーは拒否するが、操作との紐付けはない。tests/api-client.test.ts はその識別特性を確認している。
- 報告（未検証）: 観測: envelope の get/post は HTTP 失敗の status のみを保持し、成功時の不正 JSON・非 object には status を付けない。getPayload/postPayload は失敗 JSON の error を正規表現で検証して serverCode を保持し、不正な成功応答には status を付ける。deleteEmpty は 204 のみ成功とし、他の成功 status は INVALID_RESPONSE とする。fetch の例外はそのまま伝播する。これらの差は tests/api-client.test.ts で検証されている。
- 報告（未検証）: 観測: 共有 guard の製品側利用先は current-user、human-gates、invite-acceptance、project-dashboard と task-assignee、project-maps、project-settings、request-center、request-contract-approval、runner-settings、task-finalizer の各 API モジュールにある。task-comments は project-dashboard の分類を利用する。各分類は異なり、例えば current-user の 401 は UNAUTHENTICATED、project list の 401/403 は UNAUTHENTICATED、human-gates の 401/403 は ACCESS_DENIED、approval の 503 は操作により RUNNER_WAITING または UNAVAILABLE となる。
- 報告（未検証）: 観測: serverCode は request-center の REQUEST_RUNNER_UNAVAILABLE、invite-acceptance の INVITE_ALREADY_MEMBER と AUTH_CSRF_REJECTED、project-settings の各種競合・削除理由の分類に使われる。src/app/project-settings/project-settings-api.ts:975 の PATCH/POST/DELETE fallback は独自 fetch を使い、失敗 JSON の error または reasonCode を factory 発行エラーに付加する。この経路は共有 payload transport と検証規則が異なるため、統一時に既存の分類が変わり得る。
- 報告（未検証）: 観測: src/app/project-dashboard/task-assignee-api.ts:135 は特定の 409 応答を fetch wrapper で読み、reasonCode と retryAt を別の WeakMap に保存した例外として投げる。担当者画面の案内に使われるため、共有エラーだけを結果化してもこの経路の移行が残る。src/app/current-user/current-user-api.ts:499 の logout も独自 fetch または注入 logout を利用し、204 と 401/403 を別途扱う。
- 報告（未検証）: 提案: transport の各呼び出しを success と、INVALID_PATH・REQUEST_FAILED・INVALID_RESPONSE を区別した failure の判別可能な結果に変更する。status と検証済み serverCode はその呼び出しの応答を読んだ直後に値として捕捉し、各 API アダプターが await した結果の failure 分岐で現在の操作に応じて既存の画面用エラーへ変換する。パーサー、fetch、注入クライアントなどが投げた値から HTTP status を推定しない。設定の独自 mutation と担当者受領拒否も、それぞれの応答から同じ操作内で分類する。
- 報告（未検証）: 提案: 注入クライアントの型、既存の fake client、render stub、factory を使うテストを結果契約へ更新する。結果型だけでは悪意ある注入クライアントが古い結果を返すことを防げないため、注入先を信頼されたテスト・構成境界として明示するか、信頼できない注入を許すなら実際の transport 応答を所有する側で対応付ける必要がある。グローバルな登録済み可変エラーや、投げられたメッセージを status の根拠にしない。
- 報告（未検証）: 提案: 回帰確認では各メソッドの status・serverCode・不正 JSON・204 の差、認証済み操作の Cookie／CSRF／idempotency、401/403 のログイン導線、招待の CSRF 不足時の認証確認、設定の reasonCode、担当者受領拒否、操作別 409/503 を維持する。古い操作の結果や発行済みエラーの再投下、偽装・変更済みエラー、fetch とパーサーの例外、並行要求の順序逆転を加え、現在の画面状態を上書きせず一般失敗へ収束することを確認する。
- 報告（未検証）: 未解決: 一部の画面用エラー分類は共有 guard とは別に Error の message/cause を解析する。共有 factory の撤去だけでは、その既存契約や任意例外の分類まで自動的に安全化されない。対象範囲を広げる前に、それぞれの公開 API と注入テストで必要な互換性を確認する。

## Follow-up

- なし
