# AWOP-08-01-C0: Map SchemaとVersion 0契約

- 状態：TODO
- 優先度：P0
- 見積もり：4人日
- 対応要件：`requirements/08-maps.md` 13.1、13.3、13.4、13.6、13.10、13.11
- 対応AC：AC-09、AC-12、AC-15
- 親チケット：AWOP-08-01
- 依存：AWOP-01-04、AWOP-01-14、AWOP-01-15、AWOP-01-16

## 目的

Project-ownedな空のMap Version 0と、Repository-boundな後続Map Versionを混同せず、Node、Edge、Change Set、Task Impact、EvidenceをProject境界付きで保存できる最小Schemaを固定する。

## 対象

- [ ] Projectごとに一つのMap root/containerを表し、空のVersion 0をRepositoryなしで表現する
- [ ] 既存`MapVersion`のRepository、Base Commit SHA、Source Digest必須契約を維持する
- [ ] Project内で不変IDを持つCanonical Map Nodeと、Versionごとのmembership/snapshotを追加する
- [ ] Map Edge、Map Change Set、Task ImpactをRelational Recordとして追加する
- [ ] TaskとNodeを多対多で関連付け、TaskごとのNode複製を避ける
- [ ] Edge、Task Impact、Evidence参照をProject ID付きForeign Keyで越境拒否する
- [ ] EvidenceのMap参照をJSONのID配列ではなくRelationalな単一参照として追加する
- [ ] Node／Edge／Change Set／Task Impactの削除を履歴を壊すCascadeにしない

## Write Scope

- `prisma/schema.prisma`
- `prisma/migrations/`（新規Forward Migrationのみ。既存Migrationは変更しない）
- `tests/unit/awop-08-01-map-schema-contract.test.ts`
- `tests/integration/awop-08-01-map-migration.test.ts`

MigrationへAnalyzer、Supervisor、Map Change Approvalの意味判断、外部Repository本文、秘密情報を持ち込まない。共有Test RegistryやPackage Scriptの登録はCoordinatorの後続Gateで行う。

## 対象外

- Generic Analyzer、初期解析実行、Draft確定、Impactの意味判断、Remote統合後の更新
- Map閲覧画面、AWOP-09-10 Audit Writer
- Version 0をProject作成Serviceへ生成する業務Transaction（AWOP-02-02-D2／AWOP-08-04で接続）

## 受け入れ条件

- [ ] 新規ProjectがRepository未登録でも空のroot Version 0を持てる
- [ ] Repository-boundなMapVersionは既存の必須基準情報を維持する
- [ ] Mapの各関連RecordがProjectをまたいで接続できない
- [ ] Node IDはProject内で安定し、Taskとの関連は多対多である
- [ ] Evidence参照がRelational Foreign Keyであり、JSON ID配列ではない

## 検証

- [ ] Prisma Schema validation
- [ ] Migration適用とRollback／復旧方針の確認
- [ ] Unit Test：Version 0、状態値、必須列、Relational ref
- [ ] DB Integration Test：Project Scope、Foreign Key、削除制限
- [ ] `git diff --check`
