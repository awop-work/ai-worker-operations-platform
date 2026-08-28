# AWOP-09-05-C2: Map Change Approval画面

- 状態：TODO
- 優先度：P0
- 見積もり：4人日
- 対応要件：[09](../../../requirements/09-interface-and-artifacts.md) 14.1、14.3、16
- 対応AC：AC-09、AC-12
- 親チケット：AWOP-09-05
- 依存：AWOP-09-05-C0、AWOP-08-09

## 目的

Mapの不一致・Node同一性未確定時だけMap Change Approvalを表示し、必要項目に限定した判断画面を提供する。

## 対象

- [ ] Change Set、理由、Evidenceを表示する
- [ ] 承認／却下／差し戻しを接続する
- [ ] 通常一致更新ではApproval UIを表示しない

## 受け入れ条件

- [ ] Map不一致時だけApprovalを表示する
- [ ] 汎用Graph Editorを作らない
- [ ] Integration Confirmationとは別操作として扱う

## 検証

- [ ] Map Change Approval UI Test
