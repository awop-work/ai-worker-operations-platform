# AWOP-07-12-C0: PR Close・Remote Branch削除Orchestration

- 状態：TODO
- 優先度：P0
- 見積もり：5人日
- 対応要件：[07 競合、範囲変更、Human Gate](../../../requirements/07-conflict-and-gates.md) 節12.5
- 対応AC：AC-18
- 親チケット：AWOP-07-12
- 依存：AWOP-07-11、IP-04のFinalizerとGit内容照合

## 目的

Cancel Reviewでキャンセルを選択した未統合Taskについて、FinalizerへPR CloseとTask専用Remote Branch削除を依頼し、実状態確認までCANCELINGを維持する。

## 対象

- [ ] open PR Close Commandを発行する
- [ ] Task専用Remote Branch削除Commandを発行する
- [ ] Operation ID、Snapshot、Remote refを固定する
- [ ] Remote確認までReservationを維持する

## 受け入れ条件

- [ ] Remote操作をFinalizerだけへ依頼する
- [ ] PR Close／Branch削除確認前にCANCELEDへ進めない
- [ ] Git操作実装をIP-07へ複製しない

## 検証

- [ ] Mock Finalizer Integration Test
