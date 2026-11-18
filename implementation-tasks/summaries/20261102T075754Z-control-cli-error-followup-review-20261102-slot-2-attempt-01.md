# control-cli-error-followup-review-20261102 実行Summary

- Task: control-cli-error-followup-review-20261102
- Worker: slot-2
- Attempt: a84125b8-41fe-41c5-ac8d-946a21f57618
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-02T07:57:54.191Z

## 実行結果

パッチと既存の呼び出し元を読み取り専用で照合し、エラーの出所判定に関するHTTP応答分類の回帰を1件確認しました。認証・認可の通過や状態変更を許す回帰は、確認範囲では見つかりませんでした。

## 変更Path

- なし

## 検証

- 指定パッチ、src、tests、requirementsの静的確認: 実施。テストやDBは実行していません。

## Findings

- 報告（未検証）: [P2] src/app/api/runner/v1/conversation/route-support.ts:29 — 追加されたcauseの判定は、任意のオブジェクトに設定できる文字列sourceだけを出所の証明として扱い、さらにCLIモジュールが発行しないコードも受け入れます。たとえば、依存先が{cause: {source: "request-cli-conversation", code: "RUNNER_AUTHENTICATION_FAILED"}}をthrowすると、従来は汎用503だった応答が401になり、同様に任意の既知コードで400や409に分類されます。この共通変換はCLI intakeだけでなくsend、claim、deliveryにも使われます。認証そのものを迂回する問題ではありませんが、未信頼の例外が誤った認証失敗や競合として表示・処理され得ます。モジュールが発行したエラーを識別できる仕組みを使い、少なくともcauseから受け入れるコードを実際の発行範囲に限定してください。tests/unit/cli-chat-intake.test.ts:392の追加テストは正規のcauseと読み取り時にthrowするProxyだけを確認しており、偽装したcauseは検証していません。

## Follow-up

- 認証優先順位は変更されていません。src/app/api/runner/v1/conversation/route-support.ts:89では本文のサイズ・形式検証が認証より先に行われるため、認証情報が不正でも本文が不正なら400になります。これは既存挙動であり、本パッチの回帰としては報告していません。
- 状態遷移と既存利用者は静的に確認しました。実DB競合、実HTTP経由の応答、およびスコープ外のRunner側表示・再試行動作は未検証です。
