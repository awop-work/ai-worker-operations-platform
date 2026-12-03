# AWOP-02-05-D0: Invite Persistence契約

- 状態：DONE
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
- `prisma/migrations/00000000000007_awop_02_05_invite_persistence/migration.sql`
- `src/control-server/invite/invite-contract.ts`
- `src/control-server/persistence/invite-repository.ts`
- `tests/unit/invite-repository.test.ts`
- `tsconfig.spikes.json` のD0 Unit Test compiled登録部分だけ
- `implementation-tasks/summaries/tickets/02-project-access/AWOP-02-05/` のうち担当Workerが本Ticket用に新規作成するSummaryだけ

適用済みMigration、既存Project／Membership／Roleの業務Mutation、API、Mail、Audit Writer、UI、横断Testは変更しない。Migration番号はW5統合済みの`00000000000006_awop_05_02_atomic_registration`に続く前方追加として固定する。

## 受け入れ条件

- [x] `PENDING`、`ACCEPTED`、`DECLINED`、`REVOKED`、`EXPIRED`を有限な状態として表し、終端状態からの受諾を拒否できる
- [x] 未登録メールを含む宛先、指定標準Role、発行者、Project、発行／期限時刻、Version、Token照合用Hashを保存できる
- [x] Token平文を保存せず、7日期限と`now >= expiresAt`の拒否をD1以降へ渡せる
- [x] 一回性を表す状態または条件付き更新の契約を持ち、Project越境・未知Role・不正Versionをfail-closedで拒否する

## 検証

- [x] `npm run db:validate`
- [x] Prisma Schemaと新規Migrationの構文・Project複合境界確認
- [x] 状態、Hashのみ保存、期限境界、未知入力、VersionのUnit Test
- [x] D0 Unit Testが標準compiled test discoveryで実行される
- [x] `git diff --check`

専用DBへのMigration適用、既存Projectの扱い、Fixture CleanupはD3へ残す。

## Review修正Gate

- [x] D1が旧PENDING失効、新Invite作成、Audit Appendを一つのPrisma Transactionへ合成できるtransaction-scoped Repository境界を公開する
- [x] transaction-scoped操作は同じ`Prisma.TransactionClient`を使い、内部で独立Transactionを開始しない
- [x] 合成callbackまたはAudit相当処理が失敗した場合、旧Inviteと新Inviteのどちらも部分CommitされないことをUnit Testで確認する
- [x] 既存の単独`issue`／状態遷移、一回性、期限、Project境界の挙動を維持する

## Coordinator実行記録

- Group：AWOP-02-05
- Integration target：`main`（Base commit：`8c763342884ded95110524af6aed28373d70a92a`）
- Group Branch：`codex/awop-02-05`（所有者：Coordinator）
- Child Task：AWOP-02-05-D0。Group Branch上で逐次実装し、担当WorkerはDispatch時に決定する
- Migration：`00000000000007_awop_02_05_invite_persistence`を新規前方追加とし、既存Migrationを変更しない
- Token HashのAlgorithm／Namespace／Versionは未決定のまま保持し、D0 Migrationやvalidatorで具体方式を固定しない
- PR #41 review修正では`src/control-server/persistence/invite-repository.ts`、`tests/unit/invite-repository.test.ts`、新規SummaryだけをWorker変更対象とする。D1 LifecycleやAudit Writerは変更しない

## 対象外

確認Code生成／照合、Membership作成、OAuth／Session、Mail送信、Audit Writer、API、UI、Runner、Map、Human Gate、横断E2E、汎用Invitation Framework。
