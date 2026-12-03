# AWOP-07-12-R4: Remote確認後のatomic Cancel terminal

- 状態：DONE
- 優先度：P1
- 見積もり：5人日
- 種別：親追補子Ticket（PR #56レビューP1）
- 対応要件：[07 競合、範囲変更、Human Gate](../../../requirements/07-conflict-and-gates.md) 節12.5、[10 非機能要件](../../../requirements/10-deployment-and-quality.md) 節18.3
- 対応AC：AC-18、AC-08、AC-14、20.1共通安全確認
- 親チケット：[AWOP-07-12](./AWOP-07-12.md)
- 対象PR：[awop-control-plane#56](https://github.com/awop-work/awop-control-plane/pull/56)（受入完了までMerge保留）
- 依存：AWOP-07-12-R1、AWOP-07-12-R2、AWOP-07-12-R3、AWOP-07-12-R5、AWOP-07-11、AWOP-06-06、AWOP-09-02
- 所有Repository：`awop-control-plane`

## 目的

未統合CancelではCloseとDeleteのRemote確認済みEvidence、統合済みCancelではR5のRevert確認済みEvidenceが揃った場合だけ、TaskをCANCELEDへ移し、Change ReservationをRELEASEDにし、history／audit／dependent notificationを同一serializable transactionで確定する。

## Write Scope

- `prisma/models/cancel-terminal-application.prisma`（terminal適用のidempotencyと確認済みEvidence identityだけ）
- `prisma/migrations/00000000000041_awop_07_12_r4_atomic_cancel_terminal/migration.sql`
- `src/control-server/persistence/cancel-terminal-application-repository.ts`
- `src/control-server/task-assignment/cancel-terminal-transaction.ts`
- `src/control-server/task-assignment/cancel-state-machine.ts`（CANCELINGからterminal transactionへ接続する最小変更だけ）
- `tests/unit/awop-07-12-r4-atomic-cancel-terminal.test.ts`
- `tests/integration/awop-07-12-r4-atomic-cancel-terminal.test.ts`
- `implementation-tasks/summaries/tickets/07-conflict-and-gates/AWOP-07-12-R4/`（担当Workerが本Ticket用に新規作成するSummaryだけ）

R1のCancel Review decision／handoff、R2のtarget binding、R3のClose／Delete sequencer、R5のRevert Evidence validatorの内部実装は変更しない。既存Task、Change Reservation、TaskStateHistory、AuditEvent、依存Task通知の関係定義を変更する必要がある場合は、R4のScope内で最小変更を行い、追加Schema／Migrationを隠さない。

## 対象

- [x] `CANCELING`中はChange Reservationを保持し、Remote未確認、Evidence欠落、stale、cross-task mismatch、Runner／Transport offlineではterminalへ進めない
- [x] 未統合CancelはR3のClose／Delete双方のauthoritative confirmation、統合済みCancelはR5のpost-Revert confirmationを必須にする
- [x] 条件を満たした一回のserializable transactionでTask `CANCELED`、Reservation `RELEASED`、Task history、Audit、dependent notification、terminal applicationを確定する
- [x] crash／retry／duplicate／通知喪失後も同じterminal resultへ収束し、Partial apply、二重Release、二重history／audit／notificationを残さない
- [x] Task／Project／Snapshot／Reservation／Remote operation identityを同一Transaction内で再確認する

## 対象外

- Cancel ReviewのCANCEL decisionからdurable handoff（R1）
- Remote targetの確定（R2）
- Close／DeleteのRemote操作順序とobservation取得（R3）
- Integrated CancelのRevert Request／post-Revert Evidenceの作成・検証（R5）
- Git／GitHub／Providerへの直接接続、Runner process、Transport wire、UI、直接base branch revert、親／C0〜C2の履歴削除

## 受け入れ条件

- [x] Close／DeleteまたはRevertのRemote確認前にTaskをCANCELEDへせず、ReservationをRELEASEDへ変更しない
- [x] 確認済みEvidenceのTask／Project／Snapshot／operation／targetが現在Recordと一致した場合だけserializable transactionを開始する
- [x] terminal transactionはTask状態、Reservation、history、audit、dependent notification、idempotency recordを一組でcommitし、途中失敗では全てrollbackする
- [x] 同一terminal operationのretry／duplicateは同じ成功結果を返し、異なるPayload、古いVersion、別Task／Projectは拒否する
- [x] Runner offline、Transport unavailable、lost notification、crash／restart、out-of-order Resultの各ケースでCANCELING／Reservation保持を専用DB Integrationで確認する
- [x] 対象Typecheck、Lint、architecture、専用`awop_test` Migration／Integration（skipなし）、`git diff --check`、required CI gateが成功する

## 検証

- [x] Unit Test：terminal predicate、serializable transaction入力、idempotency、Version／Scope mismatch拒否
- [x] 専用`awop_test` DB Integration：atomic terminal、crash／retry／duplicate、out-of-order、cross-task mismatch、Runner offline、通知喪失
- [x] R3のClose-before-DeleteとR5のpost-Revert Evidenceを同じterminal transactionへ接続する否定／正常系
- [x] 対象Typecheck、Lint、architecture、`npm run db:validate`、`git diff --check`、required CI gate

## 実装メモ

Release判定やRemote Result受信の各Call Siteから個別にTask／Reservationを更新しない。R3／R5から渡されたserver-ownedの確認済みRecordをtransaction入口で再読し、serializable isolationとversion predicateで一組だけを適用する。未確認中はCANCELINGを保持し、Runner恒久喪失を理由にRemote確認を推測して終端しない。

## Coordinator 実行記録（2026-09-19）

- attempt-01はCodex execが構造化Reportを返す前に終了した`exec_error`だったため、実行差分を確認して破棄せず、同じWrite Scopeのattempt-02へ継続した。
- attempt-02の`partial` Reportを回収した。R4のatomic terminal、idempotency、authoritative evidence照合、serialization retry、`db:validate`、対象Lint、Unit 3件、`git diff --check`は確認できた。一方、専用`awop_test` DB Integrationは未実行、protocol宣言を解決したTypeScript gateは未完了で、dependent notificationは`dependentTaskIds`のintent返却に留まりdurable persistence／dispatch boundaryが未確定である。Ticketを`IN_PROGRESS`に保持し、同じWrite Scopeの継続attemptでこの残作業と専用DB／型検査を確認する。
- attempt-03は`local-test-db`プロファイルがWorker実行前に利用不可／unsafeと判定され、Codex exec未開始の`blocked`になった。これはTicketの外部依存停止ではないため`_block`は行わず、Reportを回収して`IN_PROGRESS`を維持し、`none`／`control-plane`で同じWrite Scopeを継続する。
- attempt-04の`partial` Reportを回収した。atomic terminal、serializable evidence check、idempotency、Reservation／Task／history／auditの原子適用、durable dependent-notification outbox、retry repair、out-of-order Result拒否、対象TypeScript／Unit 3件／Lint／`db:validate`／`git diff --check`は確認できた。Coordinatorの専用`awop_test`接続は成立したが、Integration Fixtureが既存`task_dependencies_kind_check`へ`REQUIRED`を投入してseed段階で失敗したため、専用DBの受入Evidenceは未成立である。Fixtureを既存Schemaの`FINISH_TO_START`へ整合させ、skipなしIntegrationと標準TypeScript／Prisma gateを再確認する継続attemptを行う。
- attempt-05の`partial` Reportを回収した。Integration Fixtureの`task_dependencies.dependency_kind`を`FINISH_TO_START`へ修正し、Unit 13件、`db:validate`、Lint、repository-maintenance TypeScript、差分検査は成功した。CoordinatorがMigration 41を専用`awop_test`へ適用して再実行した結果、次のseedが`change_reservations_kind_check`へ`TASK`を投入して失敗したため、専用DBの受入Evidenceは未成立である。Fixtureを既存Schemaの`WRITE`へ整合させ、同じDBで全ケースを再実行する。
- attempt-06の`partial` Reportを回収した。`change_reservations.reservation_kind`は`WRITE`へ修正され、既存Unit 13件と静的Validationは成功した。Coordinatorが同じ専用`awop_test`で再実行した結果、Remote observation用Fixtureが`evidence.evidence_kind='REMOTE'`を投入し、既存`evidence_kind_check`（`VALIDATION`／`VERIFIED_IMPACT`／`INTEGRATION`／`RECONCILIATION`／`CONFLICT`／`CHECKPOINT`／`OTHER`）に違反してseed段階で失敗した。
- 次attemptではこの1値だけを機械的に直して再試験せず、R4 Integration Fixtureの全`INSERT` literalを既存Schema／MigrationのCHECK、FK、version、digest、state条件と一括照合する。Provider由来Remote observationは既存意味に合う`RECONCILIATION` Evidenceとして表現し、Schema enumを追加しない。全Fixture整合を確認してから専用DB試験へ返す。
- attempt-07の`partial` Reportを回収した。Provider observationは`RECONCILIATION`へ修正されたが、全Fixture制約の一括照合は完了しておらず、Coordinatorの専用`awop_test`は`command_outbox_acknowledgement_timestamp_check`違反でseed失敗した。Fixtureは`status='ACKNOWLEDGED'`かつ`acknowledged_at`ありにもかかわらず`sent_at`を挿入していない。
- Coordinatorは専用DBからR4 seed対象のCHECK制約を一覧化した。次attemptでは`command_outbox`の`created_at <= sent_at <= acknowledged_at`を満たす明示的`sent_at`を追加し、`PENDING`／`SENT`／`ACKNOWLEDGED` timestamp条件、Evidence kind、digest形式、Remote handoff state、target binding、verification snapshot、revert bindingの全条件を同じFixtureで静的照合してから返す。Schema／Migration側をFixtureへ合わせて緩和しない。
- attempt-08の`partial` Reportを回収した。`ACKNOWLEDGED` command outbox Fixtureへ`sent_at`を追加し、`created_at = sent_at = acknowledged_at`として既存timestamp CHECKへ整合した。CoordinatorはReport生成前の修正済みSnapshotで専用`awop_test` Integration 1/1 pass・fail 0・skip 0を確認し、Report回収後にR4の7ファイルchecksumが完全一致することを確認した。
- 7ファイルをstageした状態でArchitecture、file-size（既存`package-lock.json` warning 1件、R4 fail 0）、cached diff checkを再実行して成功した。R4差分はGroup Branch Commit `9c2aeb2`へ集約し、親PR #56 BranchへCommit `d4348c4`として統合・Pushした。PR #56のrequired CI run `35442512544`と最終Traceabilityを確認するまでR4は`IN_PROGRESS`／未受入とする。
- required CI run `35442512544`は、architecture、file-size、Lint、全Typecheckを通過し、通常Test 1298件中1件だけ失敗した。失敗は`prisma-baseline.test`がMigration 41のtable-level `PRIMARY KEY ("terminal_application_id")`を解析できないことによる。R4のMigrationを既存forward-migration parserが扱う列定義へ整合させ、専用DB Integrationを回帰させたうえでrequired CIを再実行する。これはTicket内の実装修正であり外部Blockerではないため、R4を`IN_PROGRESS`で継続する。
- attempt-09は`local-test-db`環境プロファイル判定でCodex exec開始前に`blocked`となり、製品差分はない。専用DB自体はCoordinatorが同一Snapshotで利用済みであり、これはTicketの外部Blockerではない。`_block`せず、Migration／baseline修正を`none`プロファイルで継続し、専用DB回帰はCoordinatorが修正Snapshotで実行する。
- attempt-10の`completed` Reportを回収した。Migration 41の二つの主キー制約を既存forward-migration parserが扱う一行表現へ整合させ、DB semanticsを変更せず`prisma-baseline.test`、`db:validate`、repository-maintenance TypeScript、差分検査が成功した。修正はGroup Branch Commit `83bd87b`、親PR Branch Commit `ce63429`へ統合した。
- Coordinatorが修正後Snapshotで専用`awop_test` Integration 1/1 pass・fail 0・skip 0を再確認した。親PR #56 Head `ce63429`のrequired CI run `35443812167`は通常check、AWOP-07-12 Remote Cancel Gateを含む全Gateが成功し、PRは`OPEN`／`CLEAN`である。実差分、受入条件、Validationを突合して`_accept AWOP-07-12-R4`を実行し、R4を`DONE`へ受入した。
