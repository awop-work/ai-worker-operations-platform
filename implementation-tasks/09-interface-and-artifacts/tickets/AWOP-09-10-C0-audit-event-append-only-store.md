# AWOP-09-10-C0: Audit Event Schema・Append-only Store

- 状態：TODO
- 優先度：P0
- 見積もり：5人日
- 対応要件：[09](../../../requirements/09-interface-and-artifacts.md) 16.4
- 対応AC：AC-10、AC-13、AC-18、AC-20、AC-21
- 親チケット：AWOP-09-10
- 依存：AWOP-13-07、AWOP-02-07

## 目的

重要な状態変更と外部書き込みを共通Schemaで追記保存し、通常の更新APIから変更できないAudit Storeを作る。

## 対象

- [ ] Event ID、Project、Actor、Subject、Task、Execution、Operation、結果、時刻を共通Schemaとして定義する
- [ ] PostgreSQLの追記Tableと必要なIndexを定義する
- [ ] Audit Eventのappend操作を実装する
- [ ] 通常の更新／削除APIからAudit Eventを変更できない境界を作る
- [ ] Secret、Token、Raw Payloadを記録しない入力制約を定義する
- [ ] Project Scopeを必須Fieldとして保存する

## 対象外

- 各Domainからの必須Event接続
- 検索・詳細表示API
- 汎用BI基盤、未決定の保持期間の独断確定

## 受け入れ条件

- [ ] 共通SchemaでAudit Eventを追記保存できる
- [ ] Audit Eventを通常の更新APIで上書き・削除できない
- [ ] Project ScopeなしのEventを保存できない
- [ ] Secret、Token、Raw PayloadをAudit本文へ記録しない

## 検証

- [ ] Schema契約Test
- [ ] Append-only Integration Test
- [ ] 更新／削除、Project欠落、Secret／Raw Payloadの否定Test

## 実装メモ

初期リリースはPostgreSQLの追記Tableと必要なIndexに限定する。Event Busや分析基盤を追加せず、C1が各DomainのEventと検索を接続する。
