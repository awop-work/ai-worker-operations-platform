# AWOP-03-05-D1: Requester Approval・APPROVED Transaction

- 状態：DONE
- 優先度：P0
- 見積もり：4人日
- 対応要件：`requirements/03-request-contract.md` 6.3、6.5、`requirements/13-decisions.md` A-16
- 対応AC：AC-01
- 親チケット：AWOP-03-05
- 依存：AWOP-03-05-D0、AWOP-03-01、AWOP-03-04、AWOP-02-07

## Write Scope

- `src/control-server/persistence/task-contract-approval/`のRequester Approval、APPROVED遷移、承認済みVersion読取り境界だけ（D0のVersion Store、既存Request Repository、既存Audit Appendを利用する）
- `src/control-server/request/request-api.ts`のApproval操作への接続部分だけ
- `src/app/api/projects/[projectId]/requests/[requestId]/approval/route.ts`のRequester承認APIだけ
- `tests/unit/awop-03-05-d1-requester-approval.test.ts`
- `tests/integration/awop-03-05-d1-requester-approval.test.ts`
- `tsconfig.repository-remaining.json`の本TicketのSource／Test include追加部分だけ
- `implementation-tasks/summaries/AWOP-03-05-D1/`のうち担当Workerが本Ticket用に新規作成するSummaryだけ

既存のTask Contract Schema、D0 Version Store本体、Request Repository／Conversation API、既存Audit Store／Contract、Prisma Schema／適用済みMigration、Human Gate、Task作成後の再計画、Runner、Map、Cancel、UI、横断E2E、共有設定やPackageは変更しない。Approvalの同時実行制御は既存Project／RequestのTransaction境界とVersion検査を利用し、SchemaやMigrationの追加が必要になった場合は実装を広げずCoordinatorへ返す。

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

## Coordinator Review（2026-09-09）

- 実差分はRequester Approval Store、Request APIのApproval接続、Requester承認Route、Ticket専用Unit／Integration Test、repository-remainingのinclude、担当Summaryに限定され、Write Scope外のSchema／Migration変更はない。
- Worker Summaryと実差分を確認し、ProjectContext token保持の修正後に`npm run typecheck:repository-remaining`、D1対象Lint、`npm run build:repository-remaining`、`git diff --check`が成功していることを確認した。D1 Unitは6/6 PASS。
- Coordinator DB Gateは専用loopback `awop_test`上の固有schemaで実行し、6/6 PASS・0 skip。Requester本人／最新Version、他人・古いVersion・二重承認、同時承認の勝者1件、Audit rollback、承認済みVersion境界を確認した。DROP前のappend-only Audit guard確認、`DROP SCHEMA ... CASCADE`、DROP後のschema消失も成功した。
- Approval、Requestの`APPROVED`遷移、Audit Appendは同一Transactionで確定し、ConversationはApproval／公開Contractへ複製していない。外部／先行条件Blockerはない。
