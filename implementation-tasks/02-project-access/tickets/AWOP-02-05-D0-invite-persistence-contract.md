# AWOP-02-05-D0: Invite Persistence契約

- 状態：TODO
- 優先度：P0
- 見積もり：2人日
- 対応要件：`requirements/02-project-access.md` 4.2、`requirements/13-decisions.md` A-21
- 対応AC：AC-20、20.1共通安全確認
- 親チケット：AWOP-02-05
- 依存：AWOP-02-01、AWOP-02-02、AWOP-02-03-D0、W5 Schema統合

## 目的

Inviteの状態、期限、Project境界、発行者、指定標準Role、Token照合値を、既存のProject／Identity／Membership境界へ接続できる最小Persistence契約として固定する。

## Write Scope

- `prisma/schema.prisma` のInvite追加部分だけ
- CoordinatorがW5統合後に指定する新規の前方Migration 1件
- `src/control-server/invite/invite-contract.ts`
- `src/control-server/persistence/invite-repository.ts`
- `tests/unit/invite-repository.test.ts`

適用済みMigration、既存Project／Membership／Roleの業務Mutation、API、Mail、Audit Writer、UI、横断Testは変更しない。Migration番号はW5の統合結果を確認してCoordinatorが指定する。

## 受け入れ条件

- [ ] `PENDING`、`ACCEPTED`、`DECLINED`、`REVOKED`、`EXPIRED`を有限な状態として表し、終端状態からの受諾を拒否できる
- [ ] 未登録メールを含む宛先、指定標準Role、発行者、Project、発行／期限時刻、Version、Token照合用Hashを保存できる
- [ ] Token平文を保存せず、7日期限と`now >= expiresAt`の拒否をD1以降へ渡せる
- [ ] 一回性を表す状態または条件付き更新の契約を持ち、Project越境・未知Role・不正Versionをfail-closedで拒否する

## 検証

- [ ] `npm run db:validate`
- [ ] Prisma Schemaと新規Migrationの構文・Project複合境界確認
- [ ] 状態、Hashのみ保存、期限境界、未知入力、VersionのUnit Test
- [ ] `git diff --check`

専用DBへのMigration適用、既存Projectの扱い、Fixture CleanupはD3へ残す。

## 対象外

確認Code生成／照合、Membership作成、OAuth／Session、Mail送信、Audit Writer、API、UI、Capability初期値、Runner、Map、Human Gate、横断E2E、汎用Invitation Framework。
