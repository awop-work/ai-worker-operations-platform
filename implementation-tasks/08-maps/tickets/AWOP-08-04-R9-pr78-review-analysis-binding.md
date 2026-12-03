# AWOP-08-04-R9: PR #78 初期解析Analysis／Delegation bindingのDraft接続

- 状態：DONE
- 優先度：P0
- 見積もり：4人日（PR再レビュー追補）
- 種別：PRレビュー追補
- 対応要件：`requirements/08-maps.md` §13.7〜13.9、§13.11〜13.12、`requirements/09-interface-and-artifacts.md` §16.4、ADR 0006
- 対応AC：AWOP-08-04親TicketのAC-09
- 親チケット：AWOP-08-04
- 対象PR：#78
- 依存：AWOP-08-04-C0、AWOP-08-04-C1、AWOP-08-04-R3、AWOP-08-04-R3-F1、AWOP-08-04-R5、AWOP-08-04-R6、AWOP-08-04-R8

## 目的

Project Adminが明示的に開始した初期解析について、対象Repository、認可済みRunner、実際の解析担当者、解析時の基準Commit／Map snapshotをServer-ownedなAnalysis／Delegation bindingとして固定し、そのbindingからBaseline Draftを作成できるようにする。Project内の最新ACTIVE RepositoryやDraft作成時の任意Memberを解析結果の根拠にしない。

## Group実装境界

正式Group IDは`AWOP-08-04-PR78-FOLLOWUP`、Integration targetは`main`、Group BranchはPR #78用の専用Branch（Coordinator worktreeでは`codex/awop-pr78-ci-fix-root`、push対象refは`codex/awop-08-04-pr`）とする。R9→R10→R11は同一Group Branch上で逐次実装し、同じ永続化ファイルを同時に変更しない。

## Write Scope

- `src/control-server/analysis/initial-analysis.ts`
- `src/control-server/analysis/baseline-draft-lifecycle.ts`
- `src/control-server/persistence/baseline-draft-repository.ts`
- `prisma/schema.prisma`
- `prisma/migrations/00000000000014_awop_08_04_analysis_binding/migration.sql`
- `tests/unit/awop-08-04-initial-analysis-runner-binding.test.ts`
- `tests/unit/awop-08-04-baseline-draft-lifecycle.test.ts`
- `tests/integration/awop-08-04-version0-initial-analysis.test.ts`
- `tests/integration/awop-08-04-baseline-draft-persistence.test.ts`
- `implementation-tasks/summaries/tickets/08-maps/AWOP-08-04-R9/`（新規Summaryのみ）

`src/local-runner/**`、Runner認証基盤の汎用仕様、R10のMap Node／Edge反映、R11の複数Repository Version進行、画面／Route、`package.json`、既存Summary、Ticket状態、`EXECUTION_ORDER.md`は変更しない。Migrationが不要な場合は追加せず、既存Migrationを変更しない。

## 対象

- [x] 初期解析開始の成功時に、対象Project／Repository、Serverが認可したRunner、委任された解析担当者、基準Commit、MapRoot／MapVersion snapshotを含む耐久または改竄検知可能なServer-owned bindingを発行し、Draft作成へ渡せるようにする
- [x] Draft作成はbinding参照だけを受け、Repository、基準Commit、Map snapshot、解析担当者をbindingから導出する。clientのRepository／担当者値やProject内の最新ACTIVE Repositoryを採用しない
- [x] bindingのProject／Repository／Runner／担当者不一致、期限・状態・基準snapshot不備、未割当Memberによる作成／claimをfail-closedで拒否する
- [x] 保存された解析担当者だけがDraftをedit／submitでき、Project Adminのconfirm権限、既存Runner A／B一致検証、`REPOSITORY_READ`／`MAP_DRAFT_SUBMIT` capability境界を維持する

## 対象外

- Draft contentのNode／EdgeをMapへ反映する処理（R10）
- Project-global VersionのRepository snapshot carry-forward（R11）
- Runner Transport／API／画面への接続、Source本文の送信、Task-bound MapChangeSetの再設計
- 未公開環境の後方互換Layer、別TicketのCI／全体回帰修正

## 受け入れ条件

- [x] Initial AnalysisのSTARTED結果とRunner delegationが同一のServer-owned binding参照を持ち、bindingから対象Repository、認可Runner、解析担当者、基準Commit／Map snapshotを再検証できる
- [x] Repository Aを明示解析した後、`updatedAt`が新しいACTIVE Repository Bを同じProjectへ追加／更新しても、Aの解析DraftはAのRepository／Commit／担当者へbindingされるDB Integration Evidenceがある
- [x] Aの解析bindingを持たない同一Project MemberがDraftを作成／claim／edit／submitできず、Project Adminだけがconfirmできる
- [x] clientがRepository、analyst、runner、base snapshotを差し替えた入力、別Projectのbinding、未認証または期限切れbindingを副作用なしで拒否する
- [x] Migration／Prisma契約、既存R3のRunner差し替え拒否、既存Audit／stale境界、`git diff --check`が回帰しない

## 検証

- [x] Initial Analysis bindingのFocused Unit Test（positive、Runner A／B、binding欠落／不一致、delegation失敗）
- [x] Draft lifecycleのUnit Test（bindingからの導出、未割当Member拒否、担当者境界、Project Admin confirm）
- [x] 専用loopback PostgreSQL `awop_test`でA／B Repository、基準Commit、解析担当者、Draft作成のProject境界とcleanupを確認する
- [x] `npx prisma validate --schema=prisma`
- [x] `npx prisma generate --schema=prisma`
- [x] 対象Typecheck、対象Lint、`git diff --check`

## 実装メモ

既存のProject／Runner／Repository Runner Binding／MembershipのServer-owned情報を再利用する。clientが analystUserId を自由に渡す設計や、署名だけでDatabase状態を再検証しないopaque tokenは採用しない。初期解析開始時のbindingとDraft createの受け渡し方法が既存Portに存在しない場合だけ、最小の専用Record／Portを追加する。R10／R11が後続で同じRepository Adapterを拡張するため、構造反映やVersion carry-forwardを先取りしない。

## Coordinator受入記録

- 2026-09-04: attempt-03 の `completed` Reportを確認し、`_collect AWOP-08-04-R9` を実行した。
- 実差分はWrite Scope内。Workerの局所検証（Unit 10件、Integration 12件＋DB無効時3件skip、Prisma／TypeScript／Lint／Build、`git diff --check`）を確認した。
- Coordinatorが専用 `awop_test` の一時Schemaで、R9対象Integration 2ファイル・15件を実行し、Migration、Repository A／B固定、stale拒否、Version 0、cleanupを確認した。
- Repository全体Full Check、PR CI、main統合後の親AC-09確認はIntegration Gate／PR CIへ委譲する。
