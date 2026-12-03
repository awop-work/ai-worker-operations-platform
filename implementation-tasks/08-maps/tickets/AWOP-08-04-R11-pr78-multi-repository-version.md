# AWOP-08-04-R11: PR #78 複数RepositoryのProject-global Map Version進行

- 状態：DONE
- 優先度：P0
- 見積もり：4人日（PR再レビュー追補）
- 種別：PRレビュー追補
- 対応要件：`requirements/08-maps.md` §13.4〜13.9、§13.11、`requirements/09-interface-and-artifacts.md` §16.4、ADR 0006
- 対応AC：AWOP-08-04親TicketのAC-09
- 親チケット：AWOP-08-04
- 対象PR：#78
- 依存：AWOP-08-04-R10

## 目的

Projectごとに一つのMapRootを持ち、RepositoryごとのMapVersionで基準Commitを保持する現行Schemaを、複数Repositoryでも破綻しないProject-global Version semanticsへ接続する。Repository A→Bの順にBaselineを確定しても、Aの次の初期解析／Draft／confirmが恒久的なVersion conflictにならない状態を作る。

## Group実装境界

Group ID、Integration target、Group BranchはR9／R10と同じ`AWOP-08-04-PR78-FOLLOWUP`／`main`／PR #78専用Branchとする。R10受入後にのみDispatchし、R9／R10と同時に同じ永続化ファイルを変更しない。

## Write Scope

- `src/control-server/persistence/baseline-draft-repository.ts`
- `prisma/schema.prisma`（既存のProject-owned root／Repository-bound versionだけでは表現できない最小変更が必要な場合のみ）
- `prisma/migrations/00000000000016_awop_08_04_multi_repository_version/migration.sql`（Schema変更が必要な場合のみ）
- `tests/integration/awop-08-04-baseline-draft-persistence.test.ts`
- `tests/integration/awop-08-04-version0-initial-analysis.test.ts`（複数RepositoryのVersion 0／初期解析境界回帰だけ）
- `implementation-tasks/summaries/tickets/08-maps/AWOP-08-04-R11/`（新規Summaryのみ）

R9のAnalysis／Delegation binding、R10のDraft構造contract／Node／Edge apply、Runner／API／画面、既存Migration、既存Summary、Ticket状態、`EXECUTION_ORDER.md`は変更しない。R10受入前に着手しない。

## Coordinator決定

`requirements/08-maps.md` §13.4の「Baseline Mapは一つのVersion」と、ADR 0006のProject-owned MapRoot／Repository-bound MapVersionを満たすため、Project-globalな`MapRoot.versionNumber`を正本とする。すでにBaseline snapshotを持つ未変更Repositoryは、confirm時に同じGlobal Versionへ不変のMapVersion／Node／Edge snapshotをcarry-forwardする。まだBaseline snapshotを持たないRepositoryには、Version 0のダミーRepository、空Commit、偽のSource Digestを作らず、そのRepository自身の初期解析後に最初のsnapshotを作る。

## 対象

- [x] `readCurrentBinding()`がProject内の最新`updatedAt` Repositoryを推測せず、R9のServer-owned repository bindingから対象を読み取る
- [x] Baseline confirmがGlobal MapRoot Versionを一度だけ進め、既存Baseline snapshotを持つ他Repositoryも新Global Versionへcarry-forwardして、各RepositoryのCURRENT MapVersionとMapRootのVersion関係を保つ
- [x] carry-forwardしたMapVersionが基準Commit、sourceDigest、Node／Edge identityを保持し、対象Repositoryの変更だけが新しいsnapshot構造へ置き換わる
- [x] Serializable／optimistic guardとstale再確認を維持し、同時confirmの二重Version、旧MapVersion上書き、別Project越境を拒否する

## 対象外

- Repository registrationだけで初期解析を開始すること
- R9のbinding発行、R10の構造contract／Map projection、Task Impact／Map Change Approvalの追加
- Repository-independent Version semanticsへの変更。別の意味へ変更する場合はCoordinatorの再DecisionとADRを先に行う
- Runner Transport／API／画面、全体CI／別PRの修正

## 受け入れ条件

- [x] 実PostgreSQLでRepository Aをconfirmし、続けてRepository Bをconfirmした後、Aを再度Draft／confirmできる。Aが`VERSION_CONFLICT`で恒久的に停止しない
- [x] A→B→Aの各Global Versionについて、MapRootのVersion、各RepositoryのCURRENT MapVersion、基準Commit、carry-forwardされたNode／Edge snapshotをqueryで確認できる
- [x] 未BaselineのRepositoryを含むProjectでも、dummy MapVersion／空Commitを作らず、対象Repositoryの初期解析bindingからDraftを作成できる
- [x] 同時confirm、stale Draft、Repository／Project不一致、MapVersion欠落／不整合をfail-closedで拒否し、既存Audit／rollbackを維持する
- [x] R9／R10の受入条件、`npx prisma validate --schema=prisma`、対象Validation、`git diff --check`を回帰させない

## 検証

- [x] A→B→Aの専用DB Integration Test（各MapRoot／MapVersion／Node／Edge snapshot queryを含む）
- [x] 未Baseline Repository、carry-forward、同時confirm／stale拒否の否定系
- [x] Migrationが必要な場合の`npx prisma validate --schema=prisma`、`npx prisma generate --schema=prisma`
- [x] 対象Typecheck、対象Lint、`git diff --check`

## 実装メモ

Project-global Versionを採用するが、既存Nodeの意味と内部IDはVersion間で維持する。carry-forwardは既存snapshotを不変に保つ最小方式とし、未解析RepositoryへVersion 0用のSentinelを導入しない。既存R10のMap apply primitiveを再利用し、Version semanticsのためだけにRepository別独立Versionへ戻さない。

## Coordinator受入記録

- 2026-09-04: attempt-01の`completed` Reportを確認し、`_collect AWOP-08-04-R11`を実行した。実差分はR11のWrite Scope内で、R9／R10の専用ファイルと既存Migrationは変更されていない。
- Workerの局所Validation（`npx prisma generate --schema=prisma`、`npx prisma validate --schema=prisma`、対象Integration、`npm run typecheck:spikes`、対象ESLint、`git diff --check`）の成功を確認した。
- Coordinatorが専用`awop_test`の一時SchemaでR11のBaseline Draft Integrationを実行し、15件（local 12件、PostgreSQL 3件）とVersion 0／初期解析Integration 5件（local 4件、PostgreSQL 1件）を全件成功確認した。A→B→AのGlobal Version、RepositoryごとのCURRENT MapVersion、carry-forwardされたNode／Edge、未Baseline Repository、stale／不整合／rollback境界をqueryで確認した。
- Repository全体Full Check、PR CI、main統合後の親AC-09確認はGroup Integration Gate／PR CIへ委譲する。
