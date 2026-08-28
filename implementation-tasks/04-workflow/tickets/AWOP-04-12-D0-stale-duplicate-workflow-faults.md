# AWOP-04-12-D0: stale・重複・逆順Workflow障害試験

- 状態：TODO
- 優先度：P0
- 見積もり：5人日
- 対応要件：`requirements/03-request-contract.md` 5.1、`requirements/04-workflow.md` 7.1〜7.9
- 対応AC：AC-08、AC-13、AC-14、AC-17
- 親チケット：AWOP-04-12
- 依存：AWOP-04-01〜AWOP-04-11

## 目的

Command、Result、Eventの重複・逆順と旧Execution／Version／復元世代を結合環境で再現する。

## 対象

- [ ] Command／Result／Eventの重複と逆順を再現する
- [ ] 旧Execution、古いVersion、古い復元世代を再現する
- [ ] Timeout、Retry上限、Worker異常終了を再現する

## 受け入れ条件

- [ ] stale／重複入力で状態を二重更新しない
- [ ] Retry上限後にExecutionを作り続けない
- [ ] 既存Harnessを再利用する

## 検証

- [ ] Workflow／DB並行Test
