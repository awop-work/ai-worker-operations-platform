# AWOP-05-11-PR2: Control Plane の最新 main への統合

- 状態：DONE
- 優先度：P0
- 見積もり：3人日
- 親チケット：AWOP-05-11
- Execution Repository：`awop-control-plane`
- 対応要件：[05 Local Runner](../../../requirements/05-local-runner.md) 節8.4、8.6、[09 Interface and Artifacts](../../../requirements/09-interface-and-artifacts.md) 節15.1
- 対応AC：AWOP-05-11-C1／C3／C6-R1／R4の受入条件
- 依存：AWOP-05-11-C1、C3、C3-R1、C4、C6-R1、C6-R4（DONE）、最新 main の取得
- Environment Profile：`none`

## attempt-09までの競合解消作業（履歴）

PR #98のHead `delivery/awop-05-11-control-plane-source-20260926` はGitHub上で`main`と競合している。最新mainを基準にした割当Worktreeには受入済みC1／C3／C6-R1／R4の差分と`.rej`診断が残っている。今回の作業はControl Planeの6競合箇所を一括で読み、最新main上の製品Source／Testへ正しく統合すること。`.rej`は読取専用の診断として使い、編集しない。TicketのWrite Scope内だけを直し、R11、12-05、既存の別Ticket差分を混ぜない。C1／C3 DBはattempt-08で接続前に失敗しており、Schema変更はないため再実行しない。対象Typecheck／Buildと各競合箇所に対応する局所Testを実施し、解消Pathと残るGateを報告する。Workerはbranch切替、stash、commit、pushを行わない。Coordinatorが専用PR Worktreeへ検証済み差分を反映し、最終PR GateとPushを行う。

## attempt-09後のGitHub CI結果（2026-09-26）

競合解消merge commit `f0b6b525` をPR #98のHeadへpushし、GitHubは`MERGEABLE`と判定した。最新CIでは`check:no-classes`のみが失敗し、`artifact-production-volume.ts`内の`ArtifactProductionVolumeConfigurationError`／`ArtifactProductionVolumeError`、`task-transport.ts`内の`TaskTransportError`、およびC1 Integration fixture内の`IntegrationArtifactVolume`が違反として報告された。DB Gateは未実行（skip）。attempt-09で完了したTypecheck、Build、対象37 Unit Test等のWorker検証結果は維持し、今回の修正では4宣言と対応するCI品質Gateだけを扱う。

## attempt-10回収後（2026-09-26）

Workerは対象3 Fileの4宣言を既存`createErrorConstructor`規約とFixture factoryへ置き換えた。変更はPR WorktreeへWorker検証版とSHA-256一致で移し、TypeScript ASTで対象3 Fileにclass宣言／式がないこと、差分範囲、`git diff --check`を確認した。Worker報告の対象TypeScript compile、ESLint、変更File検査も成功。PR Worktreeで`npm run check:no-classes:run`を直接起動した際は生成済み`dist`がなく実行できなかったため、同Worktree上でASTを直接確認した。Commit `9edebb3943626d78fe4358615deb8e326e79fa36`を既存PR #98へpushし、GitHub上で`MERGEABLE`、CI `check`は実行中。DB Gateは今回再実行していない。TicketはCI結果確認まで`IN_PROGRESS`。

## PR #98 CI結果と次の作業（2026-09-27）

Head `9edebb3943626d78fe4358615deb8e326e79fa36`はGitHub上で`MERGEABLE`。CI `check`はUnit Test `result receipt identity is idempotent and project scope is enforced`だけが失敗し、`createWithOutcome`から`mapStorageError`へ進んで`COMMAND_RESULT_REPOSITORY_STORE_UNAVAILABLE`となった。DB Jobはこの失敗でSkipされた。今回のWorker作業はResult Repositoryと当該Fake DB／Testの契約を一緒に調べ、原因を特定して最小修正すること。対象Unit Test、Typecheck、差分検査だけを実行し、成功済みC1／C3 DBとC6実Runner Gateを再実行しない。WorkerはCommit／Pushを行わず、CoordinatorがPR Worktreeへ差分を反映しCIを再確認する。

## attempt-11回収後のCritical DB修正（2026-09-27）

