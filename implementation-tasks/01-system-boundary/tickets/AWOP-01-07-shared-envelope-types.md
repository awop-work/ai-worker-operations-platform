# AWOP-01-07: 共有ID型とVersion付きEnvelope

- 状態：TODO
- 優先度：P0
- 見積もり：3人日
- 対応要件：`requirements/01-overview.md` 3.1〜3.3、`requirements/09-interface-and-artifacts.md` 15.1
- 対応AC：AC-08、AC-17、20.1共通安全確認の再送条件
- 親チケット：AWOP-01-02
- 依存：AWOP-01-01

## 目的

Browser、Control Server、Local Runnerが共有するID型とVersion付きEnvelopeの形を固定する。

## 対象

- [ ] Project、Task、Execution、Runner、Command、Result、Event、Artifactの共有ID型を定義する
- [ ] Schema Version、Operation ID、Payload Digest、復元世代を持つEnvelopeの必須項目とSerializationを定義する
- [ ] 三つの実行境界から同じ型を利用する共有Moduleと互換性Testを追加する

## 対象外

- Operation IDの再送・異内容判定、ResultとEventの状態ErrorはAWOP-01-08で扱う
- Workflow固有Command、Runner側Operation Journal、通信Endpoint、画面Component、横断E2E

## 受け入れ条件

- [ ] 三つの実行境界が同じ共有型からEnvelopeをSerialization・検証できる
- [ ] 必須ID、Schema Version、Operation ID、Payload Digest、復元世代の欠落または型不整合を検出できる
- [ ] 共有型の互換性Testが再現可能である

## 検証

- [ ] 共有型のUnit Test
- [ ] EnvelopeのSerializationと互換性Test
- [ ] 必須項目欠落と型不整合の否定Test

## 実装メモ

既存の`src/shared/`を再利用し、領域ごとのID Wrapper、通信抽象化、将来用のVersion変換Layerは追加しない。
