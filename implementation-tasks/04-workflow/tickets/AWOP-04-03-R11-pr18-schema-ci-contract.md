# AWOP-04-03-R11: PR #18 Task reservation schema and CI contract

- 状態：DONE
- 優先度：P0
- 見積もり：3人日（PRレビュー修正。親Ticketの標準工数へ二重計上しない）
- 種別：PRレビュー修正Follow-up（Prisma schema／composite FK／mandatory DB CI gate）
- 対応要件：`requirements/04-workflow.md` §7.8、§7.9、`requirements/10-deployment-and-quality.md` §18.2、`requirements/13-decisions.md` A-10、A-20
- 対応AC：AWOP-04-03 AC-19、D2「重複提案を重複Taskへ変換しない」
- 親チケット：AWOP-04-03
- 先行Follow-up：AWOP-04-03-R5、AWOP-04-03-R6、AWOP-04-03-R7、AWOP-04-03-R8（すべてDONE）
- 対象PR：[Control Plane #18](https://github.com/awop-work/awop-control-plane/pull/18)
- 対象Head Branch：`codex/awop-04-03-parent-pr`
- 所有Repository：`awop-control-plane`
- 依存：AWOP-04-02-D2、AWOP-04-03-R5、AWOP-04-03-R6、AWOP-04-03-R7、AWOP-04-03-R8（すべてDONE）
- 受入Evidence依存：AWOP-04-03-R12、R13（D2 test importおよびdirect Integration Test compilation）

## 目的

Migration 35が実装する`worker_task_proposal_reservations(project_id, task_id)`から`tasks(project_id, task_id)`への複合FKをcanonical Prisma schemaへ反映し、R5／R6／R7の正式専用DB IntegrationをPRの必須CI Gateとして収集する。

## 修正判断

R6のMigrationはProjectとTaskの複合FKを作成しているが、canonical Prisma modelにはReservation側のTask relationとTask側の逆relationがなく、schema driftを検知できない。また現行CIはD0／D1／D2とR4だけを必須収集し、通常の`RUN_DATABASE_INTEGRATION=0`ではR5〜R7のDBケースをskipする。これはR6のSchema／Migration契約および正式Ticketの専用DB受入条件・Validation Ownershipを満たさず、§18.2のServer-owned integrity evidenceをCIで保証できないため、本Follow-upで整合させる。

## Write Scope

- `.github/workflows/ci.yml`
- `prisma/models/worker-task-proposal.prisma`
- `prisma/models/task-workflow.prisma`
- `prisma/schema.prisma`

実装時はこのRepository相対Pathの範囲だけを変更する。既存Migrationの書換え・新規Migration追加、R5〜R7の製品実装、R9／R10のSource／Test、Runner／Protocol、UI、main、PR Merge／Pushは変更しない。既存Integration Testの契約をCIで収集するため、Test本体の変更が必要な場合は理由と必要Pathを`partial` Reportの`followup_requests`へ返す。

## 対象

- [x] Reservation modelにoptionalなProject＋Task複合relationを表現し、Task modelに対応する逆relationを追加する
- [x] checked-in canonical `prisma/schema.prisma`とmodel fragmentの定義を一致させ、既存Migration 35のFK／onDelete契約を壊さない
- [x] R5 production ingress、R6 handoff integrity、R7 reserved reconciliationの専用DB Integrationをそれぞれ`RUN_DATABASE_INTEGRATION=1`で必須CIへ接続する
- [x] 各GateでTest／pass／fail／cancelled／skipped／todoを検査し、skipや実行エラーを成功扱いにしない

## 対象外

- Task Plan proposal graph validation（AWOP-04-03-R9）
- `IN_DOUBT` reconciliationの挙動修正（AWOP-04-03-R10）
- 新規DB migration、既存Migrationの書換え、CI全体の無関係な再構成
- Supervisor prompt、Conflict Engine、Human Gate、Runner／Protocol、UI

## 受け入れ条件

- [x] `WorkerTaskProposalReservation`と`Task`のcanonical Prisma schemaがMigration 35の`(project_id, task_id)` FKを表現し、Prisma validate／生成が成功する
- [x] R5／R6／R7の専用DB IntegrationがPR CIで必須実行され、成功Test数、失敗、cancelled、skipped、todoを検査する
- [x] R5／R6／R7のDB Gate未接続またはskipではCIが成功しない
- [x] 既存D0／D1／D2／R4 Gate、通常Lint／TypeScript／Build、R8関連回帰を壊さない
- [x] 変更後Headで`git diff --check`と関連CIが成功する

## 検証

- [x] `npx prisma validate --schema=prisma/schema.prisma`およびRepositoryのDB generate／typecheck
- [x] R5／R6／R7専用DB Integration GateのローカルまたはCI実行結果
- [x] 既存必須Gate、変更対象TypeScript、`git diff --check`

全体TypeScript／Build GateではAWOP-04-03-R12が修正するD2 Unit Testの旧module importと、AWOP-04-03-R13が含めるdirect Integration Test群も検査／出力対象となる。R11のWrite Scopeを広げず、R12／R13受入後の同一snapshotでこのGateを確認する。

## 実装メモ

Migration 35を正として隠れたDB-only契約を残さず、既存のmodel fragmentとchecked-in schemaの生成手順に従う。CIの各DB Gateは同じ共有DBを使い回さず、既存の専用DB／reset手順とTest収集形式を再利用する。

## Coordinator受入Evidence（2026-09-15）

Worker-1 attempt-06は既存4-file patchを変更せずcompletedで再検証した。4 PathはWrite Scope内で、Prisma validate／generate、fresh test build、typecheck、Lint、CI contract inspection、`git diff --check`が成功した。Coordinatorの専用`awop_test` DB GateはR5 3/3、R6 6/6、R7 3/3で、全件fail／cancelled／skipped／todoなし。DB Gateはattempt-06で再実行していない。R8関連回帰の既存Unit 21/21も確認済み。
