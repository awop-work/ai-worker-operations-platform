# AWOP-07-12-R1: Cancel Review Remote操作のdurable handoff

- 状態：DONE
- 優先度：P1
- 見積もり：4人日
- 種別：親追補子Ticket（PR #56レビューP1）
- 対応要件：[07 競合、範囲変更、Human Gate](../../../requirements/07-conflict-and-gates.md) 節12.5、[09 内部APIと外部連携](../../../requirements/09-interface-and-artifacts.md) 節15.1
- 対応AC：AC-18、AC-13、20.1共通安全確認
- 親チケット：[AWOP-07-12](./AWOP-07-12.md)
- 対象PR：[awop-control-plane#56](https://github.com/awop-work/awop-control-plane/pull/56)（受入完了までMerge保留）
- 依存：AWOP-07-12-R2、AWOP-07-11、AWOP-07-12-C0、AWOP-07-12-C1、AWOP-07-12-C2、AWOP-05-05、AWOP-05-06、AWOP-05-09、AWOP-09-02、IP-04 Finalizer／Operation Result
- 所有Repository：`awop-control-plane`

## 目的

Cancel Reviewで「キャンセルする」を選んだ事実を、server-owned Remote target bindingとTask／Snapshotへ結び付けたdurable operation journalまたはCommand Outboxとして保存し、Control ServerからLocal Runner／Finalizer／Transportへ失われないhandoffを行う。

## Write Scope

- `prisma/models/remote-cancel-handoff.prisma`（Cancel Review決定、target binding、operation、Task／Snapshot、handoff stateのdurable recordだけ）
- `prisma/migrations/00000000000039_awop_07_12_r1_remote_cancel_handoff/migration.sql`
- `src/control-server/persistence/remote-cancel-handoff-repository.ts`
- `src/control-server/task-assignment/cancel-review-remote-handoff.ts`
- `src/control-server/task-assignment/cancel-review-state-machine.ts`（CANCEL決定からdurable handoffへ接続する最小変更だけ）
- `tests/unit/awop-07-12-r1-cancel-review-durable-handoff.test.ts`
- `tests/integration/awop-07-12-r1-cancel-review-durable-handoff.test.ts`
- `implementation-tasks/summaries/tickets/07-conflict-and-gates/AWOP-07-12-R1/`（担当Workerが本Ticket用に新規作成するSummaryだけ）

R2のtarget binding、R3のClose／Delete sequencer、R4のterminal transaction、R5のRevert Evidence判定は変更しない。既存AWOP-09-02 Command Outbox、AWOP-05-06 Operation Journal、AWOP-05-05／05-09のRunner／Transport境界に必要なPayloadを接続できない場合は、未承認のWire fieldを追加せず、必要な依存Ticketを`partial` Reportで返す。

## 対象

- [ ] Cancel ReviewのCANCEL決定を、CANCELINGとChange Reservation保持を前提にdurable handoffへ変換する
- [ ] operation ID、Task／Execution、Project、Snapshot、R2 binding ID、Remote action、expected versionをserver-owned recordへ固定する
- [ ] DB commit後の通知喪失、Transport／Runner offline、process crash、再送、duplicateを同じhandoffへ収束させる
- [ ] handoffの状態とResult／Evidence受領を後続R3／R4／R5が再開できる形で保存する
- [ ] Local Runner／Finalizer／Transportへは既存のdurable outbox／operation journal経由だけで依頼し、Control ServerからGitHub／Providerへ接続しない

## 対象外

- Remote PR／Branch targetの確定と不変bindingの作成（R2）
- Close→Remote observation→Deleteの順序制御（R3）
- CANCELED／Reservation RELEASED／history・audit・dependent notificationの同一Transaction（R4）
- 統合済みRevert Requestとpost-Revert Evidenceのbinding（R5）
- Git／GitHub CLI、Provider SDK、Runner process、Transport wire／Auth／Retry仕様の新規実装、UI、親／C0〜C2のstatus変更

## 受け入れ条件

- [ ] CANCEL決定後にDBへdurable handoffがcommitされ、通知またはWorker processが失敗しても未送信Recordを失わない
- [ ] 同一operation ID／同一Task／Snapshot／bindingのretryは副作用を増やさず、異なるPayloadまたはcross-task mismatchは拒否する
- [ ] Runner／Transport offline、通知喪失、crash／restart中はCANCELINGとReservationを保持し、Remote操作の成功やCANCELEDを推測しない
- [ ] Finalizer／Transportへの依頼は既存のCommand Outbox／Operation Journal境界を通り、Control ServerがRemoteへ直接接続しない
- [ ] Task／Snapshot／target bindingのいずれかが欠落・stale・不一致ならfail-closedでhandoffを作成または再送しない
- [ ] 専用DB Integrationでcrash／retry／duplicate／Runner offlineを検証し、対象Typecheck、Lint、`db:validate`、architecture、`git diff --check`、required CI gateが成功する

## 検証

- [ ] Unit Test：CANCEL決定、operation identity、payload digest、retry／duplicate／mismatchの判定
- [ ] 専用`awop_test` DB Integration：commit後通知喪失、process restart相当、Runner／Transport offline、同一operation再送、cross-task拒否
- [ ] AWOP-09-02／AWOP-05-06の既存durable delivery boundaryを使ったResult受領前のCANCELING保持
- [ ] 対象Typecheck、Lint、architecture、`npm run db:validate`、`git diff --check`、required CI gate

## 実装メモ

Cancel Reviewの選択結果をメモリ内のFinalizer呼出しだけで完了させない。R2のbinding IDを必須にし、Remote actionは`CLOSE_PULL_REQUEST`、`DELETE_REMOTE_BRANCH`、`CREATE_REVERT_REQUEST`のいずれかとして固定する。Remote操作の順序とterminal適用はR3／R4／R5に渡し、R1ではReservationを解放しない。

## Coordinator開始ゲート（2026-09-18、R2受入後）

- R2を`DONE`として、server-owned Remote target binding、AWOP-07-11、AWOP-07-12-C0〜C2、AWOP-05-05、AWOP-05-06、AWOP-05-09、AWOP-09-02の依存と既存durable outbox／operation journal境界を再確認した。R1のWrite ScopeはR2のbinding実装、R3／R4／R5の順序・terminal・Revert実装と非重複である。
- 親AC-18のP1-1を担当するR1は、CANCEL決定からLocal Runner／Finalizer／Transportへのdurable handoffだけを所有し、Control ServerからGitHub／Providerへ直接接続しない。専用`awop_test` DBのcrash／retry／duplicate／cross-task mismatch／Runner offline、対象typecheck・lint・architecture・`db:validate`・required CI gateを受入条件として確認する。
- 以上によりR1を`READY`へ昇格する。親`AWOP-07-12`は`IN_PROGRESS`のまま保持し、R1のReport・実差分・Evidence受入後にR3／R5を開始する。

## Coordinator Dispatch（2026-09-18、attempt-01）

- R2の`DONE`、AWOP-07-11、C0〜C2、AWOP-05-05／05-06／05-09、AWOP-09-02の依存と、R1の非重複Write Scopeを再確認した。R1を`READY`から`IN_PROGRESS`へ遷移させ、`none`／`control-plane`でWorker-1へattempt-01をDispatchした。
- Report、実差分、専用`awop_test`のcrash／retry／duplicate／cross-task mismatch／Runner offline Evidence、対象Validation、required CI gateを突合するまでR1を受入せず、R3／R5／R4と親AC-18の判定を保留する。

## Coordinator Report回収（2026-09-18、attempt-01）

- Runtime Rootの`worker-host/worker-1/AWOP-07-12-R1/attempt-01/coordination-report.json`を確認し、R1 Write Scope内のdurable handoff、server-owned binding由来payload、transaction内の再読、idempotent journal、既存Command Outboxへの接続、Result／Evidence保持を回収した。`_collect AWOP-07-12-R1`の結果は`REVIEW / partial`で、Worker-1はIDLEへ戻った。
- `npm run db:validate`、Control Plane Test Typecheck、compiled Test、R1 Unit 4/4、Lint、architecture、file-size、`git diff --check`は成功した。Worker側の専用`awop_test` Integrationは未実行、`db:generate`はmanaged filesystemの既知EPERMで未完了だった。
- Coordinatorが同じSnapshotへR1 migrationを適用して専用`awop_test` Integrationを実行したところ、migration適用は成功したが、1 test中0 pass／1 failとなった。`Remote cancel handoff repository input is invalid: binding`でbinding再読込時に失敗しており、専用DB Gateは未達である。これはR1実装内の継続可能なTest失敗であり、外部Blockerとは扱わない。
- R1は`IN_PROGRESS`のまま保持し、`_accept`／`_block`は行わない。R3／R5／R4と親AC-18の判定も保留する。

## Coordinator retry Dispatch（2026-09-18、attempt-02）

- attempt-01の専用DB失敗をR1 Write Scope内の修正対象として、同じ正式Ticketを`none`／`control-plane`でWorker-1へattempt-02として再Dispatchした。既存のdurable handoff差分とR1の非重複Scopeを保持し、binding再読込、専用`awop_test` Integration、required CI gateを再確認する。
- attempt-02のReport、実差分、専用DB Evidence、required CI gateを受入するまでR1を`DONE`へ変更せず、R3／R5／R4および親PR #56をMerge保留とする。

## Coordinator Report回収（2026-09-18、attempt-02）

- Runtime Rootの`worker-host/worker-1/AWOP-07-12-R1/attempt-02/coordination-report.json`を確認し、R1 Write Scope内の7 Path、durable handoff、authoritative state check、同一TransactionのCommand Outbox接続、idempotent retry／restart、Result／Evidence mismatch拒否、Unit 4/4と局所Validationを回収した。`_collect AWOP-07-12-R1`の結果は`REVIEW / partial`で、Worker-1はIDLEへ戻った。
- Worker側の専用`awop_test` crash／retry／duplicate／offline Integrationは未実行だったため、R1は`IN_PROGRESS`を維持し、`_accept`／`_block`は行わない。Coordinatorの専用DB再確認とPR #56の変更後CIを突合するまでR3／R5／R4および親AC-18を保留する。

- Coordinatorが同じ最終Snapshotへmigration適用済みの専用`awop_test`を接続してIntegrationを再実行したところ、1 test中0 pass／1 failとなった。`remote_branch_name`の`task/<taskId>`値をbinding再読込時の汎用`safeText`が`/`を含む値として拒否し、`Remote cancel handoff repository input is invalid: binding`を送出している。DB到達性・migration・Fixture作成は成功しており、これはR1 Write Scope内の継続可能な実装不備である。

## Coordinator retry Dispatch（2026-09-18、attempt-03）

- attempt-02の専用DB失敗原因をR1 Write Scope内のbinding再読込検証へ返し、同じ正式Ticketを`none`／`control-plane`でWorker-1へattempt-03として再Dispatchした。branch値の安全な専用検証を含む修正、専用`awop_test` Integration、required CI gateを再確認する。
- attempt-03のReport、実差分、専用DB Evidence、required CI gateを受入するまでR1を`DONE`へ変更せず、R3／R5／R4および親PR #56をMerge保留とする。

## Coordinator Report再確認・再試行（2026-09-18、attempt-03／attempt-04）

- attempt-03のReportを確認し、R1 Write Scope内の7 Path、branch値の専用再読込検証、durable handoff、retry／restart／Result mismatch拒否、Unit 4/4、Typecheck、Lint、architecture、`db:validate`、`git diff --check`の成功を回収した。Worker側の専用`awop_test` Integrationは未実行だったため、`_collect AWOP-07-12-R1`の結果は`REVIEW / partial`とした。
- Coordinatorが修正後の同じ最終Snapshotへmigration適用済みの専用`awop_test`を接続して再実行したところ、migrationは追加適用なしで、1 test中0 pass／1 failとなった。`Remote cancel handoff repository input is invalid: binding`がbinding再読込で引き続き発生し、branch値修正だけでは必須DB Gateを満たさないことを確認した。DB到達性とFixture作成は成功しており、R1 Write Scope内で継続修正する実装失敗である。
- R1を`IN_PROGRESS`のまま保持し、同じ正式Ticketを`none`／`control-plane`でWorker-1のattempt-04へ再Dispatchした。次回は`bindingFromRow`の全永続フィールドとDB型／Fixture値を突合し、同じ再読込経路の専用失敗再現を含めて検証する。R1の専用DB 1/1、実差分、required CI gateを確認するまで`_accept`／`_block`は行わず、R3／R5／R4と親PR #56をMerge保留とする。

## Coordinator Report回収・専用DB再検証（2026-09-18、attempt-04）

- attempt-04のReportを確認し、attempt-03から引き継いだR1 Write Scope内の7 Path、branch値の専用再読込検証、durable handoff、retry／restart／Result mismatch拒否、Unit 4/4、Typecheck、Lint、architecture、file-size、`db:validate`、`git diff --check`の成功を回収した。Worker側の専用`awop_test` Integrationは未実行、`db:generate`は既知のmanaged filesystem EPERMだったため、`_collect AWOP-07-12-R1`の結果は`REVIEW / partial`とした。
- Coordinatorが認証済みの既存専用loopback `awop_test`へ接続し、同じ最終SnapshotのMigrationを適用（No pending migrations）したうえでR1 Integrationを実行した。1 test中0 pass／1 failで、`Remote cancel handoff repository input is invalid: binding`が`bindingFromRow`から`readBinding`へ戻る経路で再現した。DB到達性、Fixture作成、Migrationは成功しており、attempt-03／04のbranch値修正後も失敗が残るため、専用DB Gateは未達である。
- R1を`IN_PROGRESS`のまま保持し、失敗を外部BlockerやDB停止とは扱わない。`_accept`／`_block`は行わず、R1の同じWrite Scopeで`bindingFromRow`の全永続フィールドをfield-levelに特定して修正し、専用Integrationを再実行するattempt-05へ進める。R3／R5／R4、親AC-18、親PR #56のMerge判定は保留する。

## Coordinator retry Dispatch（2026-09-18、attempt-05）

- attempt-04の専用DB再現結果をR1へ返し、`local-test-db`／`control-plane`でWorker-1へattempt-05をDispatchする。binding rowの各値・DB型・Fixture値を個別に確認し、汎用エラーへ畳み込まず失敗箇所を特定するfocused replay／negative test、専用`awop_test`のcrash／retry／duplicate／Runner offline Evidence、required CI gateを再確認する。
- attempt-05のReport、R1 Write Scope内の実差分、専用DB 1/1、required CI gateが揃うまでR1を`DONE`へ変更せず、R3／R5／R4と親PR #56をMerge保留とする。

## Coordinator Report回収・再Dispatch判定（2026-09-18、attempt-05）

- attempt-05のReportを確認し、`_collect AWOP-07-12-R1`を実行した。Reportは`blocked`だが、Worker環境プロファイルが`local-test-db` sourceを利用不可またはunsafeと判定してCodex exec開始前に停止したもので、製品差分、検証、Ticket依存の失敗は発生していない。
- これはCoordinator側で既存専用`awop_test`へ認証接続でき、R1の実装失敗も専用DBで再現済みであることと矛盾しない、割当プロファイル固有の再試行条件である。R1を`IN_PROGRESS`に保持し、`_block`は行わない。attempt-05の結果だけでR1／親AC-18を完了扱いにせず、R3／R5／R4と親PR #56のMerge判定も保留する。

## Coordinator retry Dispatch（2026-09-18、attempt-06）

- `local-test-db`環境プロファイルによる事前停止を避け、同じ正式Ticketを`none`／`control-plane`でWorker-1へattempt-06として再Dispatchする。WorkerはR1 Write Scope内のfield-level binding診断と局所Validationを実行し、専用`awop_test` IntegrationはCoordinatorが同一Snapshotで実行する。
- attempt-06のReport、実差分、Coordinator専用DB 1/1、required CI gateを確認するまでR1を`DONE`へ変更しない。

## Coordinator Report回収・専用DB再検証（2026-09-18、attempt-06）

- attempt-06のReportを確認し、`bindingFromRow`の既知RepositoryErrorをfield-levelへ保持する1 Pathの修正、R2 bindingとのbranch／version／targetKind整合検証、Unit 4/4、Typecheck、Lint、architecture、file-size、`db:validate`、`git diff --check`の成功を回収した。専用`awop_test`はWorker側未実行だったため、`_collect AWOP-07-12-R1`の結果は`REVIEW / partial`とした。
- Coordinatorが同じ最終SnapshotへMigrationを適用（No pending migrations）して専用`awop_test` Integrationを実行したところ、1 test中0 pass／1 failとなった。失敗は`Remote cancel handoff repository input is invalid: remoteBranchName`としてfield-levelに具体化し、`optionalStoredBranchName`から`bindingFromRow`へ戻る経路で再現した。DB到達性、Fixture作成、Migrationは成功しており、専用DB Gateは未達である。
- R1を`IN_PROGRESS`のまま保持し、`_accept`／`_block`は行わない。同じWrite Scopeで`remoteBranchName`のR2 binding実値・安全検証・DB再読込を修正し、専用Integrationを再実行するattempt-07へ進める。R3／R5／R4、親AC-18、親PR #56のMerge判定は保留する。

## Coordinator retry Dispatch（2026-09-18、attempt-07）

- attempt-06の専用DB再現結果をR1へ返し、`none`／`control-plane`でWorker-1へattempt-07をDispatchする。`remoteBranchName`を含むR2 bindingの実DB rowを確認し、slash付きbranchの許容範囲とR2／R1の共有validator契約を整合させたうえで、専用`awop_test`のcrash／retry／duplicate／Runner offline Evidence、required CI gateを再確認する。
- attempt-07のReport、実差分、Coordinator専用DB 1/1、required CI gateが揃うまでR1を`DONE`へ変更せず、R3／R5／R4と親PR #56をMerge保留とする。

## Coordinator Report回収・専用DB再検証（2026-09-18、attempt-07）

- attempt-07のReportを確認し、R1のremote branch false positive修正、R2 binding境界を維持したUnit 6/6、関連Unit 12/12、Typecheck、compiled Test、Lint、`git diff --check`の成功を回収した。Worker側の専用DBは未実行だったため、`_collect AWOP-07-12-R1`の結果は`REVIEW / partial`とした。
- Coordinatorが同じ最終SnapshotへMigrationを適用（No pending migrations）して専用`awop_test` Integrationを実行したところ、1 test中0 pass／1 failとなった。`remoteBranchName`の入力エラーは解消したが、Repositoryの`assertRemoteCancelTargetBinding`直呼出し経路で`Remote cancel handoff state is not eligible for this operation`（state conflict）が発生した。DB到達性、Fixture作成、Migrationは成功しており、R1のdurable handoff受入Gateは未達である。
- R1を`IN_PROGRESS`のまま保持し、`_accept`／`_block`は行わない。RepositoryのDB再読込後にR2 binding validatorを呼ぶ経路と、R1で許容すべきslash付きbranchの共有契約を同じWrite Scope内で整合させ、専用Integrationを再実行するattempt-08へ進める。R3／R5／R4、親AC-18、親PR #56のMerge判定は保留する。

## Coordinator retry Dispatch（2026-09-18、attempt-08）

- attempt-07の専用DB再現結果をR1へ返し、`none`／`control-plane`でWorker-1へattempt-08をDispatchする。Repositoryの直接validator経路を含む正常系・slash付きbranch・unsafe branchのfocused replay／negative test、専用`awop_test`のcrash／retry／duplicate／Runner offline Evidence、required CI gateを再確認する。
- attempt-08のReport、実差分、Coordinator専用DB 1/1、required CI gateが揃うまでR1を`DONE`へ変更せず、R3／R5／R4と親PR #56をMerge保留とする。

## Coordinator Report回収・専用DB再検証（2026-09-18、attempt-08）

- attempt-08のReportを確認し、Repositoryのbinding再検証を共有R1 validatorへ統一した3 Pathの実差分、Unit 8/8、Typecheck、compiled Test、Lint、`git diff --check`の成功を回収した。Worker側の専用DBは未実行だったため、`_collect AWOP-07-12-R1`の結果は`REVIEW / partial`とした。
- Coordinatorが同じ最終SnapshotへMigrationを適用（No pending migrations）して専用`awop_test` Integrationを実行した。正常系のbinding再検証と初回handoffは先へ進んだが、cross-task mismatchの否定試験で、期待する`RESULT_CONFLICT`ではなく`IDENTITY_CONFLICT`が返り、1 test中0 pass／1 failとなった。cross-taskを拒否するfail-closed挙動は確認できるものの、R1の専用DB否定契約と実装のerror classificationが一致せず、必須Gateは未達である。
- R1を`IN_PROGRESS`のまま保持し、`_accept`／`_block`は行わない。同一operationへのResult入力でTask／Execution／Snapshot mismatchをResult conflictとして扱う境界と、identity conflictを使うoperation identity mismatchの境界をR1 Write Scope内で整合させ、専用Integrationを再実行するattempt-09へ進める。R3／R5／R4、親AC-18、親PR #56のMerge判定は保留する。

## Coordinator retry Dispatch（2026-09-18、attempt-09）

- attempt-08の専用DB再現結果をR1へ返し、`none`／`control-plane`でWorker-1へattempt-09をDispatchする。cross-task／cross-execution／cross-snapshot mismatch、同一Result duplicate、payload mismatch、Runner offlineのfocused replay／negative test、専用`awop_test`のcrash／retry／duplicate Evidence、required CI gateを再確認する。
- attempt-09のReport、実差分、Coordinator専用DB 1/1、required CI gateが揃うまでR1を`DONE`へ変更せず、R3／R5／R4と親PR #56をMerge保留とする。

## Coordinator Report回収・専用DB受入Evidence（2026-09-18、attempt-09）

- attempt-09のReportを確認し、同一operationのTask／Execution／Snapshot mismatchを`RESULT_CONFLICT`へ分類する2 Pathの実差分、cross-task／cross-execution／cross-snapshot否定試験、同一Result duplicate／payload mismatchの局所Validation、Typecheck、compiled Test、Lint、`git diff --check`の成功を回収した。`_collect AWOP-07-12-R1`の結果は`REVIEW / partial`で、Worker側DBは未実行だった。
- Coordinatorが同じ最終SnapshotへMigrationを適用（No pending migrations）して専用`awop_test` Integrationを実行し、crash相当の再接続、同一operation retry／duplicate、Result／Evidence受領、cross-task mismatch、Runner offline相当のreconciliation保持を含む1 test中1 pass／0 fail／0 skipを確認した。R1の専用DB Gateは通過した。
- R1の実差分7 PathをGroup BranchへCommit `9cb7994`として統合し、親PR #56の既存state machineを保持した競合解決後のHead `ef978cb`へ統合してPushした。親PR #56のrequired CI run `35315249236`は実行中であり、green確認までR1を`DONE`へ変更せず、`_accept`、R3／R5／R4、親AC-18、PR #56のMerge判定を保留する。

## Coordinator Report回収・最終受入（2026-09-18、attempt-10）

- Runtime Rootの`worker-host/worker-1/AWOP-07-12-R1/attempt-10/coordination-report.json`を確認し、既存実装の再検証で追加差分がないこと、`db:validate`、全体TypeScript、Control Plane Test Typecheck／compiled Test、Unit 8/8、対象Lint、architecture、file-size、`git diff --check`の成功を回収した。Worker側Integrationは専用DB未接続のためskipだったが、同じ最終Snapshotに対するCoordinator attempt-09専用`awop_test` 1/1 pass・0 skipのEvidenceを確認した。
- 親PR #56 Head `ef978cb`のrequired CI run `35315249236`が全Gate成功であること、親Worktreeがcleanであること、R1の7 PathがGroup Commit `9cb7994`から親へ統合済みであることを再確認した。`_collect AWOP-07-12-R1`の結果は`REVIEW / completed`、続けて`_accept AWOP-07-12-R1`を実行し、R1を`DONE`へ受入した。
- R3／R5を開始するための次ゲートを更新した。R3は依存充足により`READY`、R5はAWOP-04-11が`TODO`のため未開始、R4と親AC-18は未完了である。R1ではReservationを解放せず、親TicketとPR #56のMerge保留を維持する。
