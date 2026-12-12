# RequestからDONEまでの連続検証準備（2026-10-08）

AWOP-04-13-V0の範囲で、現在のControl Plane／Runner checkoutにあるTest、Fixture、実行設定を読み取り、次に作る受入Testの境界を整理した。Runtime repositoryのSource／Testや既存差分は変更していない。本書のRuntime Pathは各repository root相対。

## 結論

Request受付、Contract承認とTask生成、Task受領、Command／Result、Verifier／Evaluator、Finalizer、Integration Evidence、DONE条件にはそれぞれ既存Testがある。ただし、Requestから正式受領、実Runner process、検証、local remoteへの統合、Baseline更新とDONEまでを、通常Production Composition／public Routeと実DBで一続きに確認する既存Testは見つからなかった。現状は個別境界の証拠であり、AC-02の連続受入Evidenceにはならない。

AC-02の公開ベータ条件「同じDemoシナリオが3回連続成功」はこの自動化Testの成功回数で代用しない。実Demo受入はAC-02の手順と`TC-12-01-AC-02-01`に従う別の受入である。

## 既存Testと実際の境界

| 範囲 | 既存の主なTest／Fixture | 通る境界と不足 |
| --- | --- | --- |
| RequestからTask Plan | `awop-control-plane/tests/integration/awop-03-01-request-api/`、`awop-control-plane/tests/integration/awop-03-06-task-plan-task-scope.test.ts`、`awop-control-plane/tests/integration/awop-03-07-approved-public-projection.test.ts`、`awop-control-plane/tests/integration/awop-03-08-reapproval.test.ts` | Request API／DB、承認済みProjection、Plan範囲を別々に確認する。単一Flowで実際の通常Request public Routeから受領可能Taskを生成する確認ではない。`tests/integration/awop-03-01-request-api/database-integration.test.ts`は`RUN_DATABASE_INTEGRATION=1`と専用DBが必要。 |
| Runner選択・Supervisor | `awop-control-plane/tests/integration/awop-03-02-requester-runner-supervisor-contract.test.ts`、`awop-control-plane/tests/integration/request-intake-conversation.test.ts`、`awop-control-plane/tests/fixtures/request-intake-runner-process.ts` | Runner認可／Conversation契約と別プロセス上の合成providerはある。Request Intake用child processはTask Workerの実行からDONEまでを実証しない。 |
| 受領・Command／Result | `awop-control-plane/tests/integration/awop-06-03-same-task-concurrency.test.ts`、`awop-control-plane/tests/integration/awop-04-09-finalizer-mock-runner-contract.test.ts`、`awop-control-plane/tests/integration/awop-12-02-control-plane-fixture.test.ts` | claim競合、Mock RunnerとのFinalizer交換、DB-backed fixtureの個別範囲を検査する。Mock Resultは実Runner process／通常Runner Transportの一連の作業を代替しない。 |
| Runner process／Git | `awop-runner/tests/integration/awop-12-02-runner-fixture.test.ts`、`awop-runner/tests/fixtures/awop-12-02-runner/index.ts` | 明示test-only FixtureがDemo Repository、Task Worktree、bare local remoteを作り、隔離・cleanupする。デフォルト`FAKE`で、正式Task ClaimからProduction Control Planeまで接続しない。Process障害は`awop-runner/tests/integration/awop-12-05-runner-faults.test.ts`がloopback／process group単位で扱うが、Request-to-DONEの統合Testではない。 |
| Verifier／Evaluator | `awop-control-plane/tests/integration/awop-04-06-d2-verifier-integration.test.ts`、`awop-control-plane/tests/integration/awop-04-08-d1-validation-evaluation-impact-snapshot.test.ts` | DB opt-inを含む検証結果／Snapshotの個別受入がある。通常経路のEvaluator失敗からSupervisor再計画、再実行、DONEまでを統合しない。 |
| 統合・DONE | `awop-control-plane/tests/integration/awop-04-11-d0-integration-evidence-content.test.ts`、`awop-control-plane/tests/integration/awop-04-11-d2-integration-confirmation-waiting.test.ts`、`awop-control-plane/tests/integration/awop-04-11-d3-done-negative-integration.test.ts`、`awop-control-plane/tests/integration/awop-04-12/done-condition-fault-evidence.test.ts` | Integration EvidenceとDONE拒否条件を確認する。既存の正常系も Request作成から実Runner processまでは遡らない。 |
| Demo | `awop-control-plane/tests/integration/awop-11-02-c1-local-demo-initial-analysis.test.ts` | 固定Demo Commitの初期解析Flow。RequestからDONEを実行しない。 |

