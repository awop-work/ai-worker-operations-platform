# AWOP-02-02-D2: Project作成とRepository Transaction

- 状態：DONE
- 優先度：P0
- 見積もり：3人日
- 対応要件：`requirements/02-project-access.md` 4.1、4.3
- 対応AC：AC-20、20.1共通安全確認
- 親チケット：AWOP-02-02
- 依存：AWOP-02-02-D1

## 目的

Project作成者のAdmin Membership、Project設定、必要なRepository参照を一つのTransactionで作成し、途中失敗で部分Projectを残さない。

## 対象

- [x] Projectと作成者のAdmin Membershipを同一Transactionで作成する
- [x] 作成時のMembership Audit AppendをD1のPort経由で同じTransactionへ含める
- [x] Projectに属するRepositoryの登録と一意性をProject Scope付きで扱う
- [x] Transaction途中のAudit、Membership、Repository失敗時に全件Rollbackする
- [x] 既存ProjectのVersion、Restore Generation、Scope検証を迂回しない

## Write Scope

- `src/control-server/persistence/project-repository.ts`
- `tests/unit/project-repository.test.ts`
- `tests/integration/awop-02-02-project-transaction.test.ts`

D1のMembership RepositoryとAWOP-09-10のAudit Writerを複製せず、注入された契約だけを利用する。Project／Membership Schemaの再定義やAPI／画面は対象外である。

## 対象外

- Project一覧Read Model（D3）
- Role／Capability、Invite、Runner Binding、Map、UI

## 受け入れ条件

- [x] 成功時にProject、作成者Admin Membership、指定Repositoryが同じTransactionで存在する
- [x] 任意の失敗点でProject、Membership、Repository、Auditの部分Commitがない
- [x] 同じUserが別Projectを作成でき、Project間のRecordが混ざらない

## 検証

- [x] Unit Test
- [x] DB Integration Test（失敗注入を含む）
- [x] `npm run typecheck`
- [x] `npm run lint`
- [x] `git diff --check`

## Coordinator Review（2026-08-27）

- worker-1のReport、Summary、Group Branchの実差分を確認し、D2 Taskを受入済みとした。
- `53fa26a`のD2 Commitは、指定された`project-repository.ts`、D2 Unit Test、D2 DB Integration Test、Summaryの4ファイルに限定されている。先行D0の未追跡成果物は保持され、変更・削除・Stageされていない。
- ProjectContextとGeneration Fenceを外側のPrisma Transactionで確認し、Project、作成者の`PROJECT_ADMIN` Membership、Project-scoped Repositoryを同じTransactionで作成している。D1の狭いMembership Audit Append Portへ同じTransactionを渡し、AuditEvent直接Insert、Sequence、検索、閲覧認可は追加していない。
- Project、Membership、Repository、Audit Appendの失敗時Rollback、同一UserによるProject間分離、入力境界をUnit／専用`awop_test` DB Integrationで確認した。専用DB検証は5件成功し、Fixture Cleanupも確認済みである。
- Coordinator側でもNode.js 24系で`npm run db:generate`、`npm run typecheck`、`npm run lint`、`npm test`（160件中143成功、17 Skip、失敗0）、D2 UnitのStrict compile＋8件、`git diff --check`を再実行し、すべて成功した。
- D2の受入はGroup Branch上の子チケット完了を示すものであり、親Ticket完了または`main`への統合を示さない。
