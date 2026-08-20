# AWOP-12-04: 同時実行とstale障害注入

- 状態：TODO
- 優先度：P0
- 見積もり：4人日
- 対応要件：[12](../../../requirements/12-acceptance-scenarios.md) AC-03、AC-07、AC-15、AC-17
- 対応AC：AC-03、AC-07、AC-15、AC-17
- 依存：AWOP-04、AWOP-06、AWOP-07

## 目的

同時受領、競合判定、重複と逆順Event、古いVersionを実際の競争状態で検証する。

## 対象

- [ ] 同一Taskと重なるTaskをBarrierで同時受領する
- [ ] 重複、逆順、遅延Resultを注入する
- [ ] 古いContract、Map、Execution、復元世代を送信する

## 対象外

- Domain Unit Testの再実装

## 受け入れ条件

- [ ] 有効Claimと重なるReservationが一件だけ成立する
- [ ] 古い入力から状態、Artifact、Git操作を更新できない
- [ ] 同じ機械入力は同じ判定結果になる

## 検証

- [ ] DB並行E2E
- [ ] Event順序障害Test
- [ ] 実行結果とAuditの確認

## 実装メモ

領域01と13のDB Test Harnessを再利用し、試験専用のLock機構は追加しない。
