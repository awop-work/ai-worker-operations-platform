# AWOP-04-13-C2: Scope再承認・Blocker復旧・Timeout／Retryの通常Controller接続

- 状態：DONE
- 優先度：P0
- 見積もり：5人日
- 対応要件：`requirements/04-workflow.md` 7.2、7.8、`requirements/07-conflict-and-gates.md` 11〜12、`requirements/05-local-runner.md` 8.4、8.6〜8.7
- 対応AC：AC-02、AC-03、AC-08、AC-19
- 親チケット：AWOP-04-13
- 依存：AWOP-04-13-C0
- 所有Repository：`awop-control-plane`

## 第1フェーズの終了と引き継ぎ（2026-12-14）

新契約での再開は[AWOP-17-11-C4](../../17-phase-2/tickets/AWOP-17-11-C4.md)、停止・再接続・再試行の結合確認は[AWOP-17-23-C1](../../17-phase-2/tickets/AWOP-17-23-C1.md)へ引き継ぎ、第1フェーズの作業を終了した。

旧版で確認した範囲拡張後の通常pollに加え、現行Control Plane `3383236` の `main.rs` には保存済み結果の復旧とLease失効処理の起動がある。`runner_task_resume.rs` とWorkflow `09de478` の `src/resume_persistence.rs` は、旧Leaseの解放、最新Execution、未解決の依存・Blockerを確認する。既存の再開処理は停止前のExecutionの契約と承認済み計画の契約が一致することを求める。

- [C5](./AWOP-04-13-C5-reapproved-task-plan-handoff.md)の新契約に切り替わる場合は、再開条件と再接続の試験で、最新の承認対象・予約の再検査と一度だけの再開を確認する。旧結果の拒否、競合時のロールバックを含める。
- 通常起動からのタイムアウト判定、停止確認、再試行上限、並行処理・再起動時の重複防止を第2フェーズで確認する。[実行失敗の再試行上限](../../../requirements/04-workflow.md)と、評価で差し戻されたときの修正回数は別に検証する。旧版のTypeScriptのパスは現行版の変更先に使わない。

## 目的

### attempt-11のCoordinator実DB検証

attempt-12はSource変更なしで、正規Command validatorのScopeソートとDB順序の差を正しく比較するFixtureへ修正した。固定dist/recovery-attempt12の残る通常poll一件は1 pass／0 fail／0 skip。拡張済みTask／TaskRepository／Reservation／START task.scope・executionScopeと最新Executionが一致した。前回成功したScope3件と既存否定ケースは保持する。Requester再承認・正式Plan対応・最新承認target更新の未達は別の接続課題としてIN_PROGRESSを保持する。

固定Snapshot dist/recovery-attempt11で未達Scope4ケースを実行し3 pass／1 fail／0 skip。並行復帰／restartのSTART一回、追加Reservation後rollback、競合Reservation／旧Conflict拒否は成功。Migration／専用schema cleanup成功。残る通常pollはIN_PROGRESS、新Execution／同Session、Reservation2件、STARTに最新Executionまで通過し、compiled Integration675行 workflow.input.task.scopeとDB Task.scopeのdeepEqualで失敗した。

両方のScope DTOが同じ形状であるかを正規Implementation／Explore Command Contractから確認する。形状が異なる場合はContractに従った投影と拡張済み全Scopeの同一性を検証し、古いScopeがSTARTへ残るSource不整合なら修正する。単に期待値を実装に合わせず、承認済み範囲・Contract・追加Reservationと整合させる。失敗一件と影響する境界だけを検証する。

Contract外ScopeのRequester再承認・正式Plan更新後の承認対象更新／再提出は引き続き未達。同じRequest／Contract Root、受理済み新Contract、現在Map／Conflict／Task／Execution／本人に結び、旧承認targetから復帰しない既存producerへ接続する。追加Scopeが必要なら最小Pathを報告する。通常Factory／TransportはC1、初期Plan producerはC4が所有する。

### attempt-10のScope実DB結果

最初のdist/recovery-checkには一意remote修正前の共有Fixtureが残っていたため、最新共有Fixtureを使ってCoordinatorが独立dist/recovery-acceptance-attempt10へ対象compile／alias変換した。その固定Snapshotで追加Scope5ケースは1 pass／4 fail／0 skip、所有schema cleanup成功。未承認／別本人／stale／権限撤回／Checkpoint不足の拒否は成功。通常pollはTaskがWAITINGのまま、並行復帰はRESUMED 1件期待に対して0件、rollbackはClaim reservation persistence failedで未達、競合FixtureはWAITING TaskへwaitingInfoなしで作成しtasks_waiting_info_state_consistency_check（23514）に違反した。

