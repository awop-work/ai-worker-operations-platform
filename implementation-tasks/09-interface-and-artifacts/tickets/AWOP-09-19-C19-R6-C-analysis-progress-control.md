# AWOP-09-19-C19-R6-C: 初期分析の進捗永続化・読取

- 状態：DONE
- 所有Repository：awop-control-plane
- 優先度：P1
- 見積もり：2人日
- 対応要件：親 [AWOP-09-19-C19-R6](./AWOP-09-19-C19-R6-initial-analysis-progress.md) の利用者依頼・設計・受け入れ条件
- 対応AC：本Ticketの受け入れ条件
- 依存：AWOP-09-19-C19-R6-P
- Group Branch：coordination/initial-analysis-progress-20261006

## 目的

認可済み初期分析の最新報告を永続化し、受付・解析・Draft保存・失敗・未確認をBrowserへ返す。

## Write Scope

- `prisma/schema.prisma`
- `prisma/migrations/20261006000000_initial_analysis_progress/migration.sql`
- `src/app/api/runner/v1/initial-analysis/progress/route.ts`
- `src/control-server/runner/initial-analysis-production-transport.ts`
- `src/control-server/runner/initial-analysis-progress.ts`
- `src/control-server/persistence/analysis-binding-repository-contract.ts`
- `src/control-server/persistence/analysis-binding-repository-mapping.ts`
- `src/control-server/persistence/analysis-binding-repository-store.ts`
- `src/control-server/persistence/project-dashboard-read-model-contract.ts`
- `src/control-server/persistence/project-dashboard-read-model-selects.ts`
- `src/control-server/persistence/project-dashboard-read-model-map-mapping.ts`
- `src/control-server/persistence/project-dashboard-read-model-reader.ts`
- `src/instrumentation.ts`
- `tsconfig.control-plane-tests.json`
- `src/app/api/projects/[projectId]/baseline-analysis/route-implementation.ts`
- `src/app/api/projects/[projectId]/baseline-analysis/setup-read.ts`
- `tests/unit/initial-analysis-progress.test.ts`
- `tests/integration/initial-analysis-progress.test.ts`
- `tests/project-maps/repository-setup-projection.test.ts`
- `tests/unit/project-analysis-setup.test.ts`

## 対象

- [x] 親R6の設計レビュー後、上記Scopeで実装・局所検証を行う。
- [x] 設計時点のScope案。実Dispatch前にSourceと接続先を照合し、必要な追加PathだけをCoordinatorが予約する。

## 対象外

- 親R6の対象外をすべて引き継ぐ。別Repository、共有要件、正式TicketとSummaryをWorkerが編集しない。
- 外部接続、秘密値取得・出力、開発DB変更、Commit・Push・Merge・Deploy、実分析の再開始。
- 現在の未Commit変更の上書きや破棄。

## 受け入れ条件

- [x] Runner認証とProject／Repository／Bindingの権限を再確認し、古いSession／Generation、越境、期限切れ、異内容再送と状態退行を拒否する。
- [x] 同一報告の再送と競合が安全に処理され、最新報告とServer受領時刻が永続化される。
- [x] 旧Bindingの開始を捏造せず、実Draft保存で下書き確認待ちを返す。報告途絶は停止や失敗と断定しない。
- [x] 既存Browserの読取認可を維持し、現在のRepositoryとBindingに一致した進捗だけを返す。

## 検証

- [x] 型検査・対象Unitと、専用awop_testの隔離Schemaで認可・再送・順序・競合・旧DataのDB検証を実行する。
- [x] Forward MigrationのSchema整合を確認する。awop_devへ適用しない。
- [x] git diff --checkを確認し、実行したCommandと未確認の境界をReportで返す。

## 実装メモ

実行先のnode_modulesは通常Checkoutから独立している。CoordinatorがProtocolの局所Build成果を作業先node_modulesへ反映済みで、公開SHAやlockfileは変更しない。ネットワークInstallは行わない。Prisma generateはこの作業先だけで行い、DB接続はしない。DB Gateの実行はCoordinatorが所有する。

## 実装計画

Pの `RunnerInitialAnalysisProgressReport` と `parseRunnerInitialAnalysisProgressReport` を使う。既存Transport compositionに `reportProgress(principal, report)` を接続し、専用POST Routeから呼ぶ。新しい独立SessionやTaskを作らない。

Browserの `initialAnalysis.progress` はnullまたは `{ analysisBindingId, state, phase, issuedAt, startedAt, lastReportedAt, expiresAt, failureCode }` とする。stateはQUEUED／RUNNING／PUBLISHING／DRAFT_REVIEW／FAILED／EXPIRED、phaseはPのphaseまたはnull。各時刻はServer由来ISO文字列、未記録の時刻はnull。failureCodeは既存安全なReason Codeまたはnull。実DraftがあればDRAFT_REVIEWを優先し、失敗・期限切れ・旧Dataの未確認を保持する。報告途絶は時刻からWebで警告として導出し、Domain状態には追加しない。

- [x] 認可正常系、越境、旧Session／Generation、同内容再送、同sequence異内容、順序逆転、同時更新、終了後退行、既存Draftと期限切れを対象Testに追加し、未実装による失敗を確認する。
- [x] 最小のForward MigrationとNullable進捗FieldをAnalysisBindingへ追加する。既存Dataに開始時刻を補完しない。Prisma generateで生成Clientを更新する。
- [x] 認証済みPrincipalからRunner／Session／Generationを照合し、既存Project Scope認可とBinding条件を再確認する。報告更新はTransactionと楽観的条件で順序・再送を処理する。
- [x] DashboardのselectとMap projectionへ進捗を接続し、baseline-analysis GETから上記DTOを返す。認可とRepository／Runner選択の契約は維持する。
- [x] `npm run db:validate`、`npm run typecheck:control-plane-tests`と対象Unitを実行する。DB TestはCoordinatorが隔離awop_testで実行できるよう準備し、未実行のDB GateはReportに残す。全体Buildを子ごとに重複実行しない。
- [x] WへDTOの名前・null条件・優先順位とFixtureを引き渡す。Protocol公開や開発DBへのMigration適用は行わない。

## 共通制約

親R6を設計の正本とする。設計レビューと先行Contract確認前にはREADYへ変更しない。既存差分を基準入力として把握し、Scopeに含まれる他者変更との競合を解消してから編集する。新しい手書きSource・TestはTypeScript／TSXとする。

## Coordinator受入Evidence

2026-10-06: Worker attempt 3の正規型検査・Test Build・27対象Test・変更PathのLint・差分検査が成功。以前のPrisma generate/validate成功を保持。Coordinatorが最終compiledで隔離awop_testのMigrationとDB Gateを実行し、親caseと実SAFE_STOPPED ingressのsubtestの計2件が成功、失敗/skip0。作成したSchemaだけをcleanupした。認可・Session/Generation・Credential失効・Snapshot、再送/順序/競合、旧Data、実Draft、期限と失敗の永続読取を確認。独立レビューP1（失敗ResultでREVOKEDとなった後の記録消失）を再現・修正し、同じ認可とSnapshot内のFAILEDだけを表示することを再レビュー済み。重大な未解決指摘なし。既存Result ingress、開始認可、公開依存SHA、開発DBは変更していない。Source/DTOは既存selectとprojectionへ局所化し、不要Layer/旧経路は追加していない。
