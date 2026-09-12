# AWOP-03-05-D1: Requester Approval・APPROVED Transaction

- 状態：DONE
- 優先度：P0
- 見積もり：4人日
- 対応要件：`requirements/03-request-contract.md` 6.3、6.5、`requirements/13-decisions.md` A-16
- 対応AC：AC-01
- 親チケット：AWOP-03-05
- 依存：AWOP-03-05-D0、AWOP-03-01、AWOP-03-04、AWOP-02-07

## 目的

D0の最新承認待ちContract Versionに対するRequesterの判断を独立Approvalとして記録し、Approval作成とRequestのAPPROVED遷移を一つのTransactionで確定する。

## 対象

- [x] Requesterだけが最新の承認待ちVersionを承認できる認可を実装する
- [x] ApprovalへVersion、Requester、判断、日時を固定する
- [x] Approval作成とRequestのAPPROVED遷移を同一Transactionで処理する
- [x] 同時承認で有効なApprovalを一件に限定する
- [x] 古いVersionへの承認を拒否する
- [x] 初回承認と再承認をHuman Gateから分離してAuditへ記録する
- [x] ApprovalなしのVersionをTask作成へ利用できない境界を提供する

## 対象外

- Human Gate、Task作成後の再計画
- 承認画面、Runner、Map、Cancel、横断E2E

## 受け入れ条件

- [x] Requesterだけが最新の承認待ちVersionを承認できる
- [x] 同時承認で有効なApprovalが一件だけ作られる
- [x] ApprovalとRequest APPROVED遷移が原子的に確定する
- [x] ApprovalなしのVersionをTask作成へ利用できない
- [x] ConversationをApprovalや公開Contractへ複製しない

## 検証

- [x] DB／API Integration Test
- [x] 他人承認、古いVersion、二重承認の否定Test
- [x] Transaction rollbackとAuditのTest

## 実装メモ

ApprovalはD0のContract Versionを参照する独立Recordとし、Contract本文へ承認状態を上書きしない。Human Gateは領域07へ残す。

## Coordinator受入記録（2026-09-11）

- `awop-control-plane` のPR #4はhead `c316cef`からmerge commit `a490341`として`main`へ統合済みであり、現在のRuntime `main`（`b32fc9e`）にも含まれる。
- PR #4にはApproval Store、Approval API、D1 Unit／DB Integration Testが含まれ、CI run `34532029094`の通常checkと`AWOP-03-05 D0/D1 database integration gate`が成功した。
- AWOP-03-05-R1、R2、R3はいずれもDONEで、D1のRequester-only、同時承認、古いVersion拒否、原子的遷移、Audit、rollbackの受入条件をマージ済み成果と突合した。
