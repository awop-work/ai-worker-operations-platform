# AWOP-09-22-C1: Control PlaneでCLIからのTask受領を認可する

- 状態：DONE
- 優先度：P0
- 見積もり：5人日
- 対応要件：`requirements/06-task-assignment.md`、`09-interface-and-artifacts.md`
- 対応AC：AC-03、AWOP-09-22の該当受け入れ条件
- 親：AWOP-09-22
- 依存：AWOP-09-22-C0、AWOP-09-21-C1
- 所有Repository：`awop-control-plane`

## 目的

CLIからの明示的なTask受領・再開を、Webと同じControl PlaneのClaim判定と正式状態へ接続する。

## Write Scope

- `src/control-server/task-assignment/`
- `src/control-server/workflow/finalizer/remote-cancel-production-composition.ts`（CLI Claimの本番Composition接続）
- `src/control-server/runner-transport/runner-authentication.ts`
- `src/control-server/runner-transport/task-transport.ts`
- `src/auth/server-production-runtime.ts`
- `src/auth/server-runtime-owner.ts`（CLI Claimのプロセス所有Runtime配線）
- `src/instrumentation.ts`
- `src/app/api/runner/`
- `tests/`
- `tsconfig.control-plane-tests.json`（C1専用Testの型検査対象登録）

## 対象

- [x] CLI利用者の本人性と明示操作をRunner経由で検証し、Web受領と同じTask受領・再開処理へ接続する
- [x] Assignee、Project権限、依存、競合、Queue、Binding、Runner枠を再確認し、結果と正式状態を永続化する
- [x] Workerの通知と追加判断待ちをTask／Executionと照合し、Web Read Modelへ安全な状態だけを返す

## 対象外

- Device Credentialだけによる利用者受領、別のClaim規則、会話全文の保存

## 受け入れ条件

- [x] WebとCLIの同時受領でClaim・Lease・Change Reservationは一組だけ成立する
- [x] 未割当、他人のTask、権限喪失、重複・古い操作、切断済みSessionを拒否し、部分状態を残さない
- [x] CLI受領・待機・再開・結果の正式状態をWebへ反映する

## 検証

- [x] 専用DBで受領競争、認可、重複・再送、Rollback、再開を検証する
- [x] Typecheck、Lint、対象Build

## Coordinator Review（attempt 1）

partial Reportを回収した。CLI Claimの認証後ゲート、C0契約に沿うResult整形、受領／再開Mutation Port、Runner API route、Unit Testは追加された。一方、DB backedの認可済みEligibility・Session／restore Generation確認・Replay判定とTransaction内のTask／Lease／Change Reservation保存、本番CompositionへのMutation Port配線は未実装で、必須ACと専用DB Gateを満たさない。Worker Reportが求めたRunner Transport Production Compositionは元のWrite Scopeに含まれていなかったため、`runner-authentication.ts`、`task-transport.ts`、`server-production-runtime.ts`、`instrumentation.ts`を正式Scopeへ追加した。

`npm run typecheck:web:run`は導入済み`@awop/protocol` distにC0 CLI exportがないため失敗した。C0契約のSourceを参照した型検査は成功している。通常のBuild／Typecheckが同じC0契約を解決するよう、ローカルのProtocol成果と依存解決を確認し、契約を別定義したり、今回の作業で未承認の外部Pushを行わない。Workerの実行Profileは`none`とし、専用DB GateはCoordinatorが受入前に実施する。Ticketは`IN_PROGRESS`を維持して継続する。

## Coordinator Review（attempt 2–3）

attempt 2では実装とfocused Testが進んだが、本番CompositionとCoordinator所有の専用`awop_test` DB Gateが未確認のため受入を保留した。attempt 3は`local-test-db`のWorker Host接続元がCodex起動前に利用不可となり、実行・差分のない環境失敗だった。業務Blockerにはせず、Ticketを`IN_PROGRESS`で維持した。

## Coordinator Review（attempt 4）

Commit `a24f07c`の8ファイルを回収した。Test型検査、Web実行型検査、Schema検証、Lint、Test compile、Architecture／no-classes check、Commit差分checkは成功。C1 test runは5件成功したが、専用`awop_test`なしで5件がskipされた。Test用設定`tsconfig.control-plane-tests.json`を正式Write Scopeへ追加して回収した。CoordinatorがNode 24と専用`awop_test`でDB Gateを実行したところ、5ケースすべてが`runners.runner_id`の一意制約違反（23505）によりFixture作成時点で失敗し、Assertionへ到達しなかった。実diffのProduction Composition wiring確認も未完了。fixture IDを繰り返し実行・並行実行で衝突しない形へ修正し、専用DB Gateを再実行する。C1は`IN_PROGRESS`を維持する。

