# AWOP-07-07-C1: Human Gate承認者・差し戻し・再提出

- 状態：DONE
- 優先度：P0
- 見積もり：5人日
- 対応要件：[07 競合、範囲変更、Human Gate](../../../requirements/07-conflict-and-gates.md) 節10.6、12.4
- 対応AC：AC-04、AC-11、AC-22
- 親チケット：AWOP-07-07
- 依存：AWOP-07-07-C0

## Write Scope

- `src/control-server/gate/human-gate-approver.ts`（判断内容からTask Assignee／Requester／Project Adminの最初の承認者を選ぶ副作用なしContractだけ。AI WorkerとSupervisorは候補に含めない）
- `src/control-server/gate/human-gate-resubmission.ts`（C0 Domainを使った差し戻し要件・Evidence・再提出、同じGate IDの履歴、承認後のContract／Plan／Impact／Conflict再確認Commandの不変Workflow境界だけ）
- `tests/unit/awop-07-07-c1-approver-resubmission.test.ts`（判断内容ごとの承認者選択、AI／Supervisor拒否、差し戻し要件と同一Gate再提出、承認後再確認Commandを検証する最小Unit Testだけ）
- `implementation-tasks/summaries/tickets/07-conflict-and-gates/AWOP-07-07-C1/`（Host回収が生成する本Ticket用Summaryだけ）

既存C0 `human-gate-domain.ts`以外の既存Domain、`src/control-server/persistence/`、Human GateのDB／Schema／Migration、Membership／Roleの内部実装、認可・Audit接続、Task WAITING／Blocker mutation、Conflict Review／Task Impact実装、API／UI、C2の同時判断・楽観排他・退出済み承認者検証、既存Test、`package.json`、共有tsconfig、Ticket status、README、EXECUTION_ORDER、mainは変更しない。追加Scopeが必要になった場合は実装を広げずCoordinatorへ返す。

## 目的

判断内容ごとの承認者を選び、差し戻しの不足情報・必要作業・再提出条件と同一Gate上の履歴を管理する。

## 対象

- [x] 判断内容ごとの最初の承認者を選ぶ
- [x] 差し戻しの不足情報、必要作業、Evidence、再提出条件を保存する
- [x] 同じGateへの再提出と承認者履歴を保持する
- [x] 承認後にContract、Plan、Impact、競合再確認Commandを発行する

## 受け入れ条件

- [x] AI Worker／Supervisorを承認者にしない
- [x] 対応Task完了だけで差し戻しGateを承認しない
- [x] 承認後も実行条件を再確認する

## 検証

- [x] 承認者選択・再提出Unit Test

## Coordinator受入記録（2026-09-15）

Worker-1のattempt-01 Report、実差分、C0／C1専用Unit Testを照合した。変更はWrite Scope内の承認者選択Contract、差し戻し再提出Workflow、最小Unit Testに限定されている。判断内容ごとの最初の承認者をTask Assignee／Requester／Project Adminへ固定し、AI Worker／Supervisorを候補から排除している。RETURNで記録された不足情報、必要作業、Evidence、再提出条件を同じGate ID・同じ承認者へ再提出でき、Task完了だけでは承認へ進まないことを確認した。承認後はContract、Plan、Impact、Conflictの再確認Commandだけを発行し、実行接続は後続境界へ委譲している。

C0／C1のFocused Unit Test 10件、対象Lint、対象型検査、`git diff --check`が成功している。全体型検査の既存`conflict-review-trigger.ts`エラーは本TicketのWrite Scope外であり、受入を妨げない。C2の認可、退出済み承認者、stale Version、同時判断・楽観排他は未着手範囲として残す。
