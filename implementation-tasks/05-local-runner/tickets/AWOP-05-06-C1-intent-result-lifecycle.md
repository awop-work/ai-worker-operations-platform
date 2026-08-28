# AWOP-05-06-C1: IntentとResult lifecycle

- 状態：TODO
- 優先度：P0
- 見積もり：4人日
- 対応要件：[05 Local Runner](../../../requirements/05-local-runner.md) 節8.4、8.6
- 対応AC：AC-08、20.1共通安全確認
- 親チケット：AWOP-05-06
- 依存：AWOP-05-06-C0

## 目的

副作用開始前のIntentと完了後のResultをJournalへ順序付きで保存し、外部操作の不明状態を表現できるようにする。

## 対象

- [ ] 副作用開始前にIntentを保存する
- [ ] 完了後にResultとpre/post状態を保存する
- [ ] Command、Test、Git外部操作の通知済み状態を記録する
- [ ] 結果未確定時にUNKNOWNを維持する

## 対象外

- Server側Command outbox
- Git外部操作の実状態Reconcile
- crash障害注入

## 受け入れ条件

- [ ] Intent保存前に副作用を開始しない
- [ ] Result保存後に同じOperationの結果を再利用できる
- [ ] Git外部操作の結果がUNKNOWNの場合に成功扱いしない

## 検証

- [ ] 状態遷移のUnit Test
- [ ] Intent／Result永続化のIntegration Test
