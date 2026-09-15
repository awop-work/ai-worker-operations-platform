# AWOP-04-03-R6: PR #18 Task handoffとCOMMITTED整合

- 状態：DONE
- 優先度：P0
- 見積もり：3人日（PRレビュー修正。親Ticketの標準工数へ二重計上しない）
- 種別：PRレビュー修正Follow-up（Task handoff／永続状態整合）
- 対応要件：`requirements/04-workflow.md` §7.8、`requirements/10-deployment-and-quality.md` §18.2、`requirements/13-decisions.md` A-20
- 対応AC：AWOP-04-03 AC-19、D2「重複提案を重複Taskへ変換しない」
- 親チケット：AWOP-04-03
- 先行Follow-up：AWOP-04-03-R4（DONE）
- 対象PR：[Control Plane #18](https://github.com/awop-work/awop-control-plane/pull/18)
- 対象Head Branch：`codex/awop-04-03-parent-pr`
- 所有Repository：`awop-control-plane`
- 依存：AWOP-04-02-D2、AWOP-04-03-D2、AWOP-04-03-R4（すべてDONE）

## 目的

Task handoffがserver-ownedなTask IDを返した場合だけ予約を`COMMITTED`へ遷移させ、Taskを1件も作らない成功値でProposalを消費しない原子的な永続境界を確立する。

## 修正判断

PR #18のHead `63596e3b86c818bd6ba3ade782c4e036c02af41f` への再レビューで、handoffが`undefined`／`null`／`{}`を返しても`taskId`を`null`として`COMMITTED`にでき、Taskが存在しないまま再送をDUPLICATEにする不備が確認された。これはR4が扱った予約の耐久性を壊し、18.2の状態変更重複防止とD2のTask生成条件に反するため、R4を再オープンせず、handoff契約と永続状態guardのFollow-upへ分離する。

## Write Scope

- `src/control-server/persistence/worker-task-proposal-reservation.ts`
- `prisma/models/worker-task-proposal.prisma`
- `prisma/schema.prisma`
- `prisma/migrations/00000000000035_awop_04_03_task_handoff_integrity/`
- `tests/unit/awop-04-03-r6-task-handoff-integrity.test.ts`
- `tests/integration/awop-04-03-r6-task-handoff-integrity.test.ts`

実装時はこのRepository相対Pathの範囲だけを変更する。R5のSupervisor ingress composition、R7のreconciliation／restart composition、AWOP-04-02 Gate本体、Runner／Protocol、UI、main、PR Merge／Force Pushは変更しない。追加Pathが必要な場合はReportの`followup_requests`へ理由を返す。

## 対象

- [x] handoff結果がserver-owned Task IDを含まない場合、同一Transactionをrollbackし、予約を成功済みへ遷移させず、理由Code付きで拒否する
- [x] `COMMITTED`状態には必ずTask IDが存在することをPrisma Schema／Migration／Repositoryの各境界で検査する
- [x] Task IDの形式不正、別ProjectのTask、handoff拒否／例外を成功として扱わない
- [x] Task handoff成功後の再送は同じTaskを返すか安定したDUPLICATEになり、2件目を作らない

## 対象外

- production ingressへのcomposition接続（AWOP-04-03-R5）
- RESERVED行の再起動後照合・IN_DOUBT収束（AWOP-04-03-R7）
- Task／Execution Schema全体の一般化、Runner／Protocol、UI、親Ticketの標準機能拡張

## 受け入れ条件

- [x] `undefined`、`null`、`{}`、`{ taskId: null }`を返すhandoffはTaskをcommitせず、予約とDB状態を安全側へ残して構造化エラーになる
- [x] `COMMITTED`行にTask IDがない状態をSchema／Repositoryが受け入れず、既存migrationと矛盾しない
- [x] 正常handoffはserver-owned Task IDと`COMMITTED`を同一Transactionで確定する
- [x] no-op／失敗handoff後の再送・並行再送でTaskが増えず、理由Codeと状態が安定する
- [x] 変更後HeadでUnit／専用DB Integration、Migration検証、TypeScript検査、対象Lint、`git diff --check`が成功する

## 検証

- [x] Unit Test（no-op、null、空Object、invalid Task ID、正常handoff）
- [x] 専用DB Integration Test（rollback、COMMITTED guard、再送／並行送信、Task件数）
- [x] Prisma validate／migration、変更対象Typecheck、ESLint、`git diff --check`

## 実装メモ

R4のSerializable reservation／complete transactionを再利用し、Task IDを結果の任意値にしない。`COMMITTED`とTask rowの対応は永続状態で追跡可能にし、handoffの成功判定をWorker由来のラベルではなくServer-owned Task handoffの返値に限定する。既存R4 migrationを改変せず追加Migrationで前提を強化する。
