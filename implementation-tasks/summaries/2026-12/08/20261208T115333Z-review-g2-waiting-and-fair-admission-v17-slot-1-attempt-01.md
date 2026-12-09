# review-g2-waiting-and-fair-admission-v17 実行Summary

- Task: review-g2-waiting-and-fair-admission-v17
- Worker: slot-1
- Attempt: f6569923-b245-4252-baae-04b1e7f6340c
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-08T11:53:33.767Z

## 実行結果

v17 と既存の実DB・CI記録を照合した。同時受領の原子性、明示再開、Map未同期でのDONE、ProjectをまたぐWAITING受領制限には再利用できる証拠がある。一方、公平選択の製品経路と一部の永続化・競合条件は対応を確定できず、旧ゲート全体の比較は未完了。

## 変更Path

- なし

## 検証

- 指定v17パッチ、固定baseのGit object、旧テスト、Rustコード、要件および関連Summaryの読み取り: 静的照合のみ。固定ID ce546746cb9762a0b8bcbb5063664283bc2466f5 はcommitではなくtreeとして存在した。テスト、DB接続、ネットワーク接続、ファイル変更は行っていない。

## Findings

- 報告（未検証）: 確認済み: 異なるProjectの同時受領は、crates/awop-control-plane/src/runner_task_receipt.rs の concurrent_receipts_respect_service_capacity_without_partial_writes が、勝者のClaim・Lease・Reservation・Execution・Outbox・Evidence各1件と、敗者の各0件、Task／Queueの状態・version不変を検査する。spec/implementation-tasks/summaries/tickets/06-task-assignment/AWOP-06-09-R1/20261207T033404Z-coordinator-rust-concurrent-receipt-ci.md に実DBと必須CI成功の記録があり、v17も同名テストを選択する。競合点への同時到達をバリアで保証する試験ではない。
- 報告（未検証）: 確認済み: 明示RESUME後の新Execution、旧Lease解放、START、TaskのIN_PROGRESS、旧session・競合判断前・誤った前Executionの拒否および再送は、crates/awop-control-plane/src/runner_task_checkpoint_store.rs の checkpoint_store_db_preserves_exact_replay_and_rejects_conflicts に対応する。実DB・CI選択の詳細は spec/implementation-tasks/summaries/2026-12/08/20261208T094023Z-review-g2-lifecycle-state-coverage-f9c1ecf-slot-1-attempt-01.md に記録されている。
- 報告（未検証）: 確認済み: baselineMapUpdated=falseのまま公開統合確認からDONEになり、既存CURRENT Mapを保持するケースは、v17の integration_results_acknowledge_commands_and_preserve_the_current_map と spec/implementation-tasks/summaries/tickets/09-interface-and-artifacts/AWOP-09-02-C1/20261208T100343Z-coordinator-rust-integration-result-ack.md の個別実DB成功に対応する。旧テストのbaselineMapUpdated=true前提は、requirements/04-workflow.mdのPhase 1要件と区別する。
- 報告（未検証）: 確認済み: v17の waiting_assignee_fence_applies_across_projects_at_receipt は、別Projectの同一Assigneeについて停止未確認・再開可能時の受領拒否、別Assigneeと他者回答待ちの受領、拒否時の副作用行不変を検査する。隔離DB成功は spec/implementation-tasks/summaries/tickets/06-task-assignment/AWOP-06-06/20261208T083307Z-coordinator-rust-waiting-receipt-guard.md に記録されている。
- 報告（未検証）: 未確認: tests/integration/awop-04-01-R1-task-lifecycle-mutation.test.ts の受領から構造化WAITINGへの遷移、再開時のwaitingInfo解除、stale version・metadata欠落拒否時のTaskと状態／工程履歴不変を、現行の公開経路と実DBで一続きに示す証拠は確定できなかった。またEXPLOREのSupervisor未受理とIMPLEMENTのVerifier未達について、拒否後のTask・履歴不変の完全対応は未確定。旧テストの直接DB更新によるCHECK検査は、公開経路の要件と分けて評価する必要がある。
- 報告（未検証）: 未確認: requirements/06-task-assignment.md:102 のProject間の飢餓防止とProject内FIFOについて、crates/awop-control-plane/src/assignment.rs の fairness_rotates_from_present_and_drained_cursor_preserving_local_fifo は純粋関数を検査するが、製品呼出は確認できなかった。spec/implementation-tasks/summaries/2026-12/02/20261202T050159Z-port-queue-scheduler-entry-v4-slot-1-attempt-01.md も旧 dispatchNext の呼出を調査範囲ではテストに限定しており、旧テスト専用経路の逐語的移植と現在の公平性要件を混同できない。v17にその製品接続を示す追加は確認できない。
- 報告（未検証）: 未確認: 旧 admission-transaction.test.ts のQueue投入時のProject／サービス上限競合、敗者のQueue行不在、失敗したdispatch handoff後の耐久Queue復旧に対する現行製品経路の実DB証拠は確定できなかった。同時受領の成功記録はこれら別のQueue投入・dispatchを証明しない。
- 報告（未検証）: 未確認: 同旧テストのPermission失効・Conflict判断更新と受領の競合、確定済み受領の再送時の全保存行不変について、現行Rustの対応と成功記録を網羅的に確定できなかった。receipt_dependency_versions_match_legacy_eligibility は近接する依存version・再送の検査であり、これら全条件と同一とは断定できない。
- 報告（未検証）: 差異: 旧同時受領テストは SERVICE_CLAIM_LIMIT と retryAt を検査する一方、Rustの同時受領テストは QUEUE_FULL を検査する。requirements/06-task-assignment.md:43 は安定した理由Codeと再試行可能時刻を要求するため、具体的な旧Codeの一致を前提にせず、現行公開応答で再試行時刻が保証される証拠が必要。並行同一操作の応答は旧 ACCEPTED／ACCEPTED、Rust ACCEPTED／DUPLICATE の比較記録があるが、各副作用行は1件であり、応答差だけを永続化不一致とは扱わない。
- 報告（未検証）: 証拠の範囲: 上記の先行CI成功や個別ローカル成功はv17全体の必須CI成功を意味しない。既に成功が記録された同一ケースの再実行は提案しない。

## Follow-up

- 未確認条件に限り、既存Summaryと現行テストの対応を引き続き特定し、証拠が存在しない要件だけを実DB検証の対象として切り出す。
