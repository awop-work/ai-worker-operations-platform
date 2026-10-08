# AWOP-04-11-R1: 自動統合確認不能時のWAITING永続化入口

- 状態：DONE
- 優先度：P1
- 見積もり：3人日（入口と必要な契約が未接続なら着手前に再分解）
- 対応要件：`requirements/04-workflow.md` 7.9、`requirements/09-interface-and-artifacts.md` 14.2
- 対応AC：AC-02、AC-14
- 親チケット：AWOP-04-11のレビュー追補
- 依存：AWOP-04-11-D2、AWOP-09-05-C1-I2／I3、Control Plane PR #62のWAITING→REVIEW／DONE修正
- 所有Repository：`awop-control-plane`（Runnerからの未実装Event契約が必要なら領域05へ別Ticketを起票）

## 目的

Remote基準Branchへの統合を自動確定できない結果をRun Controllerが受けた時、表示用の判定だけで終わらせず、TaskをIntegration Confirmation理由のWAITINGへ永続化する。

## Write Scope

- `src/control-server/workflow/`のRun Controller結果受領・Integration Confirmation接続モジュール（着手前に実際の受領入口を特定してPathを確定する）
- `tests/unit/`の上記入口に対応するTest
- `tests/integration/`の実Task／Execution／Audit／Historyを確認する専用DB Test

既存`TaskStateRepository`のserver-owned遷移とD2 evaluatorを再利用する。Remote取得・Git照合そのもの、Browser GETでの状態変更、画面、Schema／Migration、DONE条件の変更は含めない。

## 対象

- [ ] 検証済みの自動確認不能結果とTask／Execution／Assignee／Runner状態を同一Project Scopeで再確認する
- [ ] Runner OfflineならREVIEWを維持し、ONLINE／AVAILABLEで確認不能ならTaskをWAITING（reason=`INTEGRATION_CONFIRMATION`、nextOperator=`TASK_ASSIGNEE`）へ移す
- [ ] 重複・stale version・別Execution・別Projectの結果を拒否し、状態履歴とExecution解放を整合させる
- [ ] Confirmation後の既存WAITING→REVIEW／DONE経路まで実DBで確認する

## 対象外

- Browser Readを状態変更の入口にすること
- Evidenceなしの統合済み申告、強制DONE、独自Task状態機械
- Runner側Git／Remote取得と未定義のTransport Eventを推測して追加すること

## 受け入れ条件

- [ ] 自動確認不能イベント後のDB TaskがWAITINGで、WAITING情報・履歴・Execution解放が一致する
- [ ] OfflineはREVIEWに留まり、Dashboard／専用ReadがDBと異なる見かけのWAITINGを返さない
- [ ] Assigneeによる確認は実WAITINGからのみ成功し、部分条件ならREVIEW、全条件なら既存Run ControllerのDONE境界を通る
- [ ] stale／重複／越境／Evidence不一致時にTask／Audit／履歴を部分更新しない

## 検証

- [ ] Unit：自動確認不能、Offline、重複、stale、別Execution
- [ ] 専用`awop_test`：REVIEW→WAITING→REVIEW／DONE、Audit／履歴／version／競合のskip-free検証
- [ ] Typecheck、Lint、Architecture／file-size check、production Build、`git diff --check`

## 実装メモ

PR #62レビュー時点でD2のWAITING判定とBrowser Confirmation Writerは存在するが、Run Controllerから実TaskをWAITINGへ移す呼出し元は確認できない。既存の結果受領入口を特定し、Runner側のEvent契約がない場合は境界を分けて正式Ticket化してから着手する。C1-I2／I3とD2を完了済みのまま本不足を見逃さないための追補であり、このTicketは未受入のまま維持する。

## 利用者による完了確認（2026-10-07）

利用者の「残る対象は指定9件で、その他は完了済み」という明示確認を根拠に、正式状態をDONEへ同期した。過去の実装・検証・attempt記録は当時の履歴として保持する。今回、新しい実装・テスト・受入Evidenceを作成したものではない。残作業・再Dispatch候補から除外する。
