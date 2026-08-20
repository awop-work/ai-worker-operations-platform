# AWOP-12-07: Backup、Security、Egress否定試験

- 状態：TODO
- 優先度：P0
- 見積もり：3人日
- 対応要件：[12](../../../requirements/12-acceptance-scenarios.md) AC-10、AC-17、AC-20、AC-21、20.1
- 対応AC：AC-10、AC-17、AC-20、AC-21、20.1
- 依存：AWOP-09、AWOP-10

## 目的

Project越境、Secret送信、未許可通信、Backup巻き戻しを横断E2Eで拒否する。

## 対象

- [ ] 参加前、退出後、別ProjectのAccessを試す
- [ ] Secret、未検査Artifact、未許可Providerと宛先を送信する
- [ ] Backup復元後に古いCredentialとResultを送る

## 対象外

- 外部Penetration Test

## 受け入れ条件

- [ ] 対象データと存在を取得できない
- [ ] Secretと未許可通信が外部へ出ない
- [ ] 復元前のSession、Credential、Command、Resultを受理しない

## 検証

- [ ] Multi-tenant否定E2E
- [ ] SecretとEgress否定E2E
- [ ] Restore世代E2E

## 実装メモ

合成したSecretとTest用Credentialだけを使う。実Credentialや非公開Repositoryの内容をFixtureへ含めない。