Unit FakeのACK経路修正をPR #98 Head `c5b99d154f05fdc7473e543ff1234524ca3f0a5f`へ反映し、対象Unit 6件とCI通常`check`は成功した。Critical database gatesは22件中1件失敗。`tests/integration/awop-09-02-C1-result-replay-stale-guard.test.ts`の`replayed commands and persisted Results remain guarded across repository instances`で、後半の`resultRepository.create`が`COMMAND_RESULT_REPOSITORY_STORE_UNAVAILABLE`となった。`insertCommandAndResult`はCommandを`PENDING`／`sent_at=NULL`で挿入し、Result RepositoryのACKは`SENT`と`sent_at`を要求する。WorkerはこのFixtureと実Repository契約を一括確認し、該当Caseの最小修正を行う。対象Integration 1 Fileを専用`awop_test`の使い捨てSchemaで実行し、既成功の他DB Gate・実Runner Gateをローカルで再実行しない。Coordinatorが差分をPRへ反映し、CIを再確認する。

## PR #98最終CI結果（2026-09-27）

attempt-12のFixture修正は1行で、追加Commandを`SENT`かつ送信時刻付きで作成する。Workerの局所DBはSandbox内から接続できず、本体Caseは未実行だったため、外部BlockerとはせずCoordinatorが既存PRへ反映した。Head `9b7b1503fbbfcf090ee97fd5586c057ada6d80ca`でGitHub CI通常`check`とCritical database gatesが両方成功し、`MERGEABLE`。PR差分は本TicketのWrite Scope内、`git diff --check`成功。成功済みC6実Runner Gateは再実行していない。次のWorker作業はこの固定Evidenceの読取照合と`completed`報告だけとし、コード変更・Test再実行を行わない。

## 現在のCI修正（attempt-10）

PR #98の競合解消merge commit `f0b6b525` はbranchへpush済みで、GitHubは`MERGEABLE`と判定した。CIの`check`は`check:no-classes`で失敗し、次の4宣言を検出した。`artifact-production-volume.ts`の`ArtifactProductionVolumeConfigurationError`／`ArtifactProductionVolumeError`、`task-transport.ts`の`TaskTransportError`、C1 Integration fixtureの`IntegrationArtifactVolume`。これらを最新mainの既存関数型規約に合わせ、Ticket Write Scope内だけで修正する。attempt-09で通過済みのTypecheck／Build／37対象Unit Testは無条件に繰り返さず、変更Pathの必要最小検証と該当するCI品質Gateだけを確認する。C1／C3 DBとC6実Runner Gateは変更影響がないため再実行しない。WorkerはCommit／Pushせず、Coordinatorが反映・Pushする。

## 目的

受入済み AWOP-05-11 の Control Plane 差分を最新 main と統合し、PR #98の競合を解消して再提出できる状態にする。関係のない12-05／R11／旧作業差分は含めない。

## Write Scope

- `.github/actions/run-product-database-gates/action.yml`
- `next.config.ts`
- `package.json`
- `package-lock.json`
- `tsconfig.control-plane-tests.json`
- `src/app/api/runner/v1/register/route.ts`
- `src/app/api/runner/v1/commands/`
- `src/app/api/runner/v1/messages/`
- `src/auth/server-production-runtime.ts`
- `src/auth/server-runtime-owner.ts`
- `src/control-server/persistence/command-outbox/`
- `src/control-server/persistence/artifact-production-volume.ts`
- `src/control-server/runner-transport/`
- `src/control-server/workflow/finalizer/remote-cancel-production-composition.ts`
- `src/instrumentation.ts`
- `tests/integration/awop-02-05-invite-lifecycle/runtime-and-token-read.test.ts`
- `tests/integration/awop-05-11-c1-task-transport.test.ts`
- `tests/integration/awop-05-11-c3-artifact-production-wiring.test.ts`
- `tests/integration/awop-05-11-c6-live-transport-fixture.ts`
- `tests/integration/awop-05-11-c6-live-transport.test.ts`
- `tests/integration/awop-09-02-C1-result-replay-stale-guard.test.ts`
- `tests/unit/awop-05-11-c1-task-transport.test.ts`
- `tests/unit/awop-05-11-c3-artifact-production-wiring.test.ts`
- `tests/unit/awop-05-11-c6-r1-owner-bridge.test.ts`
- `tests/unit/awop-09-02-C1-result-replay-stale-guard.test.ts`
- `tests/unit/auth-server-runtime-owner.test.ts`
- `tests/unit/awop-09-04-c1-i2-human-gate-browser-composition.test.ts`

既存の `.rej` は Coordinator が残した移植診断であり、読むだけにする。変更内容は上記の製品 Path に反映する。

## 対象

- [x] 最新 main の関数型 Persistence／Runtime Owner 構成へ、既存 Transport／Artifact／Result の差分を一括移植する
- [x] Patch reject の全箇所と関連する import／型／Test 配線をまとめて解消する
- [x] PROP、12-04／12-06、12-05、R11 の別 Scope を混入させない

## 受け入れ条件

