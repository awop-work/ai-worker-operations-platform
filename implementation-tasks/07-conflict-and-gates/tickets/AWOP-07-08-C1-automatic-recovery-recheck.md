# AWOP-07-08-C1: Blocker自動回復と最新条件再確認

- 状態：TODO
- 優先度：P0
- 見積もり：4人日
- 対応要件：[07 競合、範囲変更、Human Gate](../../../requirements/07-conflict-and-gates.md) 節12.1から12.3
- 対応AC：AC-07、AC-11
- 親チケット：AWOP-07-08
- 依存：AWOP-07-08-C0

## 目的

Runner再接続、依存完了、承認反映など機械判定できるBlockerだけを自動回復し、最新条件確認後に新Executionへ進める。

## 対象

- [ ] Runner再接続、依存完了、承認反映の回復を接続する
- [ ] 仕様、権限拡大、競合、範囲追加はHuman Gateへ残す
- [ ] Queue日時と新Execution作成規則を適用する
- [ ] 承認者不在時の専用Blockerを作る

## 受け入れ条件

- [ ] 機械判定できるBlockerだけを自動解除する
- [ ] 仕様判断等を自動解除しない
- [ ] 解決後も最新条件を確認して新Executionを作る

## 検証

- [ ] 依存完了、Runner再接続、Gate判断Integration Test