既存ガードを保ち、最後の競合Fixtureを正規WAITING入力へ修正する。Controller pollが内部例外を吸収しているので、専用Testでrecoverの固定境界／既知コードを捕捉し、必要ならPrismaのmodel.operationと既知SQLSTATE／制約名だけを診断する。Raw Error、SQL、失敗Row、入力値を表示しない。根本修正後は影響する未達4ケースだけを独立compiled Snapshotで返す。正常Task／Scope／Queue／追加Reservationと新Executionを原子的に成立させ、Fixtureで直接RESUMEDや新Executionを作らない。

既存のScope Expansion、Blocker Recovery、Timeout／Retry判断を通常Control Planeの現在状態読込、承認後再開、Queue／Lease／Reservation／Execution更新へ接続する。

## Write Scope

- `src/control-server/workflow/task-workflow-recovery.ts`
- `src/control-server/task-assignment/task-state-transition.ts`（実行前WAITINGからの検証済みQueue復帰専用遷移だけ）
- `src/control-server/task-assignment/task-state-repository.ts`（同遷移のtransaction・現在状態再照合だけ）
- `src/control-server/workflow/task-workflow-recovery-input.ts`
- `src/control-server/workflow/task-workflow-recovery-persistence.ts`
- `src/control-server/workflow/task-workflow-recovery-process.ts`
- `src/control-server/persistence/human-gate-decision-repository.ts`
- `src/control-server/persistence/human-gate-resubmission-repository.ts`
- `src/control-server/task-assignment/claim-reservation/claim-reservation-waiting-resume.ts`
- `src/control-server/task-assignment/claim-reservation/claim-reservation-contract-fence.ts`
- `src/control-server/task-assignment/claim-reservation/claim-reservation-transaction-contract.ts`
- `src/control-server/task-assignment/claim-reservation/claim-reservation-transaction-input.ts`
- `src/control-server/task-assignment/queue/waiting-resume.ts`
- `src/control-server/workflow/execution-management-contract.ts`
- `src/control-server/workflow/execution-management-read.ts`
- `src/control-server/workflow/execution-validity.ts`（停止証拠と最新権限を確認した同一Session復帰だけ）
- `tests/unit/awop-04-13-recovery-controller.test.ts`
- `tests/integration/awop-04-13-recovery-controller.test.ts`

## 対象

- [ ] C0の未接続判定を既存pure policyとTask／Execution／HumanGate／Blocker／Queueの現Schemaへ結び付ける
- [ ] 適切な本人のScope承認／Requester Contract再承認後だけ、最新Contract／Map／Conflict／Runner／Reservationを検査して停止部分を新Executionで再開する
- [ ] 機械的に解決されたRunner再接続・依存完了・承認反映だけを最新状態で再検査し、既存FIFO規則とClaim／Lease／Reservation更新を原子的に適用する
- [ ] 実行期限／Failure分類にtimeout-retry-policyを適用し、実停止／Lease解放の確認後だけ上限内のretryable failureを新Executionとして開始可能にする。再計画必要／安全停止／旧結果を単純retryしない
- [ ] 起動／停止をAuth runtime ownerへ接続し、単にexportや注入可能serviceを追加して終わらず通常のイベントまたは既存のprocess-owned周期から到達させる。再起動・並行pollで二重Executionを作らない

## 対象外

- C1のtask-transport.ts／server-bootstrap.ts／Result続行Module、C1／V1の専用TestとFixture、Protocol／Runner、Schema／Migration、Backup／UI、外部操作、Commit／Push
- Human Gateの自動承認／解除、Goal／AC／許可範囲の変更、別Assignee／別Runnerへの移行、Taskの7表示状態や既存DONEガードの変更
- 停止確認前や古いSession／Version／未解決競合から新Executionを発行すること

## 受け入れ条件

- [ ] 通常起動から機械復旧とTimeout判定が到達でき、承認・再接続・依存条件が揃ったTaskにだけ既存Queue／再開規則を適用する
- [ ] Scope変更は正しい承認者／最新Contractを検査し、Reservation競合・旧Map／Conflict・別Runnerでは停止を維持する
- [ ] Retry上限・非retryable・REPLAN_REQUIRED・SAFE_STOPでは新Executionが生成されず、Timeout時は旧Execution結果を後続へ適用しない
- [ ] 同時復旧・同じGate判断・process再起動・同じFailure再処理でQueue／Executionを二重生成しない
- [ ] 部分更新のrollback、別本人／Project／旧Version／未承認／停止未確認の拒否が実DBで検証できる

## 検証

- [ ] 対象Unit、通常runtime owner起動接続、専用awop_testで正常／重複競合／rollback／拒否Integration、型検査／対象Lint／差分チェック