`awop-control-plane/tsconfig.control-plane-tests.json`は`tests/integration/awop-*/**/*.test.ts`を含み、`awop-04-13-continuity-validation.test.ts`を置く場合は個別Include追加なしでCompile対象になる。現在の`tests/integration/awop-03-01-request-api/**/*.test.ts`はExcludeされているため、既存Request DB TestのCompileだけを根拠に新しい経路が型検査済みとは言えない。Runnerの`tsconfig.test.json`／`test:integration:compiled`はRunner専用で、Control Planeの統合TestをRunner側のTestとして混ぜない。

## 最小の追加Test案

### Pathと構成

- 主Test: `awop-control-plane/tests/integration/awop-04-13-continuity-validation.test.ts`。通常のRequest public Route／Production Compositionから開始し、認証済みAssigneeの明示受領、実Runner runtimeのprocess起動とCommand／Result transport、Verifier／Evaluator受入、Finalizer、Integration Evidence、DONEとBaseline Versionを確認する。
- 再利用する隔離Git: `awop-runner/tests/fixtures/awop-12-02-runner/index.ts`の明示test-only fixtureとlocal bare remote。既存FixtureはFake実行を含むため、そのままでは実Runner process要件を満たさない。固定Test providerを実processとして起動し、Test用Runtimeと合成入力だけを渡すAdapterが必要。Live Codex／Claude認証は使わない。
- Control Plane側では`awop-control-plane/tests/fixtures/awop-12-02-control-plane/index.ts`の既存DB fixture／隔離方法を調べて再利用し、public RouteのProduction wiringは通常Compositionから構築する。`request-intake-runner-process.ts`はRequest Supervisor用なのでTask Runner Fixtureとして流用しない。

既存Compile境界では主Test一つをControl Planeの `tsconfig.control-plane-tests.json` で型検査・Compileできる。Runnerのprocess Fixture adapterを変更または追加する場合は、Runnerの `tsconfig.test.json` にそのTypeScriptを含めて `test:compile` 対象にする。Ticket scopeではこのTestや設定を追加しておらず、ここは実装前に両packageの最終Include／Excludeを確認する提案である。

### DB・外部境界

- Control Planeは専用のloopback PostgreSQL `awop_test` のみを使用する。開発／本番／Staging DBは対象にしない。`TEST_DATABASE_URL`を受け取り、Test専用schemaを作ってMigrationし、Test完了後に当該schemaだけを削除する形を踏襲する。例は`awop-control-plane/tests/fixtures/request-intake-database.ts`と`tests/integration/awop-12-02-control-plane-fixture.test.ts`の専用DB検査を参照する。
- GitはTestごとに新規temporary directory内のbare local remote／repository／Task Worktreeを作る。ネットワークRemoteへ接続しない。AI出力は固定synthetic provider、CLI接続や外部サービスを呼ばない。
- DB統合は`RUN_DATABASE_INTEGRATION=1`で明示opt-inし、専用DB URLとschemaが確定する前に起動しない。skipをpass扱いしない。

### 完了・cleanup条件

