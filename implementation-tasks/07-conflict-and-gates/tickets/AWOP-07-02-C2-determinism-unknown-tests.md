# AWOP-07-02-C2: 決定性・未知範囲・Property Test

- 状態：TODO
- 優先度：P0
- 見積もり：4人日
- 対応要件：[07 競合、範囲変更、Human Gate](../../../requirements/07-conflict-and-gates.md) 節10.1、10.3、10.7
- 対応AC：AC-05、AC-15
- 親チケット：AWOP-07-02
- 依存：AWOP-07-02-C0、AWOP-07-02-C1

## 目的

未知Nodeや部分解析を安全側へ倒し、判定の対称性・決定性をProperty Testで固定する。

## 対象

- [ ] 不明範囲をNO_CONFLICTにしない結果を定義する
- [ ] 入力順変更に対する対称性を検証する
- [ ] 同一Snapshotの決定性を検証する
- [ ] 未知Node、部分解析、削除と追加を試験する

## 受け入れ条件

- [ ] 対象または意味関係が不明な場合にNO_CONFLICTを返さない
- [ ] 入力順により結果が変わらない
- [ ] 同じSnapshotへ同じ結果を返す

## 検証

- [ ] Property Test
- [ ] 未知Node・部分解析の否定Test
