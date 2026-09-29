# AWOP-10-08-R2: PR #112のCI回帰修正

- 状態：DONE
- 優先度：P0
- 見積もり：0.5人日（AWOP-10-08受入後のPR修正。標準工数に二重計上しない）
- 対応要件：[10](../../../requirements/10-deployment-and-quality.md) 18.6、[12](../../../requirements/12-acceptance-scenarios.md) AC-23
- 対応AC：受入済みAWOP-10-08コードの現行main統合回帰
- 親チケット：AWOP-10-08
- 依存：AWOP-10-08-C0、AWOP-10-08-R1（DONE）
- 所有Repository：`awop-control-plane`

## 目的

Control Plane PR #112のCIで失敗した2件の回帰を、既存の製品Contractを保って修正する。新しい容量値や製品機能を追加しない。

## CIで確認した失敗

1. `awop-09-05-c1-i3-implementation-fact-lifecycle-port.test.ts`のDONE遷移で、`completedAt`の期待値と実値が一致しない。AWOP-10-08のArtifact必須条件を追加したTask State Repositoryの時刻設定と、既存の確定済み時刻契約を照合する。
2. `prisma-baseline.test.ts`で`tasks.required_artifacts`のMigration defaultが現行Prisma Schemaと一致しない。新規MigrationのSQLをSchemaに整合させる。適用済みMigrationには触れない。
3. 修正後の隔離PR Branchでは、既存`awop-04-01-D0-task-state-process-contract.test.ts`が旧Migrationの`::jsonb`表記だけを文字列照合して失敗した。現行Schemaと同じdefaultを検査するよう、当該Assertionだけを修正する。

## Write Scope

- `src/control-server/task-assignment/task-state-repository.ts`
- `tests/unit/awop-09-05-c1-i3-implementation-fact-lifecycle-port.test.ts`（既存Contractの根拠がある場合だけ）
- `tests/unit/awop-04-01-D0-task-state-process-contract.test.ts`（Migration defaultのAssertionだけ）
- `prisma/migrations/00000000000045_awop_10_08_c0_required_artifacts/migration.sql`

Scope外の実欠陥が判明した場合は変更前にReportする。既存の正常Testを増やしたり、全SuiteをWorkerが反復したりしない。

## 対象

- [x] DONE遷移で既存の`completedAt`契約とArtifact必須条件を両立する
- [x] 新規Migrationのdefaultを現行Prisma Schemaと一致させる
- [x] 旧Migration表記に結び付いたUnit Assertionを現行Schema契約へ合わせる

## 受け入れ条件

- [x] CIで失敗した2件と上記の旧表記Assertionが対象Testで成功する
- [x] 影響するTypecheck、Lint、`git diff --check`が成功する
- [x] PR #112の最終Headで通常Checkと必須DB Gateが成功する

## 実行境界

Workerはローカル差分と既存Testだけを扱う。GitHub、Staging、製品DB、Credentialには接続しない。PR Branchへの差分転送とCI確認はCoordinatorが担当する。

## Coordinator確認（2026-09-29）

Worker attempt 1〜3のReportと実差分を照合し、変更はTask State Repository、未適用の新規Migration、旧表記を要求したUnit Assertionの3ファイルだけと確認した。隔離PR BranchのCommit `74c1c01`で対象Test 14件成功、DB操作を要する2件は明示的にskip。Prisma baseline、`typecheck:web:run`、`typecheck:control-plane-tests`、対象ESLint、`git diff --check`が成功した。PR #112の当時のHead `74c1c01224bc8868551707660cba9b669b498646`で通常CheckとCritical database gatesが成功した（GitHub Actions Run `36559566732`）。PRは通常公開状態、`main`宛て、競合なし。Staging Deployは本Ticketの対象外。

## PR #112 Head更新後の追跡Evidence（2026-09-29）

正式仕様PR #215のMerge後、Control Plane [PR #112](https://github.com/awop-work/awop-control-plane/pull/112)のHeadは`0a6aed8240654e5c267dc25f0722aa46f08d0acf`へ更新された。これに対応する[GitHub Actions Control Plane CI #638](https://github.com/awop-work/awop-control-plane/actions/runs/36574166865)は同じHead SHAで完了・成功し、通常CheckとCritical database gatesがともに成功した。上の`74c1c01`での局所TestはR2修正時点のEvidenceとして保持し、更新後Headで再実行した結果とは扱わない。Staging Deployと実VPS容量の判定は、この追記の対象外。
