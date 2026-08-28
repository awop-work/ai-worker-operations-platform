# AWOP-10-04: Restore世代と旧認証の失効

- 状態：TODO
- 優先度：P0
- 見積もり：10人日
- 対応要件：[10](../../../requirements/10-deployment-and-quality.md) 18.3
- 対応AC：AC-17、20.1
- 依存：AWOP-01-04、AWOP-10-03

## 目的

Backup復元後に、復元前のSession、Credential、Command、Resultを新しい状態へ混入させない。

## 対象

- [ ] Restoreごとに新しい復元世代を発行する
- [ ] Execution、Lease、Browser Session、Runner Session、未完了Commandを失効させる
- [ ] Runner Device Credentialを再認証待ちにする

## 対象外

- Runner IDの変更
- 復元前Executionの自動再開

## 受け入れ条件

- [ ] 実行中だったTaskをWAITINGにする
- [ ] 古い世代のResult、Event、Artifact、Git報告を拒否する
- [ ] Browser利用者へ再Loginを要求する

## 検証

- [ ] Backup巻き戻しTest
- [ ] 古いSessionとCredentialの否定Test
- [ ] 復元途中失敗のTest

## 実装メモ

復元世代は共通の整数またはIDとして比較し、Entityごとの独自世代を作らない。

## 分割済み子チケット

| 子 | 人日 | 依存 | 状態 |
| --- | ---: | --- | --- |
| [AWOP-10-04-C0](./AWOP-10-04-C0-restore-generation-invalidation.md) | 5 | 親の先行依存 | TODO |
| [AWOP-10-04-C1](./AWOP-10-04-C1-restore-waiting-relogin-tests.md) | 5 | C0 | TODO |

合計10人日。C0→C1の順で進め、共通Restore世代を正本とする。
