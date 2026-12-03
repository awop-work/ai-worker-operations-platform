# AWOP-07-12-R5: Integrated CancelのRevert bindingとpost-Revert Evidence

- 状態：DONE
- 優先度：P1
- 見積もり：5人日
- 種別：親追補子Ticket（PR #56レビューP1）
- 対応要件：[07 競合、範囲変更、Human Gate](../../../requirements/07-conflict-and-gates.md) 節12.5、[04 開発Workflow](../../../requirements/04-workflow.md) 節7.8
- 対応AC：AC-18、AC-02、AC-13、AC-14、20.1共通安全確認
- 親チケット：[AWOP-07-12](./AWOP-07-12.md)
- 対象PR：[awop-control-plane#56](https://github.com/awop-work/awop-control-plane/pull/56)（受入完了までMerge保留）
- 依存：AWOP-07-12-R1、AWOP-07-12-R2、AWOP-07-12-C1、AWOP-04-08、AWOP-04-09、AWOP-04-10、AWOP-04-11、AWOP-09-02
- 所有Repository：`awop-control-plane`

## 目的

基準Branchへ統合済みのCancel対象について、source Task／Verification Snapshot／integrated Remote evidenceをdurableに関連付けたRevert RequestをFinalizer／Transportへ渡し、Revert統合後のSnapshotとIntegration Evidenceを再確認した場合だけR4のterminal applyを許可する。

## Write Scope

- `prisma/models/cancel-revert-binding.prisma`（source Task／Snapshot、Revert Request、integrated target、post-Revert Evidence identityだけ）
- `prisma/migrations/00000000000040_awop_07_12_r5_cancel_revert_binding/migration.sql`
- `src/control-server/persistence/cancel-revert-binding-repository.ts`
- `src/control-server/workflow/finalizer/cancel-revert-evidence.ts`
- `src/control-server/workflow/finalizer/revert-request-terminal.ts`（C1契約をdurable binding／post-Revert Evidenceへ接続する最小変更だけ）
- `tests/unit/awop-07-12-r5-integrated-cancel-revert-binding.test.ts`
- `tests/integration/awop-07-12-r5-integrated-cancel-revert-binding.test.ts`
- `implementation-tasks/summaries/tickets/07-conflict-and-gates/AWOP-07-12-R5/`（担当Workerが本Ticket用に新規作成するSummaryだけ）

R4のTask／Reservation terminal transaction、R1のCancel handoff、R2のtarget binding、R3のClose／Delete sequencerは変更しない。R4へ渡すのはpost-Revert条件を検証したserver-owned readiness／Evidenceだけであり、R5が単独でTaskをCANCELEDへ変更しない。

## 対象

- [ ] source Task、Project、Repository、Verification Snapshot、integrated commit／PR、Revert Requestをdurable bindingへ保存し、再起動後も同じ対象を再照合する
- [ ] Revert Requestを既存Finalizer／Transportのdurable handoffへ渡し、Control ServerまたはCallerがbase Branchへ直接Revertできないようにする
- [ ] Revert後のCommit／Remote base observation、Verification Snapshot、Integration Confirmation Evidence、done conditionsを全て一致確認する
- [ ] Evidence確認前はR4へterminal apply許可を渡さず、CANCELINGとChange Reservationを保持する
- [ ] Revert通知喪失、crash／retry、duplicate、out-of-order、cross-task mismatchをdurable bindingから再照合する

## 対象外

- 未統合PRのClose／Task専用Branch Deleteの順序（R3）
- Close／Delete／Revert確認後のTask CANCELED、Reservation RELEASED、history／audit／notification transaction（R4）
- Git／GitHub CLI、Providerの実Remote操作、直接base branch revert、Runner／Transport wire仕様の新規作成、UI、親／C0〜C2の既存契約削除

## 受け入れ条件

- [ ] Revert Requestにはsource Task、source Snapshot、Repository、base Branch、integrated commit、method、content identity、Request／operation identityがdurableにbindingされる
- [ ] callerがRevert target、base Branch、commit、method、Task／Snapshotを差し替えた場合、または別Task／ProjectのEvidenceを渡した場合は拒否する
- [ ] Direct base-branch revertを常に拒否し、Revertは既存Finalizer／Transportへのdurable Requestだけで実行する
- [ ] post-Revert Snapshot／Integration Evidenceが欠落、未検証、古い、内容不一致、base Branch／method不一致、done conditions未再確認の場合、R4のterminal applyを許可しない
- [ ] 同一Revert Requestのretry／duplicate／lost notification／crash後再開が一つのbindingへ収束し、未確認中はCANCELINGとReservationを保持する
- [ ] 専用`awop_test` DB Integrationで正常系、cross-task mismatch、Evidence欠落／不一致、direct revert拒否、crash／retry／duplicateをskipなしで検証し、対象Typecheck、Lint、architecture、`git diff --check`、required CI gateが成功する

## 検証

- [ ] Unit Test：Revert Requestのserver-owned binding、direct base revert拒否、post-Revert readiness predicate
- [ ] 専用`awop_test` DB Integration：source Task／Snapshot binding、Evidence欠落／不一致、内容照合、通知喪失、retry／duplicate、cross-task mismatch
- [ ] IP-04のnested Integration Confirmation／validated Remote Base EvidenceとR2 bindingの照合
- [ ] R4へ渡すreadinessだけでterminalを適用しないこと、対象Typecheck、Lint、architecture、`npm run db:validate`、`git diff --check`、required CI gate

## 実装メモ

統合済み変更をbase Branchへ直接書き戻す経路は作らない。IP-04の検証済みIntegration Confirmationとpost-Revert Remote evidenceをそのまま受け、Snapshot／commit content／remote content／method／base Branch／confirmedAt／done conditionsを再確認する。R5の成功はR4のatomic terminalが利用できる状態を示すだけで、単独のTask終端副作用を持たない。

## Coordinator開始ゲート（2026-09-18）

- R1、R2、C1、AWOP-04-08、AWOP-04-09、AWOP-04-10、AWOP-04-11、AWOP-09-02の依存Ticketはすべて`DONE`であり、R5のsource Task／Snapshot／Revert binding、post-Revert Evidence、durable handoffを開始できる。
- R5はR3のClose／Delete sequencerを変更せず、R4のterminal transactionへpost-Revert readinessだけを渡す。R3、R4および既存C0〜C2のWrite Scopeと重複しないことを確認した。
- Control ServerからGitHub／Providerへ直接接続せず、既存Finalizer／Local Runner／Transportのdurable handoff境界を再利用する。Direct base-branch revert、caller指定target、未確認Evidenceによるterminal applyは実装しない。
- 以上によりR5は`READY`へ昇格可能とし、同じ07-12親PRのRuntime GroupでDispatchする。Report、専用`awop_test`、required CI、Traceabilityの受入まで親AWOP-07-12とR4を`IN_PROGRESS`／Merge保留に保持する。

## Coordinator実行記録（2026-09-18）

- attempt-01は`local-test-db`プロファイルがWorker実行前に利用不可／unsafeと判定され`blocked`になった。これは製品差分やTicket依存の外部Blockerではないため、Reportを回収したが`_block`は行わず、R5を`IN_PROGRESS`に保持した。
- attempt-02はCodex execが構造化Reportを返す前に終了した`exec_error`である。Reportの変更Pathは空だが、Coordinatorは同じ07-12専用Runtime Group BranchにR5 Write Scopeの実差分が残っていることを確認した。AC・専用DB Evidence・required CIの受入は未成立である。
- attempt-02を`_collect`した後、attempt-03を`none`／`control-plane`でWorker-1へ再Dispatchした。R5は実差分とEvidenceの受入まで`IN_PROGRESS`とし、R4の開始、親AC-18、PR #56のMerge判定を保留する。

## Coordinator受入確認・再試行（2026-09-19）

- attempt-03の`partial` Reportを確認して`_collect AWOP-07-12-R5`を実行した。R5のUnit 5/5、関連C1 Unit 8/8、C1 Integration 6/6、`db:validate`、repository TypeScript、対象Lint、`git diff --check`は成功したが、専用DB IntegrationはWorker環境で未実行、全体Control Plane Typecheckは既存R3 sequencer型エラー、`db:generate`は環境EPERMのため、受入条件は未達である。
- Coordinatorが専用`awop_test`へMigration `00000000000040_awop_07_12_r5_cancel_revert_binding`を適用してIntegrationを実行した。初回はMigration未適用によるtable不存在、適用後の再実行は`postRevertEvidence.projectId`入力検証不備で1/1 failとなった。これは継続可能な実装不備であり、DB到達性の外部Blockerではない。
- R5を`IN_PROGRESS`に保持し、同じWrite Scopeで`postRevertEvidence`の全identity検証と専用DB Integration再実行を行うattempt-04へ再Dispatchする。修正とrequired CIが揃うまで、R4、親AC-18、親Ticket、PR #56は完了／Merge可能と扱わない。
- attempt-04の`partial` Reportを回収して`_collect AWOP-07-12-R5`を実行した。R5 Unit 6/6、関連C1／Remote 17/17、`db:validate`、対象Lint、architecture、`git diff --check`は成功した。CoordinatorがMigration適用済みの専用`awop_test`で再実行したIntegrationはskipなしで、`postRevertEvidence.status`の入力検証不備により1/1 failとなった。
- これは継続可能なR5実装不備であり、R5を`IN_PROGRESS`に保持する。同じWrite Scopeでpersisted Evidence wrapperのstatus解釈とpost-Revert Evidenceのserver-owned再検証を修正し、専用DB Integrationを再実行するattempt-05へ進める。修正とrequired CIが揃うまでR4、親AC-18、親Ticket、PR #56は完了／Merge可能と扱わない。
- attempt-05の`partial` Reportを回収して`_collect AWOP-07-12-R5`を実行した。CoordinatorのMigration適用済み専用`awop_test` Integrationはskipなしで、persisted wrapperの`postRevertEvidence.projectId`検証不備が残り1/1 failとなった。Workerの局所Unit 6/6、関連Unit 9/9、C1 Integration 6/6、schema／architecture／file-size／Lint／差分検査は成功したが、R5の必須DB Gateは未達である。
- R5を`IN_PROGRESS`に保持し、同じWrite Scopeでpersisted Evidenceのouter identity／safe summary形状をserver-owned bindingへ正しく投影する修正と専用DB Integration再実行をattempt-06へ進める。修正とrequired CIが揃うまでR4、親AC-18、親Ticket、PR #56は完了／Merge可能と扱わない。
- attempt-06の`partial` Reportを回収して`_collect AWOP-07-12-R5`を実行した。CoordinatorのMigration適用済み専用`awop_test` Integrationはskipなしで、R5作成時のsource Evidence再検証が`CANCEL_REVERT_BINDING_SOURCE_MISSING`となり1/1 failした。Workerの局所Unit／関連Integration、schema、Lint、architecture、差分検査は成功したが、source Evidenceのdurable再読込Gateは未達である。
- R5を`IN_PROGRESS`に保持し、同じWrite Scopeでsource Evidenceのpersisted identity／safe summaryを作成直後・再起動後に再検証できるよう修正し、専用DB Integrationを再実行するattempt-07へ進める。修正とrequired CIが揃うまでR4、親AC-18、親Ticket、PR #56は完了／Merge可能と扱わない。
- attempt-07の`partial` Reportを回収して`_collect AWOP-07-12-R5`を実行した。CoordinatorのMigration適用済み専用`awop_test` Integrationはskipなしで、source Evidenceのfallback後にpost Evidence safe summaryのouter `project_id`が不足し、`postRevertEvidence.projectId`で1/1 failとなった。WorkerのUnit 6/6、C1 Integration 6/6、R2 Unit 3/3、schema／Lint／architecture／差分検査は成功したが、post Evidenceのdurable再検証Gateは未達である。
- R5を`IN_PROGRESS`に保持し、同じWrite Scopeでpost Evidenceのouter identity fallbackとsafe summary再検証を補完し、専用DB Integrationを再実行するattempt-08へ進める。修正とrequired CIが揃うまでR4、親AC-18、親Ticket、PR #56は完了／Merge可能と扱わない。
- attempt-08の`partial` Reportを回収して`_collect AWOP-07-12-R5`を実行した。WorkerのR5／関連回帰／schema／Lint／architecture／差分検査は成功したが、CoordinatorのMigration適用済み専用`awop_test` Integrationはskipなしで、修正後も`postRevertEvidence.projectId`入力検証不備により1/1 failとなった。DB Integrationは実行可能であり、環境Blockerではない。
- R5を`IN_PROGRESS`に保持し、同じWrite ScopeでcamelCase／SQL-shaped persisted post Evidenceのouter identityを、実際の保存行とsafe summaryの両方から正しく投影する修正をattempt-09へ進める。専用DB Integration pass／skip 0とrequired CIが揃うまでR4、親AC-18、親Ticket、PR #56は完了／Merge可能と扱わない。
- attempt-09の`partial` Reportを回収して`_collect AWOP-07-12-R5`を実行した。WorkerのR5 Unit、schema／Lint／architecture／差分検査は成功したが、CoordinatorのMigration適用済み専用`awop_test` Integrationはskipなしで、persisted post Evidenceの修正後も`postRevertEvidence.projectId`入力検証不備により1/1 failとなった。DB Integrationは実行可能であり、環境Blockerではない。
- R5を`IN_PROGRESS`に保持し、同じWrite Scopeでpost Evidenceの保存行／nested wrapper／safe summaryのidentity解釈を実際のDB形状に合わせて再修正し、専用DB Integrationを再実行するattempt-10へ進める。専用DB Integration pass／skip 0とrequired CIが揃うまでR4、親AC-18、親Ticket、PR #56は完了／Merge可能と扱わない。
- attempt-10の`partial` Reportを回収して`_collect AWOP-07-12-R5`を実行した。WorkerのR5 Unit 7/7、C1 Integration 6/6、schema／Lint／architecture／差分検査は成功したが、CoordinatorのMigration適用済み専用`awop_test` Integrationはskipなしで1/1 failとなった。最初の否定試験で、`integrationConfirmation.evidence`を明示的に欠落させた入力がconfirmation wrapper全体へfallbackし、期待した`CANCEL_REVERT_BINDING_MISMATCH`ではなく`postRevertEvidence.projectId`の入力不備になった。陽性のdurable post Evidence Gateは未成立である。
- R5を`IN_PROGRESS`に保持し、同じWrite Scopeで明示的に欠落したconfirmation内EvidenceをEvidence本体として解釈しないfail-closed経路と、nested confirmationのEvidence fallbackを修正するattempt-11へ進める。専用DB Integration pass／skip 0とrequired CIが揃うまでR4、親AC-18、親Ticket、PR #56は完了／Merge可能と扱わない。
- attempt-11の`partial` Reportを回収して`_collect AWOP-07-12-R5`を実行した。WorkerのR5／C1／R2回帰22/22、schema／Lint／architecture／差分検査は成功した。CoordinatorのMigration適用済み専用`awop_test` Integrationはskipなしで1/1 passとなり、source／post Evidence binding、欠落／不一致、cross-task、retry／duplicate、direct revert拒否、post-Revert readinessの受入経路を確認した。
- 同一SnapshotのControl Plane typecheckはprotocolの検証用宣言distを再生成した後、R5由来のエラーはなく、既存R3 sequencerの型エラー7件だけが残った。R5を`IN_PROGRESS`に保持し、実差分を親Group Branchへ統合してrequired CIを最終確認するまで、R4、親AC-18、親Ticket、PR #56は完了／Merge可能と扱わない。
- attempt-12の`partial` Reportを確認して`_collect AWOP-07-12-R5`を実行した。現行HEADに新規実装差分はなく、WorkerのR5／C1／R2対象テスト22/22、schema、Lint、architecture、file-size、`git diff --check`は成功した。一方、Worker環境では専用`awop_test`、`db:generate`、全体Control Plane Typecheckが未完了だった。
- Coordinator側では同一HEADの専用`awop_test` Integration 1/1 pass・skip 0、protocol宣言を解決したControl Plane typecheck、親PR #56 Head `99a9d41`のrequired CI successを既に確認済みである。`_accept`は直近Attemptの`outcome=completed`を要求するため、attempt-12の`partial`だけを根拠に受入せず、R5を`IN_PROGRESS`に保持する。今回の再確認で製品不備は追加発見されていないため、同じ実装修正の盲目的な再Dispatchは行わない。
- attempt-13の`partial` Reportを確認して`_collect AWOP-07-12-R5`を実行した。現行HEADに新規実装差分はなく、R5 Unit 7/7、R2 Unit 9/9、関連Integration 6 pass、`db:validate`、Lint、architecture、file-size、`git diff --check`は成功した。専用DB 2ケースはWorker環境でskip、`db:generate`はEPERM、protocol宣言を使う全体TypeScript gateは未実行である。
- Coordinatorが同一HEADで実行済みの専用`awop_test` 1/1 pass・skip 0、protocol宣言を解決したtypecheck、PR #56 Head `99a9d41`のrequired CI successを正式Evidenceとして採用する。Worker環境で同じGateを再現できないこと自体は、既知のローカル環境差分であり、製品未完了または外部Blockerではない。次回はこのEvidenceを前提に受入判定だけを行い、新たな実装修正・同一Gateの無限再実行は行わない。
- attempt-14の`completed` Reportを確認して`_collect AWOP-07-12-R5`を実行した。変更Pathは空で、現行HEADのR5実装に追加差分はない。R5 Unit 7/7、関連R2／C1／R5 16件、`db:validate`、Lint、`git diff --check`、Coordinator同一HEAD Evidence（専用`awop_test` 1/1 pass・skip 0、protocol解決済みtypecheck、required CI success）を確認した。Worker環境で再現できない専用DB 1ケースとprotocol宣言は、既存のCoordinator Evidenceで補完されている。
- R5 Write Scope、AC、Validation、親PR #56 Head `99a9d41`の差分とCIを最終突合し、`_accept AWOP-07-12-R5`を実行してR5を`DONE`へ受入した。R5はR4へ渡すpost-Revert readinessだけを所有し、Task／Reservation terminal副作用を持たないため、R4の開始ゲートを解消した。
