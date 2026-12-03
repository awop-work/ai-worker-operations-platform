# AWOP-02-06-D0: Confirmation Code Persistence契約

- 状態：DONE
- 優先度：P0
- 見積もり：2人日
- 対応要件：`requirements/02-project-access.md` 4.2、`requirements/13-decisions.md` A-21
- 対応AC：AC-20
- 親チケット：AWOP-02-06
- 依存：AWOP-02-05-D0、W5／W6 Schema統合、確認Code設計Gate

## 目的

確認CodeをProject／Inviteに属する一回限りのRecordとして扱い、平文を永続層へ渡さない最小Persistence契約を固定する。

## Write Scope

- `src/control-server/confirmation-code/confirmation-code-contract.ts`
- `src/control-server/persistence/confirmation-code-repository.ts`
- `src/auth/application-session-store.ts`の共有`HmacPurpose`へ`confirmation-code`を追加する変更だけ
- `prisma/schema.prisma`のAWOP-02-06追加部分だけ
- `prisma/migrations/00000000000011_awop_02_06_confirmation_code/migration.sql`
- `tests/unit/confirmation-code-repository.test.ts`
- `tsconfig.confirmation-code.json`
- `implementation-tasks/summaries/tickets/02-project-access/AWOP-02-06-D0/`のうち担当Workerが本Ticket用に新規作成するSummaryだけ

適用済みMigration、Invite状態、Membership、OAuth／Sessionの既存Purpose／Key／検証処理、Mail、API、Audit Writer、`package.json`は変更しない。Ticket番号に依存するnpm scriptを追加しない。共有HMAC契約は`confirmation-code` Purposeの型追加だけに限定し、Application Session／OAuth State／PairingのPurposeやKeyを流用しない。

## 承認済み設計値

AWOP-02-06-R1のレビュー後、2026-08-31にHuman Gate承認済み。D0は次の値を固定する。

- CodeはCrockford Base32 12文字（60 bit）で、表示は`XXXX-XXXX-XXXX`。生成は一様なCSPRNGを使い、平文は発行結果で一度だけ返す
- TTLは発行から10分で、`now >= expiresAt`を期限切れとする
- HMAC-SHA-256、Purpose `confirmation-code`、Digest Version 1、環境別の専用Key namespaceを使う。未知Version、Key不在、環境不一致はfail-closedとする
- Digest ContextはProject ID、Invite ID、Canonical Email、OAuth認証済みUser ID、Code generationをlength-delimitedに結合する
- 1 generationあたり5試行。5回目の正しい値は成功、5回目の不正値で`EXHAUSTED`とする
- 初回を含め4 generation（再発行3回）までとし、再発行Transactionで旧generationを即時`REVOKED`にする
- Consume、試行枠消費、再発行は条件付きTransaction／直列化で一回性を守る。具体的lifecycle実処理はD1へ残す

## 受け入れ条件

- [x] Invite／Projectの複合Scope、発行時刻、10分期限、世代、照合Digest、試行／消費状態を表現できる
- [x] Code平文をRepository、DB、Log、Error、Audit Metadataへ渡さず、発行結果だけで一度返せる
- [x] 最新世代、一回性、Project越境、Version、参照整合性をfail-closedで扱える
- [x] OAuth／Session用Purposeや操作Payload Digestを確認Codeへ無断流用しない

## 検証

- [x] `npm run db:validate`
- [x] Prisma Schema／前方Migrationの構文とProject境界確認
- [x] Hash-only保存、10分期限、Project越境、Version、平文非保存のUnit Test
- [x] `npx tsc -p tsconfig.confirmation-code.json --noEmit`
- [x] `npx tsc -p tsconfig.confirmation-code.json`後、対象compiled Unit Testだけを直接実行
- [x] 対象Source／TestのESLint
- [x] `git diff --check`

## Coordinator Review Follow-up

- 2026-08-31 UTC：PR #52のUnit Test CIで、前方MigrationのConfirmationCode unique index名がPrisma生成Schemaの期待値と不一致と判明した。D0の既存Migration Scope内で生成名へ同期するFollow-upとして再開する。Repository-wide baseline test自体は変更しない。

## 実装停止条件

生成方式、HMAC Purpose／Digest Version／鍵境界、Email正規化とIdentity結合、試行／再発行上限はAWOP-02-06-R1と2026-08-31のHuman Gate承認により成立した。Audit Event／Reason Codeの最終接続とlifecycle実処理はD1へ残し、D0で先取りしない。