PASSは全て成立した時だけ記録する: Requestと承認済ContractのProject／Requester／Version一致、Task生成と明示Assignee、正しいAssigneeの受領と一意なClaim／Lease／Execution、Runner child process終了code 0とprocess group消滅、Verifier／Evaluatorの受理、期待Commitがbare remoteの基準Branchに存在、対応するIntegration Evidenceの受理、DONE条件通過、Task `DONE`、Baseline Version更新。

各失敗／timeoutではTestを失敗終了させ、TaskがDONEにならないことをassertする。finallyでchild process／groupを停止し消滅を確認、Runner session／test-owned DB recordを片付け、Worktree・local remote・temporary directoryを削除する。cleanupまたはprocess消滅が確認できない場合は成功にしない。Test timeoutはboundedにし、timeout時もcleanupをawaitして終了する。

## 最小ケースとContract対応

| ケース | 観察する結果 | Contract |
| --- | --- | --- |
| 通常系 | Request→質問／承認→Task生成→明示受領→実process→検証合格→local integration／Evidence→DONE／Baseline更新 | AC-02、AC-03、AC-19 |
| Explore正常終了 | Evidence付き結果をSupervisorが受理し、次Actionを決定した後にExplore TaskをDONE。Commit／Push／Baseline更新をDONE条件にしない | AC-16 |
| Explore Evidence不足／Evaluator不合格 | 不足または失敗を正常完了と扱わず、Implementation TaskをDONEにしない。再計画の有無と次状態を記録する | AC-02、AC-16 |
| Scope再承認 | 承認済みScopeを越える変更は停止し、Requesterの新Contract Version再承認なしに旧Executionを続けない。承認後はVersion／Map／Conflict／Reservationを再確認 | AC-02、AC-03 |
| Blocker | 条件未解決中はWAITING／Human Gateに留まり、Runner枠を解放し、勝手にDONEまたは別Runnerへ移さない。解消後は条件を再確認して新Executionにする | AC-02、AC-03、AC-08 |
| Timeout／切断 | 期限・Lease喪失時に旧ExecutionのResultを拒否し、TaskをWAITING、Process groupを停止。復帰時はCheckpoint／Worktreeを照合し、新Executionで再実行 | AC-08 |
| Retry | Retry上限内のretryable failureだけ新Executionを一度作る。上限到達／非retryable failureでは追加Executionなし、DONEなし | AC-02、AC-08 |

これらはAcceptance Case案であり、既存Policy／Contractを超える新しい仕様を追加しない。Scope再承認、Blocker、Timeout／RetryのProduction DB効果をTestで実行する際は、それぞれの現行workflow entrypointが実装・wired済みであることを先に確認し、純粋Policy TestをEnd-to-Endとして扱わない。

## Local E2Eと実受入の線引き

提案するLocal E2Eは専用DB、local bare remote、temporary Task Worktree、synthetic provider、実process境界を使い、Production Control Plane Compositionとpublic Routeを通る自動回帰確認である。AWS／GitHub／Codex／Claudeの実アカウント、リモートGitHub、実Web画面は使わない。したがって実サービス認証・Codex／Claudeの実CLI接続・Browser UI操作の受入証明にはならない。

実Codex／Claude接続、画面を使ったRequester／Assignee操作、GitHubのRemote／PR連携、Demoの連続3回成功は未実施受入として分け、AC-02の`TC-12-01-AC-02-01`手順と承認済み環境で確認する。現在のTest RegistryでもこのCaseは`MANUAL`／`NOT_RUN`である。

## 今回の検証記録

- Control Plane／Runnerの`AGENTS.md`、package scripts、Test TypeScript config、対象Test／Fixtureを読み取り確認した。
- Runtime repositoryは今回のRead-only境界外であり、Test Compile／実行はしていない。これらのCommandは`dist`／`.test-dist`生成物を各Runtime repositoryへ書くため、spec-only Write Scopeの下では安全に起動できない。したがってTest結果は未実行。
- 文書差分についてはMarkdown参照、AC、既存Path、DBプロファイルの整合を手作業で確認し、repositoryの`git diff --check`で空白エラーがないことを確認する。
