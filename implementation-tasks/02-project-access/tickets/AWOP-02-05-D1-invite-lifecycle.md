# AWOP-02-05-D1: Invite Lifecycle

- 状態：DONE
- 優先度：P0
- 見積もり：2人日
- 対応要件：`requirements/02-project-access.md` 4.2、`requirements/09-interface-and-artifacts.md` 16.4
- 対応AC：AC-20、20.1共通安全確認
- 親チケット：AWOP-02-05
- 依存：AWOP-02-05-D0、AWOP-02-03-D1、Invite AuditのAppend契約

## 目的

Project Adminによる発行と、PENDING Inviteの再発行、取消し、拒否、期限切れ、参加前の安全なReadを、D0の直接的なInvite状態機械へ接続する。

## Write Scope

- `src/control-server/invite/invite-lifecycle.ts`
- `tests/unit/invite-lifecycle.test.ts`
- `tsconfig.invite-lifecycle.json`
- `implementation-tasks/summaries/tickets/02-project-access/AWOP-02-05-D1/`のうち担当Workerが本Ticket用に新規作成するSummaryだけ

Role／Permission、Membership、AuditEvent、Mail Adapter、API Route、`package.json`の既存所有ファイルは変更しない。AuditはAWOP-09-10-C0で固定済みの狭いAppend契約を注入して利用し、Audit DB Integrationの完了をD1のUnit実装開始条件にしない。直接Insertや`OTHER`への意味付けは行わない。

## 受け入れ条件

- [x] 現在のProject Adminだけが、正規化メールと標準Roleで発行できる。非Admin、非参加者、越境Project、未知Roleは副作用なしで拒否する
- [x] 同一Project／メールの再発行で旧PENDINGを失効させ、新Inviteだけを有効にする。旧Tokenから受諾へ進めない
- [x] PENDINGだけを取消し／拒否でき、終端状態と期限切れを受諾へ渡さない
- [x] 発行結果とエラーにProject名、Project内Data、Token平文を含めず、Mail Adapterへ渡す値を最小Opaque情報に限定する
- [x] Audit Append失敗時にInvite状態を部分Commitせず、Invite状態変更の分類は承認済み契約に従う

## 検証

- [x] Admin／非Admin／発行者失効、5状態、期限直前・等値・直後のUnit Test
- [x] 旧Token、再発行、取消し、拒否、Project非開示、秘密非記録、Audit失敗Rollbackの否定Test
- [x] `npx tsc -p tsconfig.invite-lifecycle.json --noEmit`
- [x] `npx tsc -p tsconfig.invite-lifecycle.json`後、対象compiled Unit Testだけを直接実行
- [x] 対象Source／TestのESLint
- [x] `git diff --check`

## 対象外

確認Code生成／照合、OAuth／Session、Membership作成、Mail送信／Retry、API、UI、Audit Writer／Sequence／検索、Runner、Map、Human Gate、横断E2E。Invite AuditのSubject `INVITE`と6 Event分類はAWOP-09-10-R1で承認済みであり、AWOP-09-10-C0のAppend契約を唯一の入力境界とする。

## Coordinator Review

- 2026-08-31 UTC：PR #51のBuild／Typecheck CIで、`src/control-server/audit/audit-event-contract.js`を解決できず失敗した。AWOP-09-10-C0のAppend契約がmainへ未統合であり、同契約をこのTicketへ重複実装することはWrite Scope外となるため、先行Ticket統合待ちのBLOCKEDとする。
- 2026-08-31 UTC：AWOP-09-10-C0の狭いAppend契約を`coordination/awop-02-05`へ統合し、D1のUnit／Compiled検証とAudit失敗Rollbackを確認済み。上記先行条件は解消し、D1を受入済みとした。
