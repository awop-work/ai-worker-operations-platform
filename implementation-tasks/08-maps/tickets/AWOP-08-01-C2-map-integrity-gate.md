# AWOP-08-01-C2: Map整合性DB Gate

- 状態：TODO
- 優先度：P0
- 見積もり：3人日
- 対応要件：`requirements/08-maps.md` 13.4、13.6、13.10、13.11
- 対応AC：AC-09、AC-12、AC-15
- 親チケット：AWOP-08-01
- 依存：AWOP-08-01-C0、AWOP-08-01-C1

## 目的

Map SchemaとDomain制約を専用DBで接続し、Version 0、Project Scope、Node lifecycle、Task Impact、Evidence参照の主要な受け入れ条件を一度に確認する。

## 対象

- [ ] Repository未登録Projectの空Version 0を確認する
- [ ] Repository-bound Map VersionからNode、Edge、Change Set、Task Impactを追跡する
- [ ] Nodeを複数Taskから参照でき、同じNode IDがTaskごとに複製されないことを確認する
- [ ] cross-project edge、Evidence、Task Impact、MERGED先を拒否する
- [ ] stale基準Version、削除済み参照、未検証Evidenceだけの承認を拒否する
- [ ] FixtureをTest後に安全にCleanupする

## Write Scope

- `tests/integration/awop-08-01-map-integrity.test.ts`

Schema、Migration、Domain実装、Analyzer、UIは変更しない。共通Test Runnerへの登録が必要な場合はCoordinatorへ返す。

## 対象外

- Generic Analyzer、初期解析、Draft、Remote統合、Map Change Approval、横断E2E

## 受け入れ条件

- [ ] 専用`awop_test`で主要な正常系と否定系が再現できる
- [ ] Test失敗時も秘密情報やRaw Payloadを出力せず、Fixture Cleanupを実行する
- [ ] C0／C1と実際のMigration／DB挙動に矛盾がない

## 検証

- [ ] DB Integration Test
- [ ] `npm run db:test:reset`（環境が利用可能な場合）
- [ ] `npm run typecheck`
- [ ] `npm run lint`
- [ ] `git diff --check`
