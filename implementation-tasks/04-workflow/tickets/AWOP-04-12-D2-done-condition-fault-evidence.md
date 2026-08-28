# AWOP-04-12-D2: DONE条件欠落とWorkflow Evidence

- 状態：TODO
- 優先度：P0
- 見積もり：4人日
- 対応要件：`requirements/04-workflow.md` 7.1〜7.9
- 対応AC：AC-08、AC-13、AC-14、AC-17
- 親チケット：AWOP-04-12
- 依存：AWOP-04-12-D0、AWOP-04-12-D1

## 目的

DONE条件を一件ずつ欠落させてREVIEW／WAITINGに留まることを確認し、Workflow領域Evidenceとして結果を記録する。

## 対象

- [ ] DONE条件を一件ずつ欠落させる
- [ ] 結果をWorkflow Evidenceとして記録する
- [ ] Test専用Frameworkを作らず既存Mockを再利用する

## 受け入れ条件

- [ ] 条件欠落時にDONEへ進まない
- [ ] 障害試験結果を対象Execution／Snapshotへ追跡できる
- [ ] Release E2EをこのTicketへ取り込まない

## 検証

- [ ] DONE条件否定Integration Test
