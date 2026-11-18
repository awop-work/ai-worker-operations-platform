# Conversation deliveryの入力分類

- Worker: Coordinator
- Attempt: 調査・差分案
- Outcome: partial
- Execution Repository: Control Plane
- Updated At: 2026-11-05T16:40:00Z

## 実行結果

Protocolの装飾Errorを単純に除去すると、不正deliveryのHTTP分類が変化することを確認した。既存validatorの結果をrouteで分類し、既存の400／503、認証前後の順序を維持する差分案を作成した。実ソースには未反映。

## 変更Path

- 差分案の対象: `src/app/api/runner/v1/conversation/delivery/route.ts`、`tests/unit/awop-runner-bearer-route-outcomes.test.ts`。
- 差分案と比較用の検証コードは共通基盤の内部領域に保持。

## 検証

- 差分案を仮想適用したwebと全testの型検査が成功。
- 一時領域で実routeと依存を用いた既存3件・追加1件が成功。routeの前後比較8ケースでstatus、body、認証と配送の呼出しが一致した。
- 実DB、integration、ブラウザ検証は未実行。

## Findings

- 構造不正とpayload不正は400だが、restore generation不正などは既存実装では503。ProtocolのError構造を変更する際はこの分類を維持する必要がある。

## Follow-up

- 差分のレビューと反映後、Protocolの装飾Error・不要な委譲を利用元とともに整理する。
