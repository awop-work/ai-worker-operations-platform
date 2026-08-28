# AWOP-09-06: ProviderとAdapterの二重許可

- 状態：TODO
- 優先度：P0
- 見積もり：8人日
- 対応要件：[09](../../../requirements/09-interface-and-artifacts.md) 15.4
- 対応AC：AC-21
- 依存：AWOP-02-03、AWOP-05-03、AWOP-09-01

## 目的

ProjectとRunner Ownerの双方が許可したProvider AccountだけをAI CLIで利用できるようにする。

## 対象

- [ ] Project単位のProviderとAdapter許可を保存する
- [ ] Runner Owner単位のProvider Account利用許可を保存する
- [ ] Policy VersionをExecutionとAuditへ記録する

## 対象外

- Provider認証情報のServer保存
- Providerごとの高度な課金管理

## 受け入れ条件

- [ ] どちらか一方の許可がない場合はAI CLIを起動しない
- [ ] 実行途中の許可失効をAWOP-13-06のAction Matrixどおりに扱う
- [ ] Provider AccountのTokenをAPI、DB、Logへ送信しない

## 検証

- [ ] 許可組み合わせの表駆動Test
- [ ] 途中失効のIntegration Test
- [ ] Credential非記録Test

## 実装メモ

許可は二つの明示的なRecordで表し、複雑なPolicy言語を導入しない。

## 分割済み子チケット

| 子 | 人日 | 依存 | 状態 |
| --- | ---: | --- | --- |
| [AWOP-09-06-C0](./AWOP-09-06-C0-provider-permission-records.md) | 4 | AWOP-02-03、AWOP-05-03、AWOP-09-01 | TODO |
| [AWOP-09-06-C1](./AWOP-09-06-C1-policy-version-revocation-audit.md) | 4 | C0、AWOP-13-06 Action Matrix | TODO |

合計8人日。C0でProject／Runner Ownerの二重許可Recordを固定し、C1でPolicy Version、Audit、途中失効をAction Matrixへ接続する。
