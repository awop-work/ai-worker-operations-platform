# AWOP-02-04-D0: Work Area／Capability契約Schema

- 状態：CANCELED
- 統合履歴：PR #42でD0実装を受入後、AWOP-13-14のB-02廃止決定により現行実装対象から取消し。受入当時のEvidenceとチェック済み項目は履歴として保持する
- 優先度：P0
- 見積もり：2人日
- 対応要件：`requirements/02-project-access.md` 4.4
- 対応AC：AC-06、20.1共通安全確認
- 親チケット：AWOP-02-04
- 依存：AWOP-02-02、AWOP-02-03

## 目的

ProjectをRootとするWork Area、単独Capability、一体変更Capability集合の最小永続化契約を、既存のProject／Membership境界へ追加できる形で固定する。

## Write Scope

- `prisma/schema.prisma` のAWOP-02-04追加部分
- `prisma/migrations/00000000000008_awop_02_04_work_area_capability_contract/migration.sql`
- `src/control-server/persistence/work-area-capability-contract.ts`
- `tests/unit/work-area-capability-contract.test.ts` のReview修正Rename元削除
- `tests/unit/awop-02-04-work-area-capability-contract.test.ts` のReview修正Rename先追加
- `implementation-tasks/summaries/tickets/02-project-access/AWOP-02-04/` のうち担当Workerが本Ticket用に新規作成するSummaryだけ

適用済みMigration、Project／Membershipの既存業務Mutation、Role／Permissionの業務Mutation、API、Audit Writer、Task、Runner、UIは変更しない。

## 対象

- [x] Work Area、User、Projectの境界を表現する最小Schema契約を定義する
- [x] 4標準Work AreaとProject内の追加Work Areaを、Schema enumや固定Columnではなくデータ行として表現できるようにする
- [x] 単独Capabilityと一体変更Capability集合を、D2の保存・判定へ渡せる契約として表現する
- [x] Project複合境界、未知入力、Version不変条件を契約で検証する

## 対象外

- Project作成時の標準Work Area Seed、Capability既定値、Role／Permission認可
- Work Areaの追加／無効化Mutation、Capability保存、subset Predicate、API、UI、Audit永続化
- Task／Task Group、Queue、Runner、Map、Human Gate、横断E2E
- Skill、Proficiency、汎用Rule Engine、既存Migrationの編集

## 受け入れ条件

- [x] 4標準領域と将来のProject内追加領域を、領域追加ごとのSchema変更なしに表現できる
- [x] Work Area、User、Capability集合がProject境界を持ち、Project外のRecordを同じCapabilityへ結合できない
- [x] 単独集合と一体変更集合の関係を、D2が検査できる最小入力として定義できる
- [x] 未知値、Project越境、負のVersion、不正な関連をfail-closedで拒否できる

## 検証

- [x] `npm run db:validate`
- [x] Prisma Schemaと新規Migrationの構文確認
- [x] 既存Prisma baseline／forward Migration整合Test
- [x] Work Area／CapabilityのProject境界、未知入力、Version、Roleとの混同を確認するUnit Test

専用DBへのMigration適用、既存Projectの扱い、Fixture CleanupはD3へ残す。Migrationの採番はW5統合後にCoordinatorが指定し、適用済みMigrationは編集しない。

## Review修正Gate

- [x] Work Area／Capability Unit Testを`tests/unit/awop-02-04-work-area-capability-contract.test.ts`へRenameし、既存の`tests/unit/awop-*.test.ts` compiled targetへ登録する
- [x] 通常の`npm test`でD0固有7件が列挙・実行され、契約破壊を標準CIで検知できることを確認する
- [x] Schema、Migration、公開Contract、既存7件の検証内容は変更しない

## Coordinator実行記録

- Group：AWOP-02-04
- Integration target：`main`（開始時ref：`8c763342884ded95110524af6aed28373d70a92a`）
- Group Branch：`codex/awop-02-04`（所有者：Coordinator、Base commit：`ab5b24bbad747dbdeaa8ef70c93c968f0884c83b`）
- Base commitはPR #41のHeadであり、`00000000000007_awop_02_05_invite_persistence`を前提に積み上げる。最終統合はPR #41の`main`統合後に行う
- Migration：`00000000000008_awop_02_04_work_area_capability_contract`を新規前方追加とし、既存Migrationを変更しない
- B-02のCapability既定値と未設定時の受領可否は未決定のまま保持し、D0 Schema、Migration、Contract、Testへ埋め込まない
- PR #42 review修正ではTest Renameと新規SummaryだけをWorker変更対象とし、Schema、Migration、Contract、Test内容は変更しない

## 実装メモ

要件4.4、A-01、A-11と、Coordinatorが承認したDecisionだけを根拠にする。B-02の未承認のCapability既定値や未設定時の受領可否をSchemaへ埋め込まない。
