# AWOP-07-12-R1: Cancel Review Remote操作のdurable handoff

- 状態：BACKLOG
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
- `implementation-tasks/summaries/AWOP-07-12-R1/`（担当Workerが本Ticket用に新規作成するSummaryだけ）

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
