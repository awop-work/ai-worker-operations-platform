# AWOP-01-08: Operation同一性と互換性検証

- 状態：DONE
- 優先度：P0
- 見積もり：3人日
- 対応要件：`requirements/01-overview.md` 3.1〜3.3、`requirements/09-interface-and-artifacts.md` 15.1
- 対応AC：AC-08、AC-17、20.1共通安全確認の再送条件
- 親チケット：AWOP-01-02
- 依存：AWOP-01-07

## 目的

共有Envelopeを使い、同一Operationの再送と異内容・古い世代・未対応Versionを決定的に拒否する。

## 対象

- [x] 同じOperation IDと同じPayload Digestを再送として識別する検証関数を作る
- [x] 同じOperation IDと異なるDigest、未対応Schema Version、古い復元世代を拒否する
- [x] ResultとEventの重複、逆順、失効を表す共通Error Codeと否定Testを追加する

## 対象外

- ID型とEnvelopeの基本SerializationはAWOP-01-07で扱う
- Runner側Operation Journal、Workflow固有Command、通信Endpoint、永続化、横断E2E

## 受け入れ条件

- [x] 同一Operation ID・同一内容を再送として識別できる
- [x] 同一Operation ID・異内容、未対応Schema Version、古い復元世代を拒否できる
- [x] ErrorにSecret、Token、ローカル絶対Pathを含めない
- [x] ResultとEventの重複、逆順、失効の否定Testが成功する

## 検証

- [x] 検証関数のUnit Test
- [x] 契約互換性Test
- [x] 同一内容、異内容、未対応Version、古い世代、重複、逆順、失効の否定Test

## 実装メモ

AWOP-01-07の共有型と標準Hash処理だけを使い、汎用Message Broker、Policy Engine、独自再送Queueは追加しない。
