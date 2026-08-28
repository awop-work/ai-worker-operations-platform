# AWOP-07-07-C1: Human Gate承認者・差し戻し・再提出

- 状態：TODO
- 優先度：P0
- 見積もり：5人日
- 対応要件：[07 競合、範囲変更、Human Gate](../../../requirements/07-conflict-and-gates.md) 節10.6、12.4
- 対応AC：AC-04、AC-11、AC-22
- 親チケット：AWOP-07-07
- 依存：AWOP-07-07-C0

## 目的

判断内容ごとの承認者を選び、差し戻しの不足情報・必要作業・再提出条件と同一Gate上の履歴を管理する。

## 対象

- [ ] 判断内容ごとの最初の承認者を選ぶ
- [ ] 差し戻しの不足情報、必要作業、Evidence、再提出条件を保存する
- [ ] 同じGateへの再提出と承認者履歴を保持する
- [ ] 承認後にContract、Plan、Impact、競合再確認Commandを発行する

## 受け入れ条件

- [ ] AI Worker／Supervisorを承認者にしない
- [ ] 対応Task完了だけで差し戻しGateを承認しない
- [ ] 承認後も実行条件を再確認する

## 検証

- [ ] 承認者選択・再提出Unit Test
