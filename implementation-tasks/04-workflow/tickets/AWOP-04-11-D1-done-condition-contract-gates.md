# AWOP-04-11-D1: DONE条件ANDと外部契約Gate

- 状態：DONE
- 優先度：P0
- 見積もり：5人日
- 対応要件：`requirements/04-workflow.md` 7.9
- 対応AC：AC-02、AC-14
- 親チケット：AWOP-04-11
- 依存：AWOP-04-11-D0、領域07 Gate契約、領域08 Baseline更新契約
- 所有Repository：`awop-control-plane`

## Write Scope

- `src/control-server/task-assignment/task-state-lifecycle.ts`（Verifier／Evaluatorの有効な合格、Commit／Remote内容一致、Finalizer完了、Integration確認、未解決Human Gateなし、Baseline Map更新完了を明示的なAND条件として検証するDONE Predicate。状態遷移の永続化や各外部操作は扱わない）
- `tests/unit/awop-04-11-d1-done-condition-contract-gates.test.ts`

既存のTask state／DONE条件契約を読み取り・利用し、汎用Approval Pipelineや新しい状態を追加しない。`task-state-repository.ts`の永続化接続、RunnerのGit／Remote操作、Finalizer実行、Integration ConfirmationとWAITING、Human Gate／Baseline Mapの判断・更新、`prisma/`、Migration、API／UI、既存TicketのTestは変更しない。外部契約から渡された結果はサーバー側で検証可能な明示入力として扱い、呼出側の単一フラグだけを信頼してDONEにしない境界をD1専用Unit Testで固定する。

## Coordinator開始確認（2026-09-17）

AWOP-04-11-D0を`DONE`へ受入済みで、AWOP-07-07のHuman Gate契約、AWOP-08-07のRemote統合後Baseline更新契約、AWOP-08-09のMap Change Approval／Version競合契約も`DONE`として確認した。D1はこれらの固定済み契約を入力境界として利用し、DONE条件のAND Predicateだけを実装する。AWOP-04-10 Group Branchの受入済みHead `0746f0f193af590f4a58cdf66696bb7904310f29`をBaseとする専用Group Branch `coordination/awop-04-11-20260917`の既存D0差分を保持し、D1を`none`／`control-plane`でworker-1へDispatchする。

## 目的

Verifier、Evaluator、Finalizer、未解決Gateなし、Baseline更新完了を明示的なAND条件としてDONE判定へ接続する。

## 対象

- [x] 有効Verifier／Evaluator合格を検査する
- [x] 検証済み変更、Commit対象、Remote統合内容の一致を検査する
- [x] 必要Finalizer操作完了を検査する
- [x] Remote基準BranchのIntegration確認を検査する
- [x] 未解決Gateなしを検査する
- [x] Baseline Map更新完了を検査する

## 受け入れ条件

- [x] 全条件が揃った場合だけDONEへ進む
- [x] Map更新／Gate解決未完了ならDONEにしない
- [x] Verifier／Evaluator、Finalizer、Integration、Gate、Baselineの不正・欠落入力を成功扱いしない
- [x] 汎用Approval Pipelineを作らない

## 検証

- [x] DONE predicate Unit Test

## Coordinator Acceptance（2026-09-17、Attempt 1）

Worker-1のAttempt 1 Reportを確認し、`_collect AWOP-04-11-D1`を実行した。変更はWrite Scope内の`task-state-lifecycle.ts`とD1専用Unit Testだけで、既存D0の変更Pathは変更せず保持されている。

D1専用Unit Test 4件で、Verifier／Evaluator、変更とCommit／Remoteの一致、Finalizer、Integration確認、未解決Human Gateなし、Baseline Map更新完了の全条件を明示的なANDとして検査し、条件一件の欠落・失敗、型不正、単一`done`フラグ、REVIEW以外の状態、余分な入力FieldをDONE扱いしないことを確認した。`npm run build:control-plane-tests:compiled`、Compiled D1専用Unit Test 4/4、`npm run typecheck:control-plane-tests`、対象ESLint、`npm run check:file-size`（既存`package-lock.json` warningのみ、failure 0）、`git diff --check`はWorker ReportおよびCoordinator再実行で成功した。

汎用Approval Pipeline、Runner／Git／Remote操作、Finalizer実行、Integration Confirmation／WAITING、Human Gate／Baseline Mapの判断・更新、Schema／Migrationは追加されていない。D1の実差分、受入条件、検証Evidenceを確認したため、`_accept AWOP-04-11-D1`を実行する。

Worker Report: `implementation-tasks/runtime/worker-host/worker-1/AWOP-04-11-D1/attempt-01/coordination-report.json`
