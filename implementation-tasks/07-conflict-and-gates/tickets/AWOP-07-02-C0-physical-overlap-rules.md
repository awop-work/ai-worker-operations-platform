# AWOP-07-02-C0: 物理範囲READ／WRITE判定

- 状態：TODO
- 優先度：P0
- 見積もり：4人日
- 対応要件：[07 競合、範囲変更、Human Gate](../../../requirements/07-conflict-and-gates.md) 節10.1、10.3、10.7
- 対応AC：AC-05、AC-15
- 親チケット：AWOP-07-02
- 依存：AWOP-07-01、AWOP-08-03

## 目的

File・Node単位のREAD／WRITE重なりを副作用なし関数で判定する。

## 対象

- [ ] READ/READを実行可能とする
- [ ] READ/WRITE、WRITE/WRITEの同一対象を排他する
- [ ] File、Node、追加、変更、削除の重なりを比較する

## 受け入れ条件

- [ ] READ同士を競合にしない
- [ ] 同じ対象へのREAD/WRITE、WRITE/WRITEを同時実行可にしない
- [ ] 同じSnapshotへ同じ結果を返す

## 検証

- [ ] 判定表Unit Test
