# AWOP-09-02: Runner Commandの耐久送信と再送

- 状態：TODO
- 優先度：P0
- 見積もり：12人日
- 対応要件：[09](../../../requirements/09-interface-and-artifacts.md) 15.1
- 対応AC：AC-08、AC-13、AC-17、20.1
- 依存：AWOP-01-04、AWOP-05-06、AWOP-09-01

## 目的

Control Server再起動や通信切断があっても、同じ論理操作を一度だけRunnerへ適用できるようにする。

## 対象

- [ ] Operation ID、Payload Digest、対象Execution、復元世代を送信前に保存する
- [ ] 未通知Commandを再送し、Runnerの保存済みResultを再取得する
- [ ] Git操作の通知喪失時は実状態照合へ切り替える

## 対象外

- Runner側Operation Journal
- Git操作そのものの実行

## 受け入れ条件

- [ ] 同じIDと同じ内容の再送で副作用が増えない
- [ ] 同じIDと異なる内容を拒否してAuditへ残す
- [ ] 古いExecution、Session、復元世代のResultを適用しない

## 検証

- [ ] Server再起動前後の再送Test
- [ ] 重複、逆順、遅延ResultのIntegration Test
- [ ] Git結果通知喪失のReconcile Test

## 実装メモ

送信の耐久化にはAWOP-01で決めたTransaction境界を使い、別のQueue基盤を追加しない。

## 分割済み子チケット

| 子 | 人日 | 依存 | 状態 |
| --- | ---: | --- | --- |
| [AWOP-09-02-C0](./AWOP-09-02-C0-durable-command-outbox.md) | 4 | AWOP-01-04、AWOP-05-06、AWOP-09-01 | TODO |
| [AWOP-09-02-C1](./AWOP-09-02-C1-result-replay-stale-guard.md) | 4 | C0、AWOP-05-06 | TODO |
| [AWOP-09-02-C2](./AWOP-09-02-C2-git-notification-reconcile.md) | 4 | C0、C1 | TODO |

合計12人日。C0→C1→C2の順で進め、Git外部操作の通知喪失は一般Command再送と分離する。
