# web-request-approval-errors-review-20261102 実行Summary

- Task: web-request-approval-errors-review-20261102
- Worker: slot-1
- Attempt: dff1dff7-61e3-4fbc-853f-e03980fd9869
- Outcome: completed
- Execution Repository: web
- Updated At: 2026-11-02T08:25:11.381Z

## 実行結果

読み取り専用で Request Contract Approval のエラー生成、消費、状態・理由の対応、安全境界、関連テストを確認した。native Error への置換では、単に例外の型を変えるだけでなく、識別と各 code に依存する表示・状態遷移を維持する必要がある。

## 変更Path

- なし

## 検証

- 指定された src、tests、requirements の検索と該当箇所の読解: 完了。テストや実装は実行していない。

## Findings

- 報告（未検証）: 観測: 現在の RequestContractApprovalError は native Error ではなく、_tag、code、任意の status・reason を持つ凍結済みオブジェクト。判定は instanceof ではなく、_tag と code が自身のデータプロパティであることを検査する。API の mapClientError は判定済みエラーをそのまま返すため、置換後に自前のパース・CSRF・scope エラーを UNAVAILABLE に再分類しないことが必要。根拠: src/app/request-contract-approval-api.ts:100、src/app/request-contract-approval-api.ts:713、src/app/tagged-error.ts:10。
- 報告（未検証）: 観測: Browser API の INVALID_RESPONSE は同名、400 は REQUEST_INVALID、401/403 は ACCESS_DENIED、404 は NOT_FOUND、409 は CONFLICT、その他は UNAVAILABLE に対応し、status を保持する。503 は Request・conversation・approval では RUNNER_WAITING と reason=RUNNER_UNAVAILABLE、Task Plan の読取・review では UNAVAILABLE。409 の本文から stale や duplicate を推測しない。未知の例外は status なしの UNAVAILABLE。根拠: src/app/request-contract-approval-api.ts:713、tests/request-contract-approval.test.ts:690、tests/request-contract-approval.test.ts:781、tests/request-contract-approval.test.ts:817。
- 報告（未検証）: 観測: UI の readableError は CSRF_TOKEN_MISSING、STALE_CONTRACT_VERSION、NOT_REQUESTER、REQUEST_NOT_READY、CONTRACT_SCOPE_MISMATCH、ACCESS_DENIED、NOT_FOUND、REQUEST_INVALID、CONFLICT、DUPLICATE_RESPONSE、RUNNER_WAITING を個別の案内に変換し、それ以外は汎用エラーとする。送信、保存済みメッセージ再試行、承認、計画 review と読取がこの表示を利用する。DUPLICATE_RESPONSE は表示分岐として残るが、現行の HTTP 409 マッピングは生成しない。根拠: src/app/request-contract-approval.tsx:74、src/app/request-contract-approval.tsx:659、src/app/request-contract-approval.tsx:695、src/app/request-contract-approval.tsx:717、src/app/request-contract-approval.tsx:762。
- 報告（未検証）: 観測: Request または会話の自動更新で ACCESS_DENIED／NOT_FOUND を受けると、ポーリングを止め、Request・Contract・会話・選択・計画投影を消去する。Task Plan 読取でも同じ分類でポーリングを止め control を消す。分類に失敗すると表示と再取得の挙動が変わり、既存の非公開データが残り得る。根拠: src/app/request-contract-approval.tsx:504、src/app/request-contract-approval.tsx:545、src/app/request-contract-approval.tsx:598。要件は未承認 Request の存在と会話履歴の非公開を定める: requirements/03-request-contract.md:128。関連テスト: tests/request-contract-approval/scope.integration.test.ts:217、tests/request-contract-approval/scope.integration.test.ts:516。
- 報告（未検証）: 観測: 不正・欠落・重複した CSRF cookie 等は CSRF_TOKEN_MISSING として POST 前に拒否する。承認前提は requester、承認待ち状態、Request と Contract の scope、版を検査し、それぞれ専用 code を返す。UI も POST 直前に最新 snapshot を読み、変更があれば STALE_CONTRACT_VERSION として止める。サーバー側の認可・競合判定は引き続き必要。根拠: src/app/request-contract-approval-api.ts:659、src/app/request-contract-approval-api.ts:857、src/app/request-contract-approval-logic.ts:388、src/app/request-contract-approval.tsx:717、requirements/03-request-contract.md:62、requirements/03-request-contract.md:187。関連テスト: tests/request-contract-approval.test.ts:514、tests/request-contract-approval.test.ts:532、tests/request-contract-approval.test.ts:618、tests/request-contract-approval.test.ts:1050。
- 報告（未検証）: 観測: 不正な応答は INVALID_RESPONSE、異なる Request・Project・message 等の scope は CONTRACT_SCOPE_MISMATCH として拒否する。通常の会話送信は失敗時に同じ idempotency key を保持し、成功後に切り替える。保存済みメッセージの再試行は message ID のみを送り、異なる ID の応答を拒否する。読取失敗時は返信状態を不明として扱い、受理済み入力を復元しない。根拠: src/app/request-contract-approval-api.ts:229、src/app/request-contract-approval-api.ts:754、src/app/request-contract-approval-api.ts:823、src/app/request-conversation-state.ts:46、src/app/request-contract-approval.tsx:676。要件: requirements/03-request-contract.md:80。関連テスト: tests/request-message-retry.test.ts:10、tests/request-message-retry.test.ts:25、tests/request-message-retry.test.ts:34、tests/request-contract-approval/scope.integration.test.ts:775。
- 報告（未検証）: 提案: native Error に移行する際は code・status・reason と、API 内で自身のエラーを識別して再スローする仕組みを維持し、UI の識別箇所とテストの fixture を同時に更新する。tests/request-contract-approval.test.ts:89 と :123 は現行の平文オブジェクトへの deepEqual であり、native Error の検証に変更が必要。scope.integration.test.ts:16 も factory を直接使用する。共有 tagged-error は他の API も使用するため、この調査だけを根拠に共有実装全体を変更しない。

## Follow-up

- なし
