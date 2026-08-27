# AWOP-02-02-D0: Project/Membership永続化契約Gate

- 状態：DONE
- 優先度：P0
- 見積もり：1人日
- 対応要件：`requirements/02-project-access.md` 4.1〜4.3
- 対応AC：AC-20、20.1共通安全確認
- 親チケット：AWOP-02-02
- 依存：AWOP-01-03、AWOP-01-04

## 目的

既存のProject、Membership、Repository SchemaがProject単位の分離、同一Userの複数Project参加、Repository参照の基礎契約を満たすことを確認し、後続実装がSchemaを重複定義しないようにする。

## 対象

- [ ] 既存Migrationを専用Test DBへ適用し、Project／Membership／Repositoryの複合参照と一意制約を確認する
- [ ] 同じUserが複数Projectへ異なるMembershipで参加できることを確認する
- [ ] ProjectをまたぐMembership／Repository参照がDatabaseで拒否されることを確認する
- [ ] 途中失敗時に既存Schemaが部分Recordを残さない前提を、後続D2のTransaction Testへ引き継ぐ

## Write Scope

- `tests/integration/awop-02-02-persistence-contract.test.ts`

Schema、Migration、業務Repositoryの変更はこのGateの対象外である。Schema上の不足を発見した場合は、差分を増やさずCoordinatorへ返し、後続TaskのScope追加として扱う。

## 対象外

- Membershipの業務Repository、Audit Writer、Project作成API、画面
- AWOP-09-10のAudit Event Schema、Sequence、検索、閲覧認可

## 受け入れ条件

- [x] 専用DBでMigrationと対象Integration Testが再現可能である
- [x] Project境界と複数Project参加の成功／否定条件がTestで観測できる
- [x] 既存Schemaへ不要なNullable化、Sentinel、Tenant抽象化を追加していない

## 検証

- [x] 対象DB Integration Test
- [x] `npx prisma validate --schema=prisma/schema.prisma`
- [x] `git diff --check`

## Coordinator Review（2026-08-27）

Worker-1のReport、専用Summary、実際のGroup Branch差分を照合し、内部Task `w4-awop-02-02-d0-persistence-contract-20260827`を`ACCEPTED`とした。追加されたのはD0専用Integration TestとSummaryだけで、Schema、Migration、業務Repository、Package、共通Test設定への変更はない。

専用`awop_test`で既存3 Migration、Project／Membership／RepositoryのProject境界、同一Userの複数Project参加、Repositoryの複合参照拒否、Project内一意性を5件の成功Testとして確認した。Membershipを別Project-owned Recordから直接参照する既存Foreign Keyは存在しないため、その種類の否定系は未確認事項として後続Schema判断へ残すが、D0のBlockerではない。
