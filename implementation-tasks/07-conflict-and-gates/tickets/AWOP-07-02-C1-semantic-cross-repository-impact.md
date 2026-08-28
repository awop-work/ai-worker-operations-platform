# AWOP-07-02-C1: 意味範囲とRepository横断判定

- 状態：TODO
- 優先度：P0
- 見積もり：4人日
- 対応要件：[07 競合、範囲変更、Human Gate](../../../requirements/07-conflict-and-gates.md) 節10.1、10.3、10.7
- 対応AC：AC-05、AC-15
- 親チケット：AWOP-07-02
- 依存：AWOP-07-02-C0

## 目的

API、Data、機能の意味上の影響とRepository横断契約を比較し、Repositoryが違うだけでNO_CONFLICTにしない。

## 対象

- [ ] API、Data、機能の重なりを比較する
- [ ] Repositoryをまたぐ同一API契約とData Modelを比較する
- [ ] 物理対象と意味影響が独立する場合を区別する
- [ ] 両立可否を判断する材料を返す

## 受け入れ条件

- [ ] Repository差だけをNO_CONFLICTの根拠にしない
- [ ] 同一契約を目指す変更と両立しない変更を区別する材料を返す
- [ ] 不明な意味関係を確定情報へ変換しない

## 検証

- [ ] Repository横断fixture Test
