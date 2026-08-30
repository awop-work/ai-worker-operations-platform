# AWOP-09-10-C0: Audit Event Schema・Append-only Store

- 状態：TODO
- 優先度：P0
- 見積もり：5人日
- 対応要件：[09](../../../requirements/09-interface-and-artifacts.md) 16.4、[13](../../../requirements/13-decisions.md) B-04
- 対応AC：AC-10、AC-13、AC-18、AC-20、AC-21
- 親チケット：AWOP-09-10
- 依存：AWOP-13-07、AWOP-02-07、B-04 Revision 1

## 目的

重要な状態変更と外部書き込みを共通Schemaで追記保存し、通常の更新APIから変更できないAudit Storeを作る。

## 対象

- [ ] Event ID、Project、Actor、Subject、Task、Execution、Operation、結果、時刻を共通Schemaとして定義する
- [ ] PostgreSQLの追記Tableと必要なIndexを定義する
- [ ] Audit Eventのappend操作を実装する
- [ ] 通常の更新／削除APIからAudit Eventを変更できない境界を作る
- [ ] Secret、Token、Raw Payloadを記録しない入力制約を定義する
- [ ] Project Scopeを必須Fieldとして保存する
- [ ] B-04のArtifact lifecycle（予定化、解除、成功、失敗、再試行）を表すAudit Eventを追記専用で保存する
- [ ] 添付本体削除後のArtifact MetadataとAudit EventをProject存続中保持する

## 対象外

- 各Domainからの必須Event接続
- 検索・詳細表示API
- 汎用BI基盤、B-04のProject削除時Policyの変更、B-07 Revision 1で承認済みの外部Provider選択の変更・追加
- B-07承認を根拠にした契約、購入、Account／Resource作成、Credential発行、Data Upload、外部設定変更、削除

## 受け入れ条件

- [ ] 共通SchemaでAudit Eventを追記保存できる
- [ ] Audit Eventを通常の更新APIで上書き・削除できない
- [ ] Project ScopeなしのEventを保存できない
- [ ] Secret、Token、Raw PayloadをAudit本文へ記録しない
- [ ] B-04 lifecycle Eventを自動削除せず、削除後Metadataの必須項目を保持する

## 検証

- [ ] Schema契約Test
- [ ] Append-only Integration Test
- [ ] 更新／削除、Project欠落、Secret／Raw Payloadの否定Test
- [ ] B-04 lifecycle Eventと削除後Metadata保持のSchema／Append-only Test

## 実装メモ

初期リリースはPostgreSQLの追記Tableと必要なIndexに限定する。Event Busや分析基盤を追加せず、C1が各DomainのEventと検索を接続する。B-04のProject存続中保持をStoreの削除境界に反映する。B-07 Revision 1で外部Backup ProviderはAmazon S3 Standard東京（Region code `ap-northeast-1`）として選択済みだが、C0は外部操作を実行せず、選択条件の参照とAudit Storeの契約に限る。契約、Bucket／Resource作成、IAM・Credential発行、Backup Data Upload、外部設定変更は、対象Resource、送信Data、費用、副作用を示した個別明示承認後にだけ行う。
