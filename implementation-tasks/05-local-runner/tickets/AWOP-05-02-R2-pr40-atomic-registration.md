# AWOP-05-02-R2: PR #40 Pairing登録の原子性修正

- 状態：DONE
- 優先度：P0
- 見積もり：3人日（PRレビュー追補）
- 種別：PRレビュー追補
- 親チケット：AWOP-05-02
- 対象Ticket：AWOP-05-02-C0、AWOP-05-02-C2
- 対応要件：`requirements/05-local-runner.md` 8.1
- 対応AC：20.1共通安全確認
- 依存：AWOP-05-02-C0、AWOP-05-02-C1、AWOP-05-02-C2、AWOP-05-02-R1、ADR 0007

## 目的

PR #40のレビュー指摘に対応し、Pairing Code消費とRunner登録結果を一つの永続化境界で確定する。Runner作成失敗時にはCode消費を残さず、登録応答の消失後は同じCodeから既存の登録結果を再取得できるようにする。

## Write Scope

- `prisma/schema.prisma`
- `prisma/models/runner.prisma`
- `prisma/migrations/00000000000006_awop_05_02_atomic_registration/migration.sql`
- `src/control-server/pairing-exchange.ts`
- `src/control-server/persistence/pairing-code-store.ts`
- `src/control-server/persistence/runner-registration.ts`
- `tests/unit/awop-05-02-pairing.test.ts`
- `tests/unit/awop-05-02-runner-registration.test.ts`
- `tests/integration/awop-05-02-pairing-store.test.ts`
- `tests/integration/awop-05-02-registration.test.ts`
- `tests/integration/prisma-baseline.test.ts`
- `implementation-tasks/05-local-runner/tickets/AWOP-05-02-R2-pr40-atomic-registration.md`
- `implementation-tasks/summaries/tickets/05-local-runner/AWOP-05-02-R2/`

既存のRunner／Pairing永続化を最小限に変更する。新しいPackage、汎用Retry基盤、HTTP／WSS Endpoint、CLI Command、Keychain／Session／Repository Bindingは追加しない。WorkerはBranch操作、Ticket状態変更、PR操作を行わない。

## 対象

- [x] Pairing Code消費とRunner作成・登録結果Bindingを一つのTransactionで確定する
- [x] Runner作成または登録結果保存が失敗した場合、Pairing Codeを未消費の状態へRollbackする
- [x] 応答消失後の同一Code再送で、同じ登録結果を返し、新しいRunnerを作成しない
- [x] ConsumeからRunner登録確定までにRestore Generationが切り替わった場合、旧GenerationのCodeで登録を確定しない
- [x] 同時登録でRunnerと登録結果を一件だけ確定する

## 対象外

- Pairing Codeの有効期間、形式、表示契約の変更
- Client指定Runner ID／Owner／Originを許可する変更
- Credential発行・保存、Safety Gate昇格、Runner Session開始
- 自動Retry、Backoff、Outbox等の将来拡張
- PR Merge、Force Push、既存Migrationの書き換え

## 受け入れ条件

- [x] Runner作成失敗後にPairing Codeの消費副作用が残らず、有効期間・Owner・Origin・Generationが同じなら再試行できる
- [x] 登録Commit後に応答が失われても、同じCodeの再送は同じRunner ID、Owner、Canonical Control Server Originを返し、Runner件数を増やさない
- [x] Pairing消費とRunner登録の間にRestore Generationを切り替える競合では、旧Codeの登録結果をCommitしない
- [x] 同一Codeの並行要求は一つのRunnerだけを作成し、後続の同一Code要求は確定済みの同じ結果を取得する
- [x] 改変Code、期限切れ、別Owner、別Origin、Client指定ID／Contextは引き続き拒否し、Secret、Credential、Path、Project Dataを保存・出力しない
- [x] 既存Migrationを変更せず、前進Migrationで既存Pairing Recordを安全に移行できる
- [x] RunnerとのRelation、Nullable一意Binding、Foreign KeyがPrisma複数Schemaと前進Migrationで一致する

## 検証

- [x] Prisma Schema Validate／Generateと前進Migration
- [x] Migration checker：`ALTER TABLE ... ADD COLUMN`を含む前進MigrationとCurrent Schemaを比較できる
- [x] Unit Test：Runner作成失敗Rollback、応答消失Replay、同時要求、入力拒否
- [x] 専用DB Integration Test：原子Commit／Rollback、Restore Generation競合、同一結果Replay、Fixture Cleanup
- [x] Compiled Test discovery、Typecheck、Lint、`npm run check`
- [x] `git diff --check`

## Evidence

- GitHub PR #40 review `PRR_kwDORLAzzs8DlRBZ`
- Coordinator専用PostgreSQL Integration：10件成功、失敗・Skip 0件。Restore Generation commit raceを含む。
- `npm run check`：207件中167件成功、40件Skip、失敗0件。Web Build成功。
- `git diff --check`：成功。
- `docs/adr/0007-w5-access-pairing-acceptance-baselines.md`
- `requirements/05-local-runner.md`
- `implementation-tasks/05-local-runner/tickets/AWOP-05-02-C0-pairing-exchange.md`
- `implementation-tasks/05-local-runner/tickets/AWOP-05-02-C2-registration-binding.md`

## 実装メモ

Pairing CodeのDigestは同一Codeの検索に利用できるが、Raw Codeは保存しない。確定済みのCodeから既存Runnerを一意に取得できる最小の永続Bindingを持たせ、未完了のConsume状態を作らない。Transaction内で現在のRestore Generationを再確認し、登録確定と同じ整合性境界でFenceする。
