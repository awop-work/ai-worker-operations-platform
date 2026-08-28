# AWOP-09-09-C0: Artifact Secret検査と隔離

- 状態：TODO
- 優先度：P0
- 見積もり：4人日
- 対応要件：[09](../../../requirements/09-interface-and-artifacts.md) 16.3
- 対応AC：AC-10、AC-21
- 親チケット：AWOP-09-09
- 依存：AWOP-05-05、AWOP-09-08

## 目的

自動Artifactと手動添付を送信直前に検査し、未検査・Secret検出・検査失敗のデータをRunner内へ隔離する。

## 対象

- [ ] Artifact送信直前のSecret Scanner入力を定義する
- [ ] 既知形式Secretを検出する
- [ ] 未検査、検出あり、検査失敗をServer送信不可にする
- [ ] 検出／失敗データをRunner内へ隔離する

## 対象外

- Repository全体Scan
- Secret自動失効、外部Vault連携
- 伏字後Previewと再送

## 受け入れ条件

- [ ] 未検査、検出あり、検査失敗のデータをServerへ送らない
- [ ] Scanner失敗を検査成功として扱わない
- [ ] AI Workerの実行継続と必須Artifact完了条件を分離できる

## 検証

- [ ] 既知形式Secret検出Test
- [ ] Scanner異常の否定Test
