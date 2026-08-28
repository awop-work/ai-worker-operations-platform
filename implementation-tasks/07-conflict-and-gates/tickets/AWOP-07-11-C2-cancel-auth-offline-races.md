# AWOP-07-11-C2: Cancel認可・Offline・競争試験

- 状態：TODO
- 優先度：P0
- 見積もり：4人日
- 対応要件：[07 競合、範囲変更、Human Gate](../../../requirements/07-conflict-and-gates.md) 節12.5
- 対応AC：AC-08、AC-18
- 親チケット：AWOP-07-11
- 依存：AWOP-07-11-C0、AWOP-07-11-C1

## 目的

Offline、停止ACK喪失、late Result、同時Cancelを再現し、中央Queueを無期限に待機させずstale更新を拒否する。

## 対象

- [ ] Cancel認可とAuditを検証する
- [ ] Offline Runner時の中央処理を検証する
- [ ] 停止ACK喪失、late Result、同時Cancelを試験する
- [ ] 再接続時に旧process終了を要求する

## 受け入れ条件

- [ ] Offlineでも中央Queueを無期限待機させない
- [ ] late Resultで状態を進めない
- [ ] 同時Cancelで終端を重複適用しない

## 検証

- [ ] Offline／Race障害Test