## 実行Context

AWOP-04-13のcontrol-plane共有Worktree。C1のSourceとV1のTest Scopeへ入らない。既存dirty runtime-owner差分を保護する。停止・Queueの既存Production処理を再利用し、4つ以内の新規Moduleに収める。Shared factoryが必要ならSourceを勝手に増やさず具体的な関数・理由をReportする。

Hostプロファイルはnoneを使う。通常Control Planeの既存.env／.env.localのTEST_DATABASE_URLはCoordinatorがloopback・awop_test、開発awop_devと分離済みと確認した。実DBTestはこの値だけを子Testへ渡して同じGuardを通し、秘密値・URLを表示せず、DB全体Resetを行わない。MockだけでDB ACを完了にしない。

## Coordinator-local DB validation context

既存.envのTEST_DATABASE_URLは安全Guardを通るが古い認証設定だった。Coordinatorは稼働中の既存awop-local-postgresの現在設定を値を表示せず使い、loopbackのawop_testへSELECT 1が成功することを確認した。認証情報・Role・DB・開発設定は変更していない。専用一時環境は `/private/tmp/awop-04-13-test-db.env`（0600）にある。実DBTestの子processだけでこの環境を読む場合もloopback・awop_test Guardを適用し、値・接続URL・一時PathをReportへ転載しない。全体DB resetは許可しない。本節はローカル実行ContextでありCommit／外部Evidenceへ含めず、検証終了時にCoordinatorが除去する。

## 継続attemptとC1共有境界

C1所有の `task-workflow-production-input.ts:createTaskWorkflowStartCommand` は初回と再開のSTART生成を共有するtransaction-aware factory。C2はそのexport／型をimportし、実行identityや契約を古いSTARTからコピーせず、最新状態と新Executionで構成する。C1がtask-transport.tsの期限切れHELD Leaseの認証済み停止Resultだけを受理する。C2は停止済みProof・Checkpoint・Lease解放を確認するまで新Executionを作らない。

同一Runnerの同一Sessionでの承認後／機械回復は、新しいExecution identity、停止証拠、最新本人権限、Contract／Map／Conflict／Reservationを実transactionで再検査した場合に限り既存の再開処理へ接続する。単に同一Session拒否やContract fenceを削除しない。Requestの再承認後は対象Task／TaskPlanとの正規の対応を再照合し、古いPlanの許可範囲を広げたことにしない。これに必要な上記共有再開validatorの最小変更を許可する。

既存6Unit成功は再利用する。期限切れ停止Result、Scope承認／Blocker条件解決／上限内Retry／同時・stale拒否／rollbackの残るSourceと実DBTestまで同Ticketで継続する。TimeoutでWAITINGにするだけではC2を受入しない。private test-only environmentは前節の通り接続検証済みである。

## attempt-03継続Scopeと検証分担

runtime-ownerの既存C2接続差分は保持し、このPathの編集所有権はC1へ移す。C2は以後このPathを変更せず、既存Recovery process APIを保つ。execution-validity.tsの必要最小限の同一Session復帰条件を上記Scopeへ追加した。Scope承認・最新Contract・機械復旧・FIFO・bounded Retryを継続する。WorkerのTCP EPERMはCoordinatorの実DB検証で補うためSource／Unit作業を止めない。Coordinatorの9 DBケースはpublic test schemaのrepository_assessments列不足でfixture段階に失敗した。V1の隔離schema Migration gateを使い、public DB全体をReset／変更しない。

## Coordinator実DB検証の修正事項

最新Migrationを適用した所有限定隔離schemaで9ケース実行、0 pass／9 fail／0 skip。Timeout Blocker保存のEXECUTION_CONDITIONは既存blockers_kind_checkの許可値ではなく23514で失敗した。既存Blocker contractとSchemaの正規kindへ接続し、Migration／CHECKを緩和しない。またFixture cleanupはProject自動作成のproject_automation_settingsを残しFKで失敗する。所有Projectの設定だけを正しい順でcleanupする。Migration deployと所有schema cleanup自体は成功した。

## attempt-04後のCoordinator実DB Gate

更新14件は0 pass／14 fail／0 skip、全件before hookで未到達。最新Migrationがrestore_generationsへGeneration 0をseedする一方、Test beforeが同じ0をcreateしており重複する。既存current generationを読んでFixtureへ使い、全体schema bootstrapを二重seedしない。先のEXECUTION_CONDITION CHECK違反とProject設定cleanupも未解消なので、本Ticket末尾の前回DB結果を必ず反映する。C1へCheckpointMetadataの通常保存入口の確認を依頼済みで、C2は未検証Metadataを生成しない。残る承認／Queue復帰とこれら実DB失敗を継続する。

