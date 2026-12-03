# AWOP-07-07-C0: Human Gate Domainと状態遷移

- 状態：DONE
- 優先度：P0
- 見積もり：5人日
- 対応要件：[07 競合、範囲変更、Human Gate](../../../requirements/07-conflict-and-gates.md) 節10.6、12.4
- 対応AC：AC-04、AC-11、AC-22
- 親チケット：AWOP-07-07
- 依存：AWOP-07-06、IP-02のMembershipとRole

## Write Scope

- `src/control-server/gate/human-gate-domain.ts`（Human Gateの判断対象、Evidence、状態、承認／却下／差し戻し／再エスカレーションの不変Domain Contractと状態遷移だけ）
- `tests/unit/awop-07-07-c0-human-gate-domain.test.ts`（正常な状態遷移、条件付き承認の差し戻し化、自動承認／自動解除／期限切れの拒否、同じGate IDでの再エスカレーションを検証する最小Unit Testだけ）
- `implementation-tasks/summaries/tickets/07-conflict-and-gates/AWOP-07-07-C0/`（Host回収が生成する本Ticket用Summaryだけ）

`src/control-server/persistence/`、Human GateのDB／Schema／Migration、Task WAITING／Blockerの状態変更、Membership／Roleの内部実装、認可・Auditの接続、Conflict Review／Task Impactの既存実装、API／UI、C1の承認者選択・差し戻し再提出、C2の同時判断・楽観排他、既存Test、`package.json`、共有tsconfig、Ticket status、README、EXECUTION_ORDER、mainは変更しない。追加Scopeが必要になった場合は実装を広げずCoordinatorへ返す。

## 目的

Human Gateの判断対象、選択肢、Evidence、状態と承認／却下／差し戻し／再エスカレーション遷移を定義する。

## 対象

- [x] Gate ID、状態、判断対象、選択肢、Evidenceを保存する
- [x] 承認、却下、差し戻し、再エスカレーションを実装する
- [x] 条件付き承認を差し戻しとして扱う
- [x] Task WAITING Blocker参照を保持する

## 受け入れ条件

- [x] 条件付き承認を保存できない
- [x] Gateを自動承認、自動解除、期限切れにしない
- [x] エスカレーションで新Gateを作らない

## 検証

- [x] 状態遷移Unit Test

## Coordinator受入記録（2026-09-15）

Worker-2のattempt-01 Report、実差分、専用Unit Testを照合した。変更はWrite Scopeに記載したHuman Gate Domainと最小限のUnit Testに限定されている。Gate ID、判断対象、選択肢、Evidence、WAITING Blocker参照を不変Contractとして保持し、APPROVE／REJECTを終端遷移、RETURNを要件付きの未解決状態、ESCALATEを同じGate IDの承認者更新として扱うことを確認した。条件付き・自動・期限切れの判断、AI Worker、stale承認者、閉じたGateの判断は拒否される。

Focused Unit Test 5件、対象Lint、対象型検査、`git diff --check`が成功している。Repository全体の型検査にある`task-impact-workflow.ts`／`conflict-review-trigger.ts`の既存エラーは本TicketのWrite Scope外であり、受入を妨げない。C1の承認者選択・再提出、C2の認可・競争試験、永続化とTask WAITING接続は未着手範囲として残す。