同じScopeの修正をWorker 1へattempt 5として`none` ProfileでDispatchした。Protocol公開・依存pin更新は親AWOP-09-21完了後へ留保する。

## Coordinator Review（attempt 5）

FixtureのRunner ID／数値IDを一意化するTest差分を回収した。型検査、Test build、Unit 5/5、Lint、差分Checkは通過したが、専用`awop_test` Integration 5件は未実行。実Production Compositionを確認すると、`remote-cancel-production-composition.ts`がCLI Task Claim Portと測定済みQueue Admission Policyを組み立てず、APIがfail-closedのままとなる。呼出し元をTicket Write Scopeへ追加し、本番Compositionから既存の認可・Admission判断へ接続する。C1を`IN_PROGRESS`で維持する。

## Coordinator Review（attempt 6）

CLI Claim Compositionから明示されたAdmission Policyを渡す変更と、一意Fixture修正を回収した。型検査、Test build、Unit 5/5、Lint、DB schema／client生成、差分Checkは成功したが、専用`awop_test` Integration 5件は未実施。実際のProcess Owner `server-runtime-owner.ts`が値を供給しないため、Production Claimはまだfail-closed。容量値を推測で固定せず、既存Runtime設定から明示注入する配線と、未設定時のfail-closedを含むComposition Testを追加するため同PathをScopeへ加え、C1を`IN_PROGRESS`で継続する。

## Coordinator Review（attempt 7）

Production Runtime → Process Owner → Remote Cancel／Task Transport経由で、明示されたAdmission PolicyをCLI Claimへ渡す配線とProcess Owner Composition regressionを回収した。型検査・Test Build、Unit 5/5、Process Owner Test 9/9、Schema／Client生成、差分Checkは通過したが、専用`awop_test`のDB Integration 5件は未実施。Group Branch Headにattempt 7差分を確認できるCommitもまだないため、C1 Scopeのみを局所Commitさせ、Coordinatorが同SHAの5 DBケースを実行する。Ticketは`IN_PROGRESS`を維持する。

## Coordinator Review（attempt 8）

Fixture一意化Commit `fe83ee8`をGroup Branchで確認した。Commit差分はIntegration Fixture Testだけで、attempt 7が報告した`server-production-runtime.ts`／`server-runtime-owner.ts`／Production CompositionのPolicy接続はBranch上に存在しない。Canonical Group Branchを検索し、`cli-task-receipt-production.ts`のoptional adapter引数以外にPolicy受渡しCall Siteがないことを確認した。ReportとCommitの差があるためDB Gateはまだ実行せず、Production Runtimeから明示Policyを受け渡す実装と未設定fail-closed TestをBranch上で追加・Commitする。同Ticketを`IN_PROGRESS`で維持する。

## Coordinator Review（attempt 9）

Unit 5/5、Process Owner 9/9、Production Composition regression 1/1、型検査・Test build・Lintは成功したが、専用`awop_test` Integration 5件はすべてskipされた。最新の受入可能Commitとして確認できる`fe83ee8`の差分はFixture Testだけで、attempt 7が報告したProduction Policy配線を含まない。Attempt 9も同一fixture Pathのみを変更しており、Policy配線の受入Commit SHAを提示していない。C1 ScopeのProduction Runtime→Process Owner→Composition→Task Transport配線と未設定fail-closed Testを同じGroup BranchへCommitし、実SHAを報告するよう継続する。専用DB Gate 5件はCoordinatorがそのCommitに対して実施する。Ticketは`IN_PROGRESS`を維持する。

## Coordinator Review（attempt 10）

attempt 10 ReportはProduction Runtime → Process Owner → Composition → Task Transportの配線とfail-closed Testを確認したと報告したが、`changed_paths`は空で、Canonical Control Plane Group BranchのHead `fe83ee8`もFixture Test 7行の変更だけだった。Group Branch上の`server-production-runtime.ts`、`server-runtime-owner.ts`、Remote Cancel CompositionにはCLI Claim／Admission Policyの本番接続がなく、Reportの記述と受入対象Commitが一致しないためProduction配線を受け入れない。

