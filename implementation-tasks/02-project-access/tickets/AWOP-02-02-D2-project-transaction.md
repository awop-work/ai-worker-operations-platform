# AWOP-02-02-D2: Project作成とRepository Transaction

- 状態：TODO
- 優先度：P0
- 見積もり：3人日
- 対応要件：`requirements/02-project-access.md` 4.1、4.3
- 対応AC：AC-20、20.1共通安全確認
- 親チケット：AWOP-02-02
- 依存：AWOP-02-02-D1

## 目的

Project作成者のAdmin Membership、Project設定、必要なRepository参照を一つのTransactionで作成し、途中失敗で部分Projectを残さない。

## 対象

- [ ] Projectと作成者のAdmin Membershipを同一Transactionで作成する
- [ ] 作成時のMembership Audit AppendをD1のPort経由で同じTransactionへ含める
- [ ] Projectに属するRepositoryの登録と一意性をProject Scope付きで扱う
- [ ] Transaction途中のAudit、Membership、Repository失敗時に全件Rollbackする
- [ ] 既存ProjectのVersion、Restore Generation、Scope検証を迂回しない

## Write Scope

- `src/control-server/persistence/project-repository.ts`
- `tests/unit/project-repository.test.ts`
- `tests/integration/awop-02-02-project-transaction.test.ts`

D1のMembership RepositoryとAWOP-09-10のAudit Writerを複製せず、注入された契約だけを利用する。Project／Membership Schemaの再定義やAPI／画面は対象外である。

## 対象外

- Project一覧Read Model（D3）
- Role／Capability、Invite、Runner Binding、Map、UI

## 受け入れ条件

- [ ] 成功時にProject、作成者Admin Membership、指定Repositoryが同じTransactionで存在する
- [ ] 任意の失敗点でProject、Membership、Repository、Auditの部分Commitがない
- [ ] 同じUserが別Projectを作成でき、Project間のRecordが混ざらない

## 検証

- [ ] Unit Test
- [ ] DB Integration Test（失敗注入を含む）
- [ ] `npm run typecheck`
- [ ] `npm run lint`
- [ ] `git diff --check`
