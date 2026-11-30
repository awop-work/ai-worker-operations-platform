# web-request-center-errors-review-20261102 実行Summary

- Task: web-request-center-errors-review-20261102
- Worker: slot-1
- Attempt: 6ef96142-de54-4081-b9ff-6766abc6e6b7
- Outcome: completed
- Execution Repository: web
- Updated At: 2026-11-02T08:40:48.517Z

## 実行結果

Request Center の既存エラー契約、表示、スコープ・認可境界、再試行と直接関連テストを確認した。ファイルの変更やテストの実行は行っていない。

## 変更Path

- なし

## 検証

- 読み取り調査のみ: 指定された src、tests、requirements の関連箇所を確認。実装・テスト実行・外部接続は行っていない。

## Findings

- 報告（未検証）: 【観測】エラーは Error インスタンスではなく、凍結されたプレーンオブジェクト { _tag: "RequestCenterError", code, status?, reason? }。factory は数値 status または fields を受け、判定は own data property の _tag と文字列 code を確認する。コード値の列挙検証はしない。既存の RequestCenterError は変換時にそのまま返される。参照: src/app/request-center/request-center-api.ts:35、src/app/tagged-error.ts:10、src/app/request-center/request-center-api.ts:292。
- 報告（未検証）: 【観測】Browser API の INVALID_RESPONSE は status を保持して同名に変換する。それ以外は 400→REQUEST_INVALID、401/403→ACCESS_DENIED、404→NOT_FOUND、409→CONFLICT、503 とその他の status→UNAVAILABLE。未知の例外も status なし UNAVAILABLE。409 の serverCode が stale、duplicate 等でも区別しない。参照: src/app/request-center/request-center-api.ts:292、tests/request-center/api.test.ts:101。
- 報告（未検証）: 【観測】503 の REQUEST_RUNNER_UNAVAILABLE は create または answer のときだけ reason: RUNNER_UNAVAILABLE を付与し、list や他の serverCode には付与しない。UI は RUNNER_OFFLINE、RUNNER_PAUSED、RUNNER_UNAVAILABLE を Runner 接続案内に使用する。DUPLICATE_RESPONSE も UI で送信停止と Chat 確認リンクに使用されるが、現在の HTTP 409 マッピングはこのコードを生成しない。参照: src/app/request-center/request-center-api.ts:311、src/app/request-center/request-center.tsx:100、src/app/request-center/request-center.tsx:277。
- 報告（未検証）: 【観測】UI は list・create・answer ごとにエラー文言を選ぶ。create 時の ACCESS_DENIED は送信を停止し、権限を再確認する操作で解除する。list・本人情報の取得失敗にはそれぞれ再読み込み操作がある。無効な CSRF、スコープ不一致、不正応答、競合にも専用文言がある。参照: src/app/request-center/request-center.tsx:69、src/app/request-center/request-center.tsx:280、src/app/request-center/request-center.tsx:344、src/app/request-center/request-center.tsx:464。
- 報告（未検証）: 【観測】API は同一 Project の collection と create 応答、および対象 Request の conversation 応答を検証する。不一致は PROJECT_SCOPE_MISMATCH、不正な DTO、非公開 collection 内の非公開でない状態、withdrawal の不整合は INVALID_RESPONSE。create/answer には検証済み CSRF token が必要。通信は same-origin の /api/*、credentials: same-origin、cache: no-store。参照: src/app/request-center/request-center-api.ts:138、src/app/request-center/request-center-api.ts:173、src/app/request-center/request-center-api.ts:207、src/app/request-center/request-center-api.ts:235、src/browser/api-client.ts:33。
- 報告（未検証）: 【観測】表示側は Project、Requester 本人、private status を再確認するが、これは認可の代替ではない。要件は未承認 Request を本人だけに表示し、ACTIVE Admin/Member 以外の作成を拒否し、Project ID 単独を認可根拠にしないことを要求する。参照: src/app/request-center/request-center-logic.ts:24、requirements/12-acceptance-scenarios.md:7、requirements/02-project-access.md:111、requirements/03-request-contract.md:132。
- 報告（未検証）: 【観測】初回メッセージ送信に失敗した場合、UI は作成済みの本人の private Request と入力文を保持し、再送時に Request を再作成しない。API は Project・Request・trim 後の本文が同じ失敗送信に同じ idempotency key を使い、本文等の変更または成功後に key を更新する。参照: src/app/request-center/request-center.tsx:301、src/app/request-message-idempotency.ts:1、tests/request-message-retry.test.ts:9、tests/request-center/render.integration.test.ts:401。
- 報告（未検証）: 【観測】直接テストはステータス変換、opaque 409、Runner reason、Project 不一致、private collection、withdrawal の組合せ・読み取り順・エラー優先順位、凍結と正確なオブジェクト形状を検査する。UI テストは本人以外の非表示、作成失敗時の操作別文言、入力保持と再送、Runner 不在時の案内を検査する。参照: tests/request-center/api.test.ts:71、tests/request-center/api.test.ts:121、tests/request-center/api.test.ts:147、tests/request-center/render.integration.test.ts:298。
- 報告（未検証）: 【提案】factory の置換では、判定方法とオブジェクト形状、status/reason の欠落を含むマッピング、既存エラーの同一オブジェクト返却、409 の汎用扱いを維持し、上記の直接テストを回帰検証に使う。

## Follow-up

- なし