CoordinatorがNode 24で専用`awop_test` Gateを実行したところ、5ケースすべてがFixture作成時の`runner_sessions.runner_id`一意制約違反（23505）で失敗し、Assertionへ到達しなかった。Fixtureは同一Runnerに`CONNECTED`と`OFFLINE`のSessionを同時作成している。Session再開を同一Sessionの状態遷移で表現するなどSchemaに沿ってFixtureを修正し、Production Runtime → Process Owner → CLI Claim Compositionの実配線と未設定fail-closed TestをGroup BranchへCommitする。C1を`READY`へ戻し、worker-1へattempt 11を`none` ProfileでDispatchする。受入前に同じCommitの専用DB Gate 5件を再実行する。

## Coordinator Review（attempt 11）

partial Reportを回収した。差分にはProduction Runtime／Process OwnerからTask TransportへCLI Claim bridgeを公開する変更、専用DB FixtureでRunner Session再開を同じSession行の状態遷移として扱う修正、Composition Testが含まれる。型検査、Test compile、対象Lint、15 Unit Test、Production Composition Test、Schema検証、`typecheck:web:run`、`git diff --check`は成功。専用DB GateはWorker環境でOpt-inできず5件skipと報告された。

CoordinatorがNode 24で専用`awop_test` Gateを再実行した。sandbox内ではloopback接続が拒否されたため承認済みのローカルDB実行で再試行し、5ケースすべてがFixture cleanup中に失敗した。Project削除時にC10の`project_automation_settings_project_id_fkey`（23503）が残り、Assertion結果を成功として受け入れられない。Fixture cleanupへ該当行をProjectより先に削除する処理を加え、専用DB Gate 5件を再実行する。失敗したcleanup Transactionはrollbackされ、当該attemptの一時Fixtureが専用DBに残っているため、次回実行で影響しないことも確認・対処する。

Production wiringは実差分上で確認したが、`cliTaskClaimAdmissionPolicy`はoptionalで未指定時fail-closedとなる。実際のProduction起動経路から測定済みPolicyが渡るかを確認し、値を推測・固定せずC1のCLI Claimが運用構成で有効になる経路と未設定時のfail-closedを示す。DB cleanupとPolicy構成の確認が未完了のためTicketは`IN_PROGRESS`を維持する。

## 利用者確認（2026-09-29）

CLIへ渡すTask数はRunner上のWorker枠が上限であり、同時に受領・実行できるTaskは空いているWorker枠数を超えない。Worker枠を超える独立したQueue容量値やProject Admin向け設定を追加しない。C1ではClaim／Lease／ReservationのAdmission上限がこのWorker枠と整合することを確認し、Worker枠が埋まっている間は新たなTaskを受領させない。

## Coordinator Review（attempt 12）

attempt 12のSummaryが既に生成されAttempt phaseが`REVIEW`だったため、再度の`_collect`はToolingに拒否された。Reportと差分を確認した。Fixture cleanupでProjectより先に`project_automation_settings`を削除する修正は入り、Typecheck、Test Build、Lint、Schema検証、Unit 5/5、Process Owner 9/9、Composition 1/1はWorker報告上成功した。

CoordinatorがNode 24・専用`awop_test`で5ケースを実行した結果、cleanup外部キー失敗は解消したが、5件中3件成功・2件失敗した。Queue version conflictのTestは期待したVersion ConflictでなくEligibility rejectionとなり、WAITING Execution再開Testは`ACCEPTED`でなく`REJECTED`を返した。C1の専用DB Gateは未通過のため、状態遷移・否定系を修正して5ケースすべてを再実行する。

また、attempt 12の差分は`cliTaskClaimAdmissionPolicy?: unknown`をProduction RuntimeからTask Claimへ転送するが、値の既定設定もRunner Worker枠から導く実装もない。利用者確認に従い、独立した数値Policyを追加せず、空きWorker枠数を超えて同時Claimしない既存の信頼できるCapacity情報と処理経路を調べる。値をCLI側から無検証で受け取らず、Worker枠が満杯なら受領を拒否／待機させる。過去のcleanup失敗で専用DBに残った可能性のあるFixtureも、今回のテスト用IDだけに限定して確認する。未解決ACとGateが残るためTicketは`IN_PROGRESS`を維持する。

## Coordinator Review（attempt 13）

Reportは既に回収可能なattemptとして届き、`_collect`で`REVIEW`へ移行した。attempt 13ではFixture IDを各IDごとのUUIDにしたTest差分を確認した。型検査、Test Build、Lint、Schema検証、Unit 5/5、Process Owner 9/9、Composition 1/1はWorker報告上成功したが、専用DB Gateは5件skip。

CoordinatorがNode 24・専用`awop_test`で再実行し、5件中3件成功・2件失敗を再現した。Queue version conflict TestはEligibility rejectionとなり、WAITING Executionの再開Testは`REJECTED`となる。専用DB Gateが未通過なので受入しない。

