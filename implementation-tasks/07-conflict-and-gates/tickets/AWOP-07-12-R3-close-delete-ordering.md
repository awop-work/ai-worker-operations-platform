# AWOP-07-12-R3: Close確認前のDelete禁止とRemote順序

- 状態：DONE
- 優先度：P1
- 見積もり：5人日
- 種別：親追補子Ticket（PR #56レビューP1）
- 対応要件：[07 競合、範囲変更、Human Gate](../../../requirements/07-conflict-and-gates.md) 節12.5
- 対応AC：AC-18、AC-13、AC-14、20.1共通安全確認
- 親チケット：[AWOP-07-12](./AWOP-07-12.md)
- 対象PR：[awop-control-plane#56](https://github.com/awop-work/awop-control-plane/pull/56)（受入完了までMerge保留）
- 依存：AWOP-07-12-R1、AWOP-07-12-R2、AWOP-07-12-C0、AWOP-07-12-C2、AWOP-05-05、AWOP-05-06、AWOP-05-09、AWOP-09-02、IP-04 Finalizer／Remote observation
- 所有Repository：`awop-control-plane`

## Coordinator開始ゲート（2026-09-18）

- R1、R2、C0、C2、AWOP-05-05／05-06／05-09、AWOP-09-02を`DONE`として確認し、IP-04のFinalizer／Remote observation契約を再確認した。
- R3のWrite ScopeはR1のhandoff persistence、R2のtarget binding、R4のterminal transaction、R5のRevert bindingと重複しない。専用`awop_test`のClose-before-Delete、crash／retry／out-of-order／duplicate、cross-task mismatch、Runner offline、typecheck／lint／architecture／required CIを受入Gateとする。
- 以上によりR3を`READY`へ昇格する。R5はAWOP-04-11が未完了のため並行開始せず、R4と親AC-18は未完了のまま保持する。

## Coordinator Dispatch（2026-09-18、attempt-01）

- R3を`READY`から`IN_PROGRESS`へ遷移させ、`AWOP_AGENT_ID=coordinator npm run agents -- _dispatch implementation-tasks/07-conflict-and-gates/tickets/AWOP-07-12-R3-close-delete-ordering.md none control-plane`でWorker-1へDispatchした。
- R3はClose Resultとauthoritative Remote observationを確認するまでDeleteを発行しないsequencerだけを所有し、R1／R2のdurable record、R4のterminal transaction、R5のRevert binding、実Remote接続を変更しない。専用`awop_test`とrequired CI gateの受入まで親を`IN_PROGRESS`／PR #56をMerge保留とする。

## 目的

R1のdurable handoffとR2のserver-owned targetを使い、PR CloseのResultとauthoritative Remote observationを確認した後だけTask専用Remote Branch Deleteを発行する。crash、retry、通知喪失、逆順Result、Runner offlineでもこの順序をdurableに維持する。

## Write Scope

- `src/control-server/workflow/finalizer/remote-cancel-close-delete-sequencer.ts`
- `src/control-server/workflow/finalizer/index.ts`（R3 sequencerの公開exportだけ）
- `tests/unit/awop-07-12-r3-close-delete-ordering.test.ts`
- `tests/integration/awop-07-12-r3-close-delete-ordering.test.ts`
- `implementation-tasks/summaries/tickets/07-conflict-and-gates/AWOP-07-12-R3/`（担当Workerが本Ticket用に新規作成するSummaryだけ）

既存C0の純粋Remote Command契約、R1のhandoff persistence、R2のtarget binding、R4のterminal transaction、R5のRevert bindingは変更しない。Schema／Migrationが必要な場合はR1のdurable handoffを再利用し、追加Tableが避けられない理由を先に`partial` Reportで返す。Git／GitHub／Providerへの直接接続は行わない。

## 対象

- [ ] `CLOSE_REQUESTED → CLOSE_RESULT_RECORDED → REMOTE_CLOSE_CONFIRMED → DELETE_REQUESTED → DELETE_RESULT_RECORDED → REMOTE_DELETE_CONFIRMED`相当の単調な順序を実装する
- [ ] Close Resultだけでなく、同じR2 binding／Snapshotに対するauthoritative Remote observationを確認するまでDeleteを発行しない
- [ ] Result通知喪失、process crash／再起動、同一operation retry、duplicate、out-of-order Resultをdurable stateから再開・照合する
- [ ] Runner／Transport offlineまたは認証失効ではDeleteとterminal適用を開始せず、再照合待ちへ分類する
- [ ] R4へClose／Delete両方の確認済みEvidenceと同一Task／Snapshot／binding identityを引き渡す

## 対象外

- Cancel Reviewからのdurable handoffとoperation journalの保存（R1）
- caller入力を排除したRemote target bindingの作成（R2）
- CANCELED、Reservation RELEASED、history／audit／dependent notificationのterminal transaction（R4）
- Integrated CancelのRevert Requestとpost-Revert Snapshot／Evidence（R5）
- 実Remote操作、Git／GitHub CLI、Provider通信、Runner／Transport wireの新規実装、UI、直接base branch revert

## 受け入れ条件

- [ ] Close成功Resultとauthoritative Remote observationの両方が揃う前にDelete Commandが一度も発行されない
- [ ] Delete ResultまたはRemote observationが未確認、stale、別Task／別Snapshot、別Remote ref、別Operationの場合、Delete／terminalへ進めずCANCELINGとReservation保持を返す
- [ ] Close／Deleteの通知喪失、crash／restart、retry、duplicate、out-of-orderを再実行で副作用を増やさず同じdurable状態へ収束させる
- [ ] Runner／Transport offline中は未送信／確認待ちを保存し、復帰後にClose→observation→Deleteの順を再開する
- [ ] `DELETE_REMOTE_BRANCH`をClose確認前に発行しないことを専用Integrationで監査でき、実Remote／GitHubへの接続が存在しない
- [ ] 対象Typecheck、Lint、architecture、`git diff --check`、required CI gateが成功する

## 検証

- [ ] Unit Test：状態遷移、Close-before-Delete、stale／duplicate／out-of-order拒否
- [ ] Integration Test：crash／retry／lost notification／Runner offline、Close確認後だけDelete、cross-task mismatch
- [ ] R1／R2のdurable recordとIP-04 Result／Remote observationの同一性検査
- [ ] 対象Typecheck、Lint、architecture、`git diff --check`、required CI gate

## 実装メモ

Remote操作はIP-04 Finalizer／既存Transportへ依頼し、Control ServerはResultとRemote observationを比較するだけにする。Resultを受信したことだけをRemote成功とみなさず、通知が失われた場合は同じoperationを無条件に再発行せず、既存のReconcile境界へ戻す。R3はterminal状態を変更しない。

## Coordinator CI再確認（2026-09-18、親PR #56 Head `953487e`）

- 親PR #56のrequired Control Plane CI run `35321277107`は、R3の専用Testではなく全体TypeScript検査で失敗した。`remote-cancel-close-delete-sequencer.ts`の既存Remote target型に`taskId`／`headBranch`／`baseBranch`が不足し、`FINALIZE_REMOTE_CANCEL` commandに`predecessorOperationId`が不足している。
- これはR3実差分と既存R1／R2契約の接続不整合であり、環境Blockerではない。R3を`IN_PROGRESS`のまま保持し、同じWrite Scopeのretryで型と生成commandを既存契約へ整合させる。修正後の専用DB、実差分、required CI greenを確認するまで`_accept AWOP-07-12-R3`、R4開始、親AC-18完了、PR #56 Merge判定は行わない。

## Coordinator再確認（2026-09-19、attempt-02）

- attempt-02の`completed` Reportを確認して`_collect AWOP-07-12-R3`を実行した。Remote ref identity／`predecessorOperationId`を修正し、R3 Unit 10/10、R3 Integration 4/4、Lint、architecture、file-size、`git diff --check`、protocol宣言を解決した同一Snapshotのtypecheckは成功した。
- CoordinatorのMigration適用済み専用`awop_test` Integrationも4/4 pass・skip 0となり、Close→Remote observation→Delete順序、crash／retry、lost notification、Runner offline、cross-task mismatch、duplicate収束を確認した。R3差分をCommit `42f1980`へ集約し、親PR #56へCommit `99a9d41`として統合・Pushした。
- R3は親PRのrequired CI greenと実差分／ACの最終突合まで`IN_PROGRESS`に保持する。CI未確認のまま`_accept AWOP-07-12-R3`やR4開始、親AC-18完了、PR #56 Merge判定は行わない。
