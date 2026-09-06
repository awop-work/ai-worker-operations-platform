# AWOP-05-09-R2: PR #86 Availability遷移のWAITING fence修正

- 状態：READY
- 優先度：P0
- 見積もり：1人日（PR #86レビュー追補）
- 種別：受け入れレビュー追補
- 対応要件：[05 Local Runner](../../../requirements/05-local-runner.md) 節8.4、8.6、[13 Decisions](../../../requirements/13-decisions.md) B-03
- 対応AC：AC-07、AC-08、AC-17、AC-18
- 親チケット：AWOP-05-09
- 対象Ticket：AWOP-05-09-R1
- 依存：AWOP-05-09-C0〜C3、AWOP-05-09-R1
- 対象PR：#86

## 目的

通常再接続の安全照合が未完了または`WAITING`である間、Availabilityを`AVAILABLE`へ変更しても実`RunnerTaskIngress`の受信Gateを迂回できないようにする。安全な通常再接続の完了、またはB-03のCancel cleanup全段階完了とOwner確認という正規経路だけがIngressを再開できる状態遷移を維持する。

## Write Scope

- `src/local-runner/reconnect-reconcile.ts`
- `tests/unit/awop-05-09-reconnect-reconcile.test.ts`
- `tests/integration/awop-05-09-reconnect-reconcile.test.ts`
- `tests/integration/awop-05-09-recovery-fault-injection.test.ts`（B-03のOwner確認済み正常経路を維持する最小変更だけ）
- `implementation-tasks/summaries/AWOP-05-09-R2/`のうち担当Workerが本Ticket用に新規作成するSummaryだけ

`RunnerTaskIngress`の公開契約、Checkpoint schema、Lease watchdog、process停止、Remote／Journal照合の意味、Cancel cleanupの回数・間隔・Owner確認、Server API／Schema／Migration、Host bootstrap、Package、共有tsconfig、既存Ticket status、親Ticket、`implementation-tasks/EXECUTION_ORDER.md`は変更しない。並列の受信Gateや新しいAvailability状態を追加せず、既存Reconcilerの状態遷移へ最小限に閉じる。追加Pathが必要な場合は実装を広げず、必要Pathと理由を`partial` ReportでCoordinatorへ返す。

## Start Gate（2026-09-06）

- Group：AWOP-05-09
- Integration target：`main`
- Group Branch／PR Head Branch：`awop-05-09-recovery`
- Base Snapshot：PR #86 Head `858f4bcf3960b364bb869750125710ab942bf943`
- 依存確認：C0〜C3とR1は実差分、Acceptance Criteria、局所ValidationをCoordinatorが確認して`DONE`。本TicketはR1受入後の追加レビュー追補であり、既存受入履歴を削除しない。
- 要件確認：`requirements/05-local-runner.md`節8.4はCheckpoint／Worktree／操作履歴の安全確認完了前に同じ変更範囲を再開しないことを要求する。節8.6とB-03はCancel cleanupの全段階完了とOwner確認後だけ`AVAILABLE`を許可する。
- 実差分確認：現行`setAvailability("AVAILABLE")`は`cleanupStates`のblocking状態だけを確認し、通常再接続が`WAITING`となった事実を確認せずに`allowTaskReceipt()`へ到達できる。
- 競合確認：Workerは全員IDLEで、本TicketのWrite Scopeと重複する`IN_PROGRESS`／`BLOCKED` Ticketはない。
- 外部操作：GitHub PR #86のレビュー確認と修正Headのpushは利用者が明示的に依頼済み。Workerは外部操作せず、Coordinatorが最終Snapshot確認後にpushする。

## 対象

- [ ] 通常再接続の開始から安全照合成功までを明示的にfenceし、`WAITING`／例外後も同じ実Ingressを閉じたままにする
- [ ] 通常再接続が`WAITING`の状態では`setAvailability("AVAILABLE")`を拒否し、Availability Portと`allowTaskReceipt()`を成功経路として実行しない
- [ ] 安全な通常再接続完了時だけ新Executionの受信を許可する既存経路を維持する
- [ ] Cancel cleanupは全段階完了とOwner確認後の明示的な`AVAILABLE`遷移だけを許可し、R1で確立したB-03経路を壊さない

## 対象外

- 新しいAvailability値、Server側WAITING状態機械、Production Host bootstrap
- Checkpoint／Remote／Journal観測結果の意味変更
- Cancel cleanupのattempt回数、間隔、PAUSED理由Code、Owner確認手順の変更
- Repository全体Full Check、PR push、PR merge

## 受け入れ条件

- [ ] Remote `UNCONFIRMED`で`WAITING`となった後に`setAvailability("AVAILABLE")`を呼んでも、実Ingressが閉じたままで新Execution Commandを拒否する
- [ ] Checkpoint／Git／Journal等の通常再接続`WAITING`または例外経路からAvailability変更だけでIngressを再開できない
- [ ] 拒否時にAvailability Portへ`AVAILABLE`を送らず、Reconcilerと実Ingressの受信可否が不一致にならない
- [ ] 安全な通常再接続成功後の新Execution Command到達と、Owner確認済みCancel cleanup後の`AVAILABLE`成功経路を維持する
- [ ] R1のRemote `UNCONFIRMED`、旧Execution終端Journal履歴、stale Result、同一Ingress回帰が成功する
- [ ] 対象Unit／Integration、Runner／Spikes typecheck、対象Lint、`git diff --check`が成功する

## 検証

- [ ] `tests/unit/awop-05-09-reconnect-reconcile.test.ts`
- [ ] `tests/integration/awop-05-09-reconnect-reconcile.test.ts`
- [ ] `tests/integration/awop-05-09-recovery-fault-injection.test.ts`
- [ ] Remote未確認／通常WAITING後の`AVAILABLE`迂回否定Test
- [ ] B-03 Owner確認済み`AVAILABLE`正常系とR1回帰
- [ ] `npm run typecheck:runner`
- [ ] `npm run typecheck:spikes`
- [ ] 変更PathのESLintと`git diff --check`

## 実装メモ

Cancel cleanupのblocking判定だけを通常再接続の安全状態として流用しない。通常再接続とCancel cleanupのどちらの正規経路がIngress解放を認可したかを既存Reconciler内で判定し、`setAvailability("AVAILABLE")`を汎用的なfence解除APIにしない。新しいExecution受信可否の正本はR1と同じ実`RunnerTaskIngress`とする。
