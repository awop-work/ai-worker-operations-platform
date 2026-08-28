# AWOP-08-07-C1: 増分一致判定とBaseline適用

- 状態：TODO
- 優先度：P0
- 見積もり：5人日
- 対応要件：[08 MapとRepository解析](../../../requirements/08-maps.md) 節13.4、13.5、13.12
- 対応AC：AC-09、AC-12、AC-14
- 親チケット：AWOP-08-07
- 依存：AWOP-08-07-C0

## 目的

Git差分、検証Snapshot、Verified Impactが一致する場合だけ新Map Versionを適用し、不一致・Node不明をApproval候補へ送る。

## 対象

- [ ] Git差分／Snapshot／Verified Impact一致を判定する
- [ ] 一致時に新Map Versionを適用する
- [ ] 不一致／Node未確定をMap Change Approval候補へ送る
- [ ] 増分失敗時のWAITINGと再試行を扱う

## 受け入れ条件

- [ ] 三者一致時だけ自動適用する
- [ ] 新Map Versionを確認時Remote Commitへ対応させる
- [ ] 増分失敗時に旧Baselineを壊さない

## 検証

- [ ] Snapshot不一致、rename、部分失敗障害Test