Scope producer／承認対象SnapshotはC1の通常Implementation結果受理へ接続を依頼済み。C2は既存scope-expansion-proposalのtyped contractに沿ったTask／Execution／Contract／Map／Conflict snapshotを再照合し、reasonだけのGateや汎用proposalを承認根拠にしない。共有payload不足は具体的な型／fieldを早く返し、残るQueue復旧は先に進める。

## Coordinator実DB17ケース（attempt-05 Snapshot）

8 pass／9 fail／0 skip。最新schema準備とcleanupは成功。現在認可・古いExecution拒否・期限境界・並行Timeout／restart冪等・rollback・他Project拒否・retry上限の8件は実DBで成功。通常Timeoutケースに0≠1のAudit等の件数不一致が1件。残る8件はstoppedFixtureのstop={outcome:SAFE_STOP,processGroupStopped:true}が完全な停止ACK契約を満たさずWAITING_LEASE_RELEASE_STOP_ACK_REQUIREDで未到達。既存Runnerが発行する正規の完全ACK形状／CommandとResultのdigest対応を使うFixtureに修正し、停止ガードを緩和しない。成功済み8件は同Snapshotで反復せず、変更で影響する境界と未達9件を検証する。

停止ACK再parseの具体的な指摘: parseWaitingSafeStopAcknowledgementの入力は閉じた{status:SAFE_STOP,signal,reason}で、戻り値{outcome:SAFE_STOP,processGroupStopped:true}は同parserの入力形状ではない。stoppedFixtureだけでなくconfirmWaitingRecoveryStopInTransactionもtryParseSafeStopの戻り値をstopへ渡しており、完全ACKを再parseする経路で拒否される。保存された正規の生stop candidateを検証したうえで既存identity-bearing proofへ渡し、抽象正規化値をwire proofとして再利用しない。castやガード緩和で解消しない。

## REQ-07-12.3に基づく追加Scope

実行可能になる前のBLOCKED Taskは解除後に新投入日時で末尾へ入る。既存7表示状態を増やさず、Execution／Claim未作成・最新本人／権限・承認済みContract／Plan・機械解除条件・Map／Conflict／Reservationを再照合した専用経路に限り上記2Pathを追加する。無条件WAITING→READYや実行中WAITINGの単純再queueを許可しない。手動保留解除は権限を持つ本人の永続化された意思が必要。現在のproducerがなければAPIの最小Path／入力／既存認可Operationを具体化し、reasonやBlocker解決だけで本人解除を推測しない。まず停止ACK／Audit修正後の未達DB caseを完成させ、その上で残る復帰を接続する。

## 停止ACK修正後のCoordinator DB選択実行

### attempt-09後のDB結果と継続Scope

Coordinatorが修正境界5ケースを実DBで実行し、5 pass／0 fail／0 skip。期限到達と正確な期限境界、同一Contract承認反映、新Contract Requester再承認、pre-Queue通常pollが成功した。Audit削除を行わず各Testの隔離と所有schema cleanupも成功。成功済み境界は再実行せず残るScope復帰へ進む。

C1はreason.currentApproverIdとWAITING遷移後のTask／Execution／Queue Versionを保存する。これを正規HumanGateDecisionRepositoryの永続Decisionと照合して、最新Contract／Map／Conflict、本人権限、停止CheckpointとLease解放を再確認する。追加ScopeのReservationは新Execution発行と同じtransactionで取得し、旧Conflict Decisionを範囲変更へ流用しない。承認対象がstale、別本人、競合、並行復帰、transaction失敗の場合はWAITINGと元の範囲を保つ。必要な既存Reservation helperの最小追加Pathがあれば具体的に返す。手動保留producerの追加はまだScopeに含めず、その別課題だけを理由にScope復帰実装を停止しない。

未達とAudit変更境界・追加Queueの19件を選択し、15 pass／4 fail／0 skip。safe-stop後同一Sessionの新Execution、並行復帰一回、rollback、Checkpoint不足／権限撤回／stale／retry上限、別Request承認拒否、pre-Queue poll／末尾投入／原子性／認可／Gate／依存・Conflict拒否が成功。2件はTest cleanupがappend-only audit_eventsへdeleteManyを呼び55000で失敗した。Audit triggerを無効化せず、Suite所有schemaの最後のdropで後片付けし、他Testへのpoll干渉を避ける。残る2件は承認復帰FixtureのBlocker contract入力がINVALID_INPUTで未到達。正規Blocker DTOへ整合し、入力ガードは弱めない。成功ケースは変更境界以外再利用する。
