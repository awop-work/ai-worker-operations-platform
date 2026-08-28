# AWOP-02-06-D0: Confirmation Code Persistence契約

- 状態：TODO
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
- `prisma/schema.prisma`のAWOP-02-06追加部分だけ
- Coordinatorが共有Schema統合後に指定する新規の前方Migration 1件
- `tests/unit/confirmation-code-repository.test.ts`

適用済みMigration、Invite状態、Membership、OAuth／Session、Mail、API、Audit Writerは変更しない。

## 受け入れ条件

- [ ] Invite／Projectの複合Scope、発行時刻、10分期限、世代、照合Digest、試行／消費状態を表現できる
- [ ] Code平文をRepository、DB、Log、Error、Audit Metadataへ渡さず、発行結果だけで一度返せる
- [ ] 最新世代、一回性、Project越境、Version、参照整合性をfail-closedで扱える
- [ ] OAuth／Session用Purposeや操作Payload Digestを確認Codeへ無断流用しない

## 検証

- [ ] `npm run db:validate`
- [ ] Prisma Schema／前方Migrationの構文とProject境界確認
- [ ] Hash-only保存、10分期限、Project越境、Version、平文非保存のUnit Test
- [ ] `git diff --check`

## 実装停止条件

生成方式、Hash／HMAC Purpose、Digest Version、鍵境界、Email正規化とIdentity結合が承認されるまで、具体値やDefaultを固定しない。
