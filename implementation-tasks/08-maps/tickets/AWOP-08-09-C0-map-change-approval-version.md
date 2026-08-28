# AWOP-08-09-C0: Map Change ApprovalとVersion競合

- 状態：TODO
- 優先度：P0
- 見積もり：5人日
- 対応要件：[08 MapとRepository解析](../../../requirements/08-maps.md) 節13.5、13.9
- 対応AC：AC-09、AC-12
- 親チケット：AWOP-08-09
- 依存：AWOP-08-07、AWOP-08-08、AWOP-07-07

## 目的

自動適用できないChange SetをEvidence付きApprovalへ送り、最新Map Version／Remote Commit確認後だけ適用する。

## 対象

- [ ] Approval対象、理由、Evidenceを保存する
- [ ] Task Assigneeを最初の承認者にする
- [ ] Requester／Project Adminへの再エスカレーションを扱う
- [ ] 承認／却下／差し戻し後の更新を接続する
- [ ] stale Change Setを拒否し再計算要求を作る

## 受け入れ条件

- [ ] 通常一致更新にApprovalを作らない
- [ ] EvidenceなしでBaselineへ適用しない
- [ ] 承認後も最新Map VersionとRemote Commitを確認する

## 検証

- [ ] Approval条件／Version競合Test
