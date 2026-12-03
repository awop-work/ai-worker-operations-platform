# AWOP-02-08-R2: PR #3 Next.js Web Build import解決

- 状態：DONE
- 優先度：P0
- 見積もり：1人日（PR CI修正Follow-up。親Ticketの標準工数へ二重計上しない）
- 種別：PRレビュー修正Follow-up（CI）
- 対応要件：[02 Project、認証、権限](../../../requirements/02-project-access.md) §4.5、[13 Decisions](../../../requirements/13-decisions.md) §22
- 対応AC：AWOP-02-08-R1のproduction composition／原子的失効を、Next.js Web Buildで配布可能な状態に保つ
- 親チケット：AWOP-02-08
- 先行Follow-up：AWOP-02-08-R1（DONE）
- 対象PR：#3
- 依存：AWOP-02-08-R1、Control Planeの現行Next.js／Turbopack構成

## PR実行Context

- Runtime Repository：`control-plane`
- Integration target：`main`
- Runtime base SHA：`dd4a3339b317c17567fd62015d300e7a489f6a18`
- 対象PR Head：`2e612f0dc955cb13a83fa4438b9e6ea3102957d5`
- PR Head Branch：`migrate/awop-02-08-project-access`
- PR：[ #3](https://github.com/awop-work/awop-control-plane/pull/3)
- 失敗CI：Control Plane CI run `34502183652` の `check` job

このFollow-upは、AWOP-02-08-R1をPR #3へ反映した後に発生したRepository-wide Build失敗だけを扱う。元PRのsource branchへ反映する前に、Coordinatorが差分とPR Headを再確認する。

## 目的

R1で通常のAuth／InstrumentationからProject Access production compositionへ到達可能になったimport graphを、Next.js 16/Turbopackの`build:web`とRepositoryのNode向けCompileの両方で解決できる状態にする。Project Accessの認可、Transaction、Audit、WAITING、Replayの挙動は変更しない。

## CI失敗と判定

- `npm run check`の`build:web`で、R1から到達する`.js` importが対応するTypeScript sourceへ解決されず、`audit-context.js`、`generation-fence.js`、`project-context.js`、`version-guard.js`、`role-permissions-contract.js`、`repository-runner-binding.js`、`project-access-mutation.js`、`structured-logging.js`等の`Module not found`が発生した。
- これはPR #3のproduction compositionを有効化した差分に起因するRepository-wide CI不備であり、仕様外の追加要求ではない。既存mainで未到達だった経路を放置できないため、必須修正の正式Follow-upとする。

## Write Scope

- `next.config.ts`（必要な場合の最小のNext.js解決設定だけ）
- `src/auth/server-bootstrap.ts`
- `src/instrumentation.ts`
- `src/control-server/project-access/project-access-mutation.ts`
- `src/control-server/persistence/membership-repository.ts`
- `src/control-server/persistence/project-repository.ts`
- `src/control-server/persistence/audit-context.ts`
- `src/control-server/persistence/generation-fence.ts`
- `src/control-server/persistence/project-context.ts`
- `src/control-server/persistence/repository-runner-binding.ts`
- `src/control-server/persistence/version-guard.ts`
- `src/control-server/authorization/role-permissions-contract.ts`
- `src/shared/structured-logging.ts`
- `implementation-tasks/summaries/tickets/02-project-access/AWOP-02-08-R2/`（CoordinatorがReportからmaterializeするSummary）

実装はimport解決またはNext.js Build境界の最小変更に限る。Project Accessの認可・永続化・Transaction・Audit・WAITING・Replayのロジック、Prisma Schema／Migration、他Repository、UI、既存Ticket、親Ticket、`main`は変更しない。全Repositoryのimportを一括変換するような範囲拡大は行わず、追加Pathが必要なら理由をReportで返す。

## 対象

- [x] R1で到達可能になったimport graphがNext.js 16/Turbopackで解決される
- [x] Node向けRepository Compile／import rewriteの既存経路を壊さない
- [x] Project Accessの公開挙動とR1の安全不変条件に変更がない

## 受け入れ条件

- [x] `npm run build:web`が成功し、R1起因の`Module not found`がない
- [x] `npm run lint`、`npm run typecheck`、Repositoryの既存Compile／Testが成功する
- [x] 変更がWrite Scope内で、Project AccessのUnit／専用DB・API Gate既存Evidenceと矛盾しない
- [x] import解決以外の仕様・Schema・Migration・認可・Transaction挙動を変更していない
- [x] `git diff --check`に成功し、修正CommitをPR #3のsource branchへforceなしでPushできる

## 検証

- [x] `npm run build:web`
- [x] `npm run lint`
- [x] `npm run typecheck`
- [x] `npm run build:repository`および既存Repository Test
- [x] AWOP-02-08-R1のUnit／専用DB・API Gate既存Evidenceとの回帰確認
- [x] `git diff --check`

## Evidence

- Control Plane CI run `34502183652`：`check` jobはBuild Web段階のimport解決で失敗。R1の対象DB／API Gate、Unit、Typecheck、ESLintは成功済みで、今回の修正対象はBuild境界に限定する。
- Worker-1 attempt-02：`next.config.ts`のみを変更し、Turbopack build、Repository Compile、Typecheck、Lint、Schema validation、`git diff --check`が成功。既存のProject Access／認証／Transaction／Audit／WAITING／Replayロジックは変更していない。
- 修正Commit `bd5a143`をPR #3のsource branchへforceなしでPush済み。修正後Head `bd5a1432c8a162cbb08d0c266d706e973ab9e17f`のControl Plane CI run `34509002328`は依存インストールと`Run checks`を含めて成功し、R1起因のWeb Build import解決不備が解消されたことを確認した。
