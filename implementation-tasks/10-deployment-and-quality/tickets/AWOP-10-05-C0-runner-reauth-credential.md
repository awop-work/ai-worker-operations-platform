# AWOP-10-05-C0: Restore後Runner再認証

- 状態：TODO
- 優先度：P0
- 見積もり：4人日
- 対応要件：[10](../../../requirements/10-deployment-and-quality.md) 18.3
- 対応AC：AC-08、AC-17
- 親チケット：AWOP-10-05
- 依存：AWOP-05-09、AWOP-10-04

## 目的

Runner IDを維持したまま再認証し、新Credential発行完了までCommand開始を禁止する。

## 対象

- [ ] Runner ID維持の再認証を実装する
- [ ] 新Credentialを発行する
- [ ] 再認証前Commandを拒否する
- [ ] 通常再接続Reconcilerを再利用する

## 受け入れ条件

- [ ] 再認証前RunnerからCommandを開始できない
- [ ] Restore専用Reconcilerを別実装しない
- [ ] 旧Credentialを再利用しない

## 検証

- [ ] Credential再発行Test
