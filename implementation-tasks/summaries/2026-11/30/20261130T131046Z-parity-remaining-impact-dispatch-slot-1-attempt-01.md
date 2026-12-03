# parity-remaining-impact-dispatch 実行Summary

- Task: parity-remaining-impact-dispatch
- Worker: slot-1
- Attempt: 4d622209-8a23-417c-acbf-87b7071b8f06
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-30T13:10:46.723Z

## 実行結果

旧版のテストが用意する Planned Impact のノードは、81a55d6 の同期再開が要求する Impact ノード条件を満たさない。また、Impact Review 命令の入力に含まれる replanContext が両版で異なる。実DBでの再現は行っていない。

## 変更Path

- なし

## 検証

- git show / git grep at 26d9455 and 81a55d6, restricted to the declared read scope: 固定版のテスト、同期再開、Impact Context、命令生成を読み取りで比較した。DBスナップショットへの検査は未実行。

## Findings

- 報告（未検証）: 観測: 26d9455 の tests/fixtures/task-workflow-continuity.ts:152-155 は、repositoryId を持つ REPOSITORY_CODE_GRAPH の DIRECTORY ノードを作る。同版 tests/integration/awop-04-13-result-continuation.test.ts:371-383 は、そのノードを CURRENT IMPACT Map の MapVersionNode と PLANNED TaskImpact に結び付け、次の claim が SUPERVISION / IMPACT_REVIEW になることを期待する。旧版の task-workflow-production-continuation.ts:496-514 と persistence/task-impact-workflow-prisma.ts:440-468 は、Planned Impact とその MapNode から Context を作る。
- 報告（未検証）: 観測: 81a55d6 の runner_workflow_verified_snapshot.rs:230-247 は検証済み Impact がない場合に Context を読む。runner_workflow_impact_context.rs:59-90 は、Planned Impact ごとに MapVersionNode が ACTIVE または PROPOSED であり、MapNode が map_kind='IMPACT' かつ repository_id IS NULL であることを要求する。旧テストのノードでは取得行数が Planned Impact の件数に一致せず、Context 読取は Rejected になる。この分岐に到達した場合、Impact Review 命令は追加されない。
- 報告（未検証）: 観測: 旧版の task-workflow-production-continuation.ts:97-116 は、すべての SUPERVISION 命令に requestId、requestVersion、evidenceRefs などの replanContext を追加する。新版の runner_workflow_explore_continuation.rs:369-383 は IMPACT_REVIEW を next_workflow で直接構築し、replanContext を付けない。同ファイル:481-495 の next_supervision は replanContext を付けるが、この Impact 分岐からは呼ばれない。新版でその命令がパーサーに受理されるかは、許可された読取範囲の証拠だけでは確定できない。
- 報告（未検証）: 観測: 新版の同期再開は runner_workflow_recovery.rs:16-25, 94-106 で同じ generation の Execution、OperationResult、CommandOutbox と current RestoreGeneration を結び付け、finished_at IS NULL を要求する。runner_workflow_verified_snapshot.rs:27-52 はさらに Validation の成功 Result、送信済み Command、Result Evidence、CONTINUED Evidence を結合する。旧版も保存済み Validation と発行命令から受理結果を再発行するが、task-workflow-production-continuation.ts:206-232 には同じ明示的な CONTINUED 行の結合はない。旧テストの通常フローで Validation を通過していることだけから、実スナップショットの各行の存在や最初の失敗箇所を断定することはできない。
- 報告（未検証）: 識別検査案: 対象 task の CURRENT IMPACT Map に属する PLANNED task_impacts を map_nodes と map_version_nodes に LEFT JOIN し、総件数と、n.map_kind='IMPACT' AND n.repository_id IS NULL AND vn.status IN ('ACTIVE','PROPOSED') を満たす件数を一度に数える。同時に対象 Evaluator Result の決定的な SUPERVISION CommandOutbox の有無と、その safe_parameters.workflow.input.replanContext の有無を確認する。旧テストどおりのノードで総件数1・適合件数0なら、新版 Context の件数照合が通らないことを識別できる。ただし、前段の認可・Validation 証跡なども別途成立している場合に限る。

## Follow-up

- なし