利用者確認はWorker枠数が同時Task受領の上限という方針であり、別の固定／Project Admin設定値を要求しない。現行差分のCLI Claim admission policyはProduction Runtimeからoptionalな`unknown`値を受け、未設定時はfail-closedとなる。またRunner容量判定には`maxConcurrentExecutions: 1`があり、現在の一Workerだけを上限にしている。空きWorker枠の権威ある数を確認し、その数を超えないClaim・Lease・Reservationに揃える。別Policy未設定だけで利用不能にならないよう既存Queue gateとの関係を整理し、クライアント申告値や推測の容量値は使わない。前回失敗で残存した可能性のあるテストFixtureも専用DBで特定IDに限定して確認する。C1を`IN_PROGRESS`で維持する。

## Coordinator Review（attempt 14）

`_collect`でpartial Reportを回収した。差分PathにはProduction Runtime、Process Owner、Runner Task Transport、Claim Reservation／Queue／Task Group処理とC1 Integration Testが含まれる。ReportではQueue Version Conflict、WAITING再開、RunnerのWorker枠に基づくAdmission修正を報告し、型検査、Test compile、Unit 30件、Lint、Schema、Architecture、no-classes、差分Checkが成功している。C1専用`awop_test`の5ケースはReport時点で未実行、Read-only Fixture確認もDB未接続のため未実施だった。

Coordinatorは専用DB `awop_test`でC1接頭辞に一致する残存fixture 5組を確認し、そのfixture行だけをcleanupした。Node 24でC1 Integration 5ケースを実行し、4件成功・1件失敗した。Queue Version Conflictケースは期待したVersion Conflictではなく`Task receipt eligibility was rejected`で失敗している。FixtureがDBのQueue Versionを先に更新する一方、`readEligibility`へ古いQueue snapshotを返しているためCAS前にEligibility拒否される可能性がある。実際の順序を確認し、競合を正しく再現してRollbackを検証できるFixtureまたはTransaction経路へ修正する。DB Gate未通過のためC1は`IN_PROGRESS`を維持し、同Ticketで継続する。

失敗ケースの条件を修正し、C1専用DB Gate 5ケースを通すようWorker-1へattempt 15をDispatchした。

## Coordinator Review（attempt 15）

partial Reportを回収し、実差分と対象Testを確認した。最新のConflict Decisionを使うQueue Version Conflict fixture、再接続Sessionを使うWAITING再開fixture、RunnerのExecution／Leaseから求めるWorker枠使用数、CLI Claimの本番Composition接続が差分にある。Worker報告では対象Typecheck、Test build、Unit 34件と関連Unit 21件、Schema検証、差分Checkが成功。全体`npm run check`にはC10のMigration Index Test失敗が1件あるため、C1固有の受入結果とは分けて最終統合時に確認する。

CoordinatorがNode 24と専用`awop_test`でC1の実DB Integrationを再実行し、受領競争、認可／切断、重複／再送、Queue Version ConflictのRollback、WAITING再開の5件すべてが成功した。現在のControl Plane Group BranchにはC1の11 Pathと他Ticketの未コミット差分が混在している。C1差分だけを局所CommitしてSHAを示し、他Ticketの変更を含めないことを確認してから受け入れる。Ticketは`IN_PROGRESS`を維持する。

## Coordinator Review（attempt 16）

Reportはpartialで、Worker SandboxがGroup BranchのGit Indexへの書込みを拒否したためCommit未作成だった。`_collect`後にCoordinatorが11 PathのC1差分だけを選択的にStageし、共有ファイル`server-production-runtime.ts`と`task-transport.ts`ではC2／C8／C10の未コミットHunkを除外した。Stage差分と`git diff --cached --check`を確認し、Control Plane Group BranchへCommit `da72931`を作成した。Commitは11ファイル・229行追加／53行削除で、他Ticketの差分は作業ツリーに残している。attempt 15と同じ実装Snapshotで専用DB Gate 5/5が成功しており、追加のDB実行は不要。子Ticket単位のPRは作らず、親Ticketの成果とともにPRへ出す。

## Coordinator Review（attempt 17）

Workerのcompleted Reportを回収した。CoordinatorもGroup Branch Head `da72931e2adca8960051ebfd74b7b6629a30994b`、Commit対象11 Path、Commit差分Checkを再確認した。C1差分と専用DB Gate 5/5の受入証拠は揃い、他Ticketの作業ツリー差分は保持されている。C1を受け入れる。
