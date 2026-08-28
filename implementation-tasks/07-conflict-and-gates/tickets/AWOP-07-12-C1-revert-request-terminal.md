# AWOP-07-12-C1: 統合済み変更Revert Requestと終端

- 状態：TODO
- 優先度：P0
- 見積もり：5人日
- 対応要件：[07 競合、範囲変更、Human Gate](../../../requirements/07-conflict-and-gates.md) 節12.5
- 対応AC：AC-18
- 親チケット：AWOP-07-12
- 依存：AWOP-07-12-C0

## 目的

基準Branchへ統合済みの変更は直接RevertせずRevert用Requestを作成し、その統合確認後に元Taskを終端する。

## 対象

- [ ] 統合済み判定時にRevert用Requestを作る
- [ ] 基準Branch直接Revertを禁止する
- [ ] Revert統合までReservationを維持する
- [ ] Revert統合後に元Taskを終端する

## 受け入れ条件

- [ ] 統合済み変更を直接削除／巻き戻ししない
- [ ] Revert統合前にReservationを解放しない
- [ ] 元TaskとRevert Requestの関連を追跡できる

## 検証

- [ ] Revert経路Integration Test
