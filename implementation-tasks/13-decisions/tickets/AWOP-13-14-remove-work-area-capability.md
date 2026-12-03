# AWOP-13-14: Work Area・Capability要件の廃止

- 状態：DONE
- 優先度：P0
- 見積もり：3人日
- 対応要件：`requirements/02-project-access.md` 4.4、`requirements/03-request-contract.md`、`requirements/06-task-assignment.md`、`requirements/12-acceptance-scenarios.md` AC-06、`requirements/13-decisions.md` A-01・B-02
- 対応AC：Work Area／Capability廃止後の要件・Ticket・Traceability整合Gate
- 依存：なし（2026-08-31にProduct責任者が廃止方針を承認済み）

## 目的

Work Area、Capability、担当可能範囲、Frontend／Backend等の技術領域による割当・受領制御を製品要件から廃止し、後続Workerが廃止済み機能を実装しない状態にする。

## 承認済み方針

- UserのWork Area／Capability設定を作らない
- TaskとTask GroupにFrontend、Backend、Database、Infrastructure等のrequired Work Areaを保持させない
- 技術領域や一体変更Capabilityを担当候補、割当、受領の判定に使わない
- Taskは受領前にAssigneeが必要で、Project AdminまたはMemberだけを割り当てられる。ViewerはRequest／Taskの作成・割当・受領・実行ができない
- 受領時は明示Assignee、Membership、Role／Permission、依存関係、競合、Queue、Runner／Repository Binding、空き枠などの現行条件だけを再確認する
- Task Groupは複数Taskの枠であり、各子TaskのAssigneeを別々に設定できる。全子Taskを同一人に割り当てることも禁止しないが、新しい一括割当機能は本Ticketで追加しない
- A-01は履歴を失わない形で廃止／置換済みとし、B-02は初期値を決めるのではなく「Capabilityを持たない」決定として閉じる

## Write Scope

- `requirements/01-overview.md`
- `requirements/02-project-access.md`
- `requirements/03-request-contract.md`
- `requirements/04-workflow.md`
- `requirements/05-local-runner.md`
- `requirements/06-task-assignment.md`
- `requirements/07-conflict-and-gates.md`
- `requirements/09-interface-and-artifacts.md`
- `requirements/11-release-plan.md`
- `requirements/12-acceptance-scenarios.md`
- `requirements/13-decisions.md`
- `implementation-plan.md`
- `docs/adr/0002-database-table-definitions.md`
- `docs/adr/0005-auth-session-boundary.md`
- `docs/adr/0007-w5-access-pairing-acceptance-baselines.md`
- `implementation-tasks/01-system-boundary/README.md`
- `implementation-tasks/02-project-access/README.md`
- `implementation-tasks/03-request-contract/README.md`
- `implementation-tasks/02-project-access/tickets/AWOP-02-05.md`
- `implementation-tasks/02-project-access/tickets/AWOP-02-05-D0-invite-persistence-contract.md`
- `implementation-tasks/02-project-access/tickets/AWOP-02-05-D1-invite-lifecycle.md`
- `implementation-tasks/02-project-access/tickets/AWOP-02-05-D2-invite-acceptance-transaction.md`
- `implementation-tasks/02-project-access/tickets/AWOP-02-05-D3-invite-api-db-integration.md`
- `implementation-tasks/02-project-access/tickets/AWOP-02-08.md`
- `implementation-tasks/03-request-contract/tickets/AWOP-03-04.md`
- `implementation-tasks/03-request-contract/tickets/AWOP-03-04-D0-task-contract-schema.md`
- `implementation-tasks/03-request-contract/tickets/AWOP-03-04-D1-task-contract-scope-evidence-integration.md`
- `implementation-tasks/03-request-contract/tickets/AWOP-03-06.md`
- `implementation-tasks/04-workflow/tickets/AWOP-04-05.md`
- `implementation-tasks/04-workflow/tickets/AWOP-04-05-D0-implementation-command-contract.md`
- `implementation-tasks/06-task-assignment/tickets/AWOP-06-01.md`
- `implementation-tasks/06-task-assignment/tickets/AWOP-06-01-C0-eligibility-input-predicate.md`
- `implementation-tasks/06-task-assignment/tickets/AWOP-06-01-C1-eligibility-reasons-contract.md`
- `implementation-tasks/06-task-assignment/tickets/AWOP-06-02.md`
- `implementation-tasks/06-task-assignment/tickets/AWOP-06-02-C2-claim-failure-recovery-tests.md`
- `implementation-tasks/06-task-assignment/tickets/AWOP-06-03.md`
- `implementation-tasks/06-task-assignment/tickets/AWOP-06-03-C0-same-task-concurrency.md`
- `implementation-tasks/06-task-assignment/tickets/AWOP-06-04.md`
- `implementation-tasks/06-task-assignment/tickets/AWOP-06-04-C0-group-reservation-transaction.md`
- `implementation-tasks/07-conflict-and-gates/tickets/AWOP-07-10.md`
- `implementation-tasks/07-conflict-and-gates/tickets/AWOP-07-10-C0-child-task-proposal-create.md`
- `implementation-tasks/07-conflict-and-gates/tickets/AWOP-07-03.md`
- `implementation-tasks/07-conflict-and-gates/tickets/AWOP-07-03-C0-decision-result-persistence.md`
- `implementation-tasks/09-interface-and-artifacts/tickets/AWOP-09-04-action-screens.md`
- `implementation-tasks/09-interface-and-artifacts/tickets/AWOP-09-04-C2-project-runner-settings-ui.md`
- `implementation-tasks/11-release-plan/tickets/AWOP-11-02-demo-reset.md`
- `implementation-tasks/12-acceptance-scenarios/tickets/AWOP-12-02-e2e-fixtures.md`
- `implementation-tasks/13-decisions/README.md`
- `implementation-tasks/13-decisions/A-DECISION-MAPPING.md`
- `implementation-tasks/13-decisions/ACTION-MATRICES.md`
- `implementation-tasks/13-decisions/QUALITY-DECISIONS.md`
- `implementation-tasks/13-decisions/TRACEABILITY.md`
- `implementation-tasks/13-decisions/open-decisions.md`
- `implementation-tasks/EXECUTION_ORDER.md`
- `implementation-tasks/summaries/tickets/13-decisions/AWOP-13-14/`

