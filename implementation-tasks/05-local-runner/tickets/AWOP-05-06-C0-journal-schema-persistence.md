# AWOP-05-06-C0: Operation Journal Schemaと永続化

- 状態：TODO
- 優先度：P0
- 見積もり：4人日
- 対応要件：[05 Local Runner](../../../requirements/05-local-runner.md) 節8.4、8.6
- 対応AC：AC-08、20.1共通安全確認
- 親チケット：AWOP-05-06
- 依存：AWOP-05-05、IP-01のOperation ID契約

## 目的

受信したOperationと実行結果を再起動後も追跡できるJournal Schemaと永続化境界を固定する。

## 対象

- [ ] operation ID、payload hash、Task、Execution、Session、復元世代を保存する
- [ ] RECEIVED、STARTED、SUCCEEDED、FAILED、UNKNOWNを表現する
- [ ] Journalの作成、読取、更新を耐久化する

## 対象外

- 副作用IntentとResultの実行順制御
- 重複受信時の再送判定
- crash障害注入

## 受け入れ条件

- [ ] Runner再起動後も受信済みoperation IDと状態を参照できる
- [ ] payload hashと実行Identityを同じJournal Recordから検証できる
- [ ] 不正な状態値や必須Identity欠落を保存できない

## 検証

- [ ] Journal SchemaのUnit Test
- [ ] 永続化と再起動読取のIntegration Test
