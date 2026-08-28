# AWOP-07-05-C0: FIFO WAITING規則

- 状態：TODO
- 優先度：P0
- 見積もり：4人日
- 対応要件：[07 競合、範囲変更、Human Gate](../../../requirements/07-conflict-and-gates.md) 節10.2、10.4、10.7、12.3
- 対応AC：AC-04、AC-15
- 親チケット：AWOP-07-05
- 依存：AWOP-07-03、AWOP-06-05

## 目的

順番に実行すれば両立するTaskだけをQueue投入日時に基づくWAITING_FOR_TURNへ分類する。

## 対象

- [ ] WAITING_FOR_TURNとQueue順を定義する
- [ ] 両立可能WRITEと仕様競合を区別する
- [ ] 先行Task保留時の順番譲渡を扱う
- [ ] Queue日時維持／末尾再投入規則を定義する

## 受け入れ条件

- [ ] 両立しない仕様競合をFIFO待ちだけで解除しない
- [ ] 通常FIFO待ちにHuman Gateを作らない
- [ ] Queue順の根拠を追跡できる

## 検証

- [ ] FIFO分類Unit Test