Workerは本Ticketと既存Ticketの状態を変更しない。`DONE`のTicket本文、過去のSummary、Product Source、Schema、Migration、Test、Package、画像は変更しない。

## 対象

- [x] 現行要件からWork Area、Capability、担当可能範囲、一体変更、required Work Areaを製品機能として削除する
- [x] TaskとTask Groupの割当・受領条件を、明示Assignee、Role／Permissionと既存の安全条件に整理する
- [x] ViewerがRequest／Taskを作成・割当・受領・実行できないことを要件と後続Ticketで一致させる
- [x] A-01を廃止／置換済みとし、B-02をCapabilityを持たない承認済決定として、Decision管理簿と対応表を更新する
- [x] AWOP-02-04とD0〜D3を実行順・領域READMEでCANCELEDとし、後続の依存から外す
- [x] AC-06とCapability用Test Case／Evidenceを削除または現行の割当・受領境界に置換し、Traceabilityと工数を再整合する
- [x] 現行の未完了TicketとADRから、廃止済み機能の実装指示・依存・検証を除去する
- [x] Summaryに変更Path、廃止決定、CANCELED Ticket、検証結果、意図して残した履歴参照を記録する

## 対象外

- 新しいSkill、Proficiency、Tag、自動Matching、一括割当、Rule Engineの代替実装
- Role／Permission、Membership、Assignee、Claim、Lease、Queue、Conflict、Runner／Repository BindingのProduct実装
- DONE Ticketと過去Summaryの歴史改変
- Schema、Migration、Data削除、Backfill
- 外部Service接続、GitHub操作、Push、PR作成

## 受け入れ条件

- [x] 現行要件にWork Area／Capabilityを保存・設定・選択・検査する規範的な指示が残っていない
- [x] Task／Task GroupにFrontend／Backend等の技術領域を保持させず、技術領域で担当候補や受領可否を絞らない
- [x] 未割当Taskは受領不可で、Admin／Memberの明示Assigneeと現行の受領条件だけが判定に使われ、Viewerは作成・割当・受領・実行できない
- [x] Task Groupが単一担当者を必須とする誤った規則がなく、子Taskごとの割当を許容する
- [x] A-01とB-02の歴史が追跡可能でありながら、廃止済み要件が現行の実装Gateとして扱われない
- [x] AWOP-02-04とD0〜D3がCANCELEDで、現行の実行順・未完了Ticket・Traceabilityがそれらの実装を要求しない
- [x] DONE Ticket、過去Summary、Product Source、Schema、Migration、Test、Packageに変更がない
- [x] 変更がWrite Scope内に限定され、新しい代替機能を追加していない

## 検証

- [x] `rg`で現行要件、未完了Ticket、ADR、実行順のWork Area／Capability／担当可能範囲／一体変更参照を確認し、残存が歴史記録または非技術領域の一般表現だけであることを確認する
- [x] `npm run check:decisions`（既存Baseline失敗は本Ticket固有か切り分ける）
- [x] Ticket ID、依存、Traceability、見積もりの整合確認
- [x] `git diff --check`

## Coordinator実行記録

- Group：AWOP-13-14
- Integration target：`codex/awop-13-13-b01-decision`
- Group Branch：`codex/awop-13-14-remove-work-area-capability`
- 所有者：Coordinator
- Base commit：`857d759baa32b4c7ca10a18c0b6e0b9c6f162640`
- Worktree：現在のAWOP-13-14専用Group Branch
- Child Task：AWOP-13-14、担当WorkerはDispatch時に決定

## 実装メモ

本Ticketは要件と未完了計画の整合だけを行う。廃止機能の代わりに新しいUser ProfileやMatching機能を設計しない。過去のDecisionとCANCELED Ticketは追跡のため保持し、現行要件として読まれない表示にする。