- [x] AWOP-05-11 の Command claim、認証済み message ingress、Result／Artifact の既存受入契約を保つ
- [x] 対象 Typecheck、Build、局所 Unit／Integration が最新 main 上で成功する
- [x] 専用 DB／TLS の再実行は変更影響がある対象 Gate に絞り、既成功の全体検証を無条件に繰り返さない
- [x] `git diff --check` と Scope／秘密値確認が成功する

## Coordinator Gate

2026-09-26 の最新 main は Persistence と Runtime Owner の構成を変更済み。受入済み差分を新しい Group Worktreeへ移したところ、`server-production-runtime`、Outbox／Result Repository、`instrumentation`、関連Testに patch reject が発生した。Worker はこの集合を一度に調べ、最小の移植修正を行う。PR の Push／作成は Coordinator が担当する。

## attempt-03回収後（2026-09-26）

Workerは新しいPersistence／Runtime Owner構成への移植を進め、対象Typecheck、Compiled Unit、Webpack製品Build、差分検査を通した。専用DBのC1／C3 IntegrationとC6実Runner Gateは未実行であり、Ticketは`IN_PROGRESS`。標準Turbopack BuildはWorktree外への`node_modules` symlinkにより失敗した。Coordinatorは固定Protocol SHAを含む既存ローカル依存を割当Worktree内へ複製し、`npm ls @awop/protocol --depth=0`の成功と、既存`awop_test`専用DBの存在を確認した。次attemptは新規外部取得をせず、標準BuildとC1／C3の対象DB Caseだけを確認する。C6実Runner Gateは必要なApp／TLS入力の有無を確認し、未準備なら未検証と記録する。

attempt-04は`local-test-db` ProfileがHost環境の専用DB URLを受け取れず、Codex実行前に停止した。製品・DBのBlockerではなくretry可能なEnvironment設定エラーで、変更Fileはない。割当Worktreeには既存の`.env.local`参照があり、`DATABASE_URL`と`TEST_DATABASE_URL`の対象がそれぞれ`awop_dev`と`awop_test`で異なることをCoordinatorが秘密値を出さず確認済み。次はProfile `none`でDispatchし、対象TestのProcessだけが`.env.local`から`TEST_DATABASE_URL`を読み、`awop_test`専用Schemaを使用する。開発DBをResetしない。

## attempt-05回収後のCoordinator検証（2026-09-26）

最新mainの移植差分に対し、既存`awop_test`の使い捨てSchemaでC1／C3の対象DB Integrationを実行し、2件成功・失敗0・Skip0を確認した。C6実Runner Gateは本Worktreeの`.next/BUILD_ID`がないためTask開始前に停止した。環境ファイルを読み込ませず、試験用のloopback Originだけを設定して同じWorktreeで標準Buildを実行すると、Turbopack Compileは成功したがTypeScriptで次の5件が失敗した。したがってPR2は`IN_PROGRESS`のまま。

- `src/control-server/persistence/artifact-production-volume.ts:168` の`resolvedRoo`
- `src/control-server/runner-transport/task-transport.ts:463` の`expectedDiges`
- 同ファイル`:924` の`contentDiges`
- 同ファイル`:1446` の`result`が`unknown`
- 同ファイル`:1709` の`receivedA`

次attemptはこの5件と周辺の同種の途中入力を一括確認して修正し、対象Typecheckと本Worktreeの製品Buildを通す。`.env.local`は一時退避後に復元されている。C1／C3の成功済みDB Caseを繰り返さず、Build後はCoordinatorがC6の対象実Runner Gateだけを再実行する。

## attempt-06回収後のCoordinator検証（2026-09-26）

Workerは前回のTypeScript 5件とBuildで追加検出した途中切れ識別子を修正し、本Worktreeの標準Buildを通した。Coordinatorは変更後のC1／C3対象DB Integrationを専用`awop_test`で再実行し、2件成功・失敗0・Skip0を確認した。C6実Runner Gateは1件だけ実行したが、VM起動前の無効Pairing Probeで`C6_PROBE_DATABASE_EVIDENCE_UNAVAILABLE`となった。HTTPは401、TCP／TLS到達は各1、Guest Taskは未開始。Fixtureの`registrationDatabaseEvidence`に`COUNT(*)::in`という未完成のSQL Castがあり、Evidence取得失敗の有力原因である。

次attemptはこのSQLだけの単発修正に留めず、C6 Fixture／TestのRaw SQL、文字列内の識別子、今回移植した製品Pathの同種の途中切れを一括点検・修正する。対象の局所Typecheck／Buildを確認し、成功済みC1／C3 DB Caseを無条件に繰り返さない。Coordinatorは修正後にC6実Runner Gateだけを再実行する。失敗は実行・実装上の残件であり、Ticketは`IN_PROGRESS`。
