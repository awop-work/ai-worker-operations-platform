# AWOP-09-09-C1: 伏字Previewと再検査

- 状態：TODO
- 優先度：P0
- 見積もり：4人日
- 対応要件：[09](../../../requirements/09-interface-and-artifacts.md) 16.3
- 対応AC：AC-10、AC-21
- 親チケット：AWOP-09-09
- 依存：AWOP-09-09-C0

## 目的

隔離された送信データを伏字化して利用者へPreviewし、編集後の内容を新しい送信候補として再検査できるようにする。

## 対象

- [ ] 隔離データから伏字候補を作る
- [ ] 伏字後Previewを表示できる形へする
- [ ] 編集／伏字後のデータを再検査する
- [ ] 元の未検査データを再送対象へ戻さない

## 対象外

- Secretの自動失効
- 汎用Scanner Plugin基盤

## 受け入れ条件

- [ ] 伏字後データも再検査成功前にServerへ送らない
- [ ] PreviewでRaw Secretを新たなLogへ記録しない
- [ ] 元データと再検査済みデータを区別できる

## 検証

- [ ] 伏字と再検査のUnit Test
- [ ] Preview経路のUI Test
