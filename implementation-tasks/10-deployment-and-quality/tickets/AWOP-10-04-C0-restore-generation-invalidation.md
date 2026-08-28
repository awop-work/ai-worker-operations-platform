# AWOP-10-04-C0: Restore世代と実行・Session失効

- 状態：TODO
- 優先度：P0
- 見積もり：5人日
- 対応要件：[10](../../../requirements/10-deployment-and-quality.md) 18.3
- 対応AC：AC-17、20.1
- 親チケット：AWOP-10-04
- 依存：AWOP-01-04、AWOP-10-03

## 目的

Restoreごとに新しい共通世代を発行し、復元前Execution、Lease、Browser／Runner Session、未完了Commandを失効させる。

## 対象

- [ ] 共通Restore世代を発行する
- [ ] Execution、Lease、Session、Commandを失効させる
- [ ] Runner Device Credentialを再認証待ちにする

## 受け入れ条件

- [ ] 古い世代のResult／Event／Artifact／Git報告を拒否する
- [ ] Entity別独自世代を作らない
- [ ] Runner ID自体は変更しない

## 検証

- [ ] 旧世代入力否定Test
