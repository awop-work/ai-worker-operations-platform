# AWOP-07-11-C1: Cancel差異判定とReview

- 状態：DONE
- 優先度：P0
- 見積もり：5人日
- 対応要件：[07 競合、範囲変更、Human Gate](../../../requirements/07-conflict-and-gates.md) 節12.5
- 対応AC：AC-08、AC-18
- 親チケット：AWOP-07-11
- 依存：AWOP-07-11-C0、IP-04の検証Snapshot

## Write Scope

- `src/control-server/task-assignment/cancel-review-state-machine.ts`（新規。C0が`CANCELING`へ移したTaskについて、Serverが受け取ったGit外部操作の確認結果とVerification Snapshot／Worktree／Commit／Remote Branch／PR／基準Branchの差異を安全な識別子・Digestで判定し、差異なし時のReservation解放・`CANCELED`遷移、差異あり時のReservation保持・Cancel Review作成、Reviewの二択だけを定義する副作用境界。Remote操作そのものは発行しない）
- `src/control-server/persistence/cancel-review-repository.ts`（新規。既存`CancelReview`／`ChangeReservation`／`Task`／`TaskStateHistory` Schemaを再利用し、Project Context・Task Version・Reservation Versionを一つのTransactionで確認する最小Repository Port／Prisma Adapterだけ）
- `tests/unit/awop-07-11-c1-cancel-diff-review.test.ts`（差異なし／差異あり、未確認Git操作、二択、Human Gate非分岐、Worktree／Artifact／Checkpoint参照保持の最小Unit Testだけ）
- `tests/integration/awop-07-11-c1-cancel-diff-review.test.ts`（専用`awop_test`でReservation解放・`CANCELED`終端、Reservation保持・Open Review、Task／Artifact／Checkpoint保持、Project／Version境界を確認するDB Integrationだけ）
- `implementation-tasks/summaries/tickets/07-conflict-and-gates/AWOP-07-11-C1/`（Host回収が生成する本Ticket用Summaryだけ）

既存のC0 `cancel-state-machine.ts`、既存Task state transitionの一般規則、Verification Snapshot／Content契約、Conflict Reviewの既存契約、`CancelReview`／`ChangeReservation` Schema／Migration、Remote／Finalizer、B-03のRunner後処理、UI／API、Protocol、Artifact本体、Checkpoint生成、Auditの共通実装、既存Test、`package.json`、共有設定、Ticket status、README、`EXECUTION_ORDER.md`、mainは変更しない。既存のProject Context／認証・認可境界を迂回せず、Remote PR／Branch操作、Revert、Human Gate分岐、新しいSchema／Migrationが必要になった場合は実装を広げずCoordinatorへ返す。

## 目的

未確認Git操作／Snapshot差異の有無で即CANCELEDとCancel Reviewを分け、差異がある間はReservationを維持する。

## 対象

- [x] Git外部操作とSnapshot差異を判定する
- [x] 差異なし時にReservationを解放してCANCELEDへ進める
- [x] 差異あり時にReservationを維持してCancel Reviewへ送る
- [x] 「変更を残す」「キャンセルする」の二択を定義する
- [x] Worktree、Artifact、Checkpointを保持する

## 受け入れ条件

- [x] 差異なし時だけReservationを解放する
- [x] 差異がある間CANCELINGを維持する
- [x] Cancel ReviewからHuman Gateへ分岐しない

## 検証

- [x] 占有解放・Review DB Integration Test

## Coordinator開始ゲート（2026-09-17）

- C0は`DONE`として受入済みで、C0のCANCELING遷移・Execution無効化・Claim／Lease解放を再利用できる。IP-04の検証Snapshot契約に対応する`AWOP-04-08`も`DONE`として受入済みである。
- 親要件12.5／AC-18に照らし、C1は差異なし時のReservation解放と`CANCELED`、差異あり時のReservation保持とOpen Review、二択のContract／Persistenceだけを担当する。Remote操作は`AWOP-07-12`、UIは`AWOP-09-03`、B-03 Offline後処理はC2の範囲として重複させない。
- 所有Repositoryは`awop-control-plane`。専用`awop_test`でReservation／Review／Task終端と保持対象のDB Integrationを行い、C1受入後にC2の認可・Offline・Raceを開始する。

## Coordinator Dispatch記録（2026-09-17）

- `none`／`control-plane`でWorker-1のattempt-01へDispatchした。Worker HostのDB環境に依存せず、Report提出後にCoordinatorが専用`awop_test`で必須DB Integrationを確認する。C2はC1受入後まで開始しない。

## Coordinator Review／再Dispatch記録（2026-09-17）

- attempt-01を`REVIEW / completed`として回収した。実装4 Pathの型検査、Lint、Unit 7/7、Schema validate、architecture checkは成功したが、Coordinator専用`awop_test`でCANCELEDケースのassertion後cleanupが`TaskStateHistory`のExecution参照を残したままExecutionを削除し、FK違反となった。
- 製品実装・Schema変更は要求せず、Integration Fixtureの履歴cleanup順序だけを修正依頼した。C1は`IN_PROGRESS`を維持し、`none`／`control-plane`でWorker-1のattempt-02へ再Dispatchした。再度3ケースを実行してcleanup完了を確認するまで受入れず、C2は開始しない。

## Coordinator回収／再Dispatch記録（2026-09-17、attempt-02／03）

- attempt-02を`REVIEW / partial`として回収した。Workerはcleanup修正、型検査、Lint、Compile、Unit 7/7、schema validate、diff checkを確認したが、Worker Hostの専用DB到達不可によりDB Integrationを完了できなかった。
- Coordinatorは同一Group Snapshotへcleanup修正を統合し、専用`awop_test`の3ケースをskipなしで実行して全成功・cleanup完了を確認した。Toolingの`_accept`はcompleted Reportだけを受け付けるため、製品差分を追加せずWorkerへ最終静的再確認を依頼し、attempt-03へ再Dispatchした。C1は`IN_PROGRESS`、C2は開始しない。

## Coordinator受入記録（2026-09-17）

- attempt-03の`completed` Reportを確認して`_collect AWOP-07-11-C1`を実行し、`_accept AWOP-07-11-C1`で正式状態を`DONE`へ更新した。追加変更はIntegration Fixtureのcleanup順序だけで、C1の4 PathとWrite Scope内に限定される。
- Group Branchへ統合した同一Snapshotで、Unit 7/7、専用`awop_test` DB Integration 3/3（skipなし、Reservation解放／CANCELED、Review保持、Project／Version stale拒否、cleanup完了）、型検査、Lint、Compile、architecture check、DB schema validate、diff checkを確認した。差異なし時だけReservationを解放し、差異時はTaskを`CANCELING`に保ちOpen Reviewを作成し、Artifact／Checkpointを変更せず、Human Gate／Remote操作へ分岐しないことを確認した。
- C1の受入によりC2の開始ゲート（C0／C1／B-03）を再判定できる。C2は認可・Offline・RaceとB-03後処理の接続確認だけを対象とし、UI、Remote操作、Schema／Migrationは追加しない。
