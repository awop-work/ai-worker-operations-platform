# portproof-command-ack 実行Summary

- Task: portproof-command-ack
- Worker: slot-2
- Attempt: ab101d2d-3f36-4248-b80d-3236ebd70f61
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-30T11:39:16.781Z

## 実行結果

静的調査の結果、通常の真正な Explore／Implementation 結果を保存した後、旧 TypeScript 実装は元命令を ACKNOWLEDGED にする一方、81a55d6 の Rust 実装は元命令を SENT のまま残す。81a55d6 の素の結果も同様だが、停止結果は条件を満たす新規保存時に ACKNOWLEDGED にする。

## 変更Path

- なし

## 検証

- 指定範囲の静的読取、git show・git grep による 81a55d6 の確認: 実施。テストは実行していない。

## Findings

- 報告（未検証）: 旧実装: src/control-server/runner-transport/task-transport.ts:2836 から Workflow 結果を受け、src/control-server/workflow/task-workflow-production.ts:305 の Explore／Implementation 経路は結果 Repository を呼ぶ。src/control-server/persistence/command-outbox/command-result-repository.ts:332,382 は認可・適用性・同一性を確認した後、同一結果の重複または新規保存時に acknowledgeResult を呼ぶ。同ディレクトリの command-outbox-delivery.ts:320 は SENT かつ sentAt が存在し、ACK 時刻が送信時刻以降であれば、同一 Transaction 内で ACKNOWLEDGED、acknowledgedAt、version を更新する。既に ACKNOWLEDGED の場合は既存値を保持する。
- 報告（未検証）: 81a55d6 の Workflow: crates/awop-control-plane/src/runner_workflow_explore_continuation.rs:96 は SENT／ACKNOWLEDGED の命令を受け、同:191-201 で発行済み command と stage・trace を照合する。同:292-301 で Implementation または Explore の出力を検証し、同:331-335 と :505-514 で operation_results と Evidence を保存するが、元 command_outbox の ACK 更新はない。通常の新規配信で SENT になった真正な Explore／Implementation 命令は、結果保存後も SENT のままである。既に ACKNOWLEDGED ならその状態を維持する。
- 報告（未検証）: 81a55d6 の素の結果: crates/awop-control-plane/src/runner_task_plain_result.rs:101-152 は SENT／ACKNOWLEDGED の START・VALIDATE・OTHER を対象とし、Workflow や Integration Confirmation を除外する。同:154-184 は結果を検証・保存し、同一結果の再送は :163-166 で成功を返すが、元命令の ACK 更新はない。durable 時に追加する safety queue は別命令であり、その処理が ACK するのは queue 側である（runner_result_safety.rs:280-307）。
- 報告（未検証）: 81a55d6 の停止結果: crates/awop-control-plane/src/runner_task_stop_results.rs:273-297 は既存結果の完全一致を確認し、同:299-315 は Waiting の追加条件を確認する。同:317-333 は新規結果の挿入に成功し、元命令が SENT の場合に限り、同 Transaction 内で ACKNOWLEDGED・acknowledged_at・version を更新する。既存の完全一致結果は更新前に成功を返すため、この経路は過去に SENT のまま残った重複行を修復しない。
- 報告（未検証）: 影響を読む側: 81a55d6 の crates/awop-control-plane/src/runner_task_command_claim.rs:95-114 は一定時間経過した SENT を再配送候補に含める。実際の再配送には同:242-247 の Lease／command 検証も必要なので、必ず再配送されるとは断定できない。crates/awop-control-plane/src/claim_reservation.rs:116-126 は SENT を Outbox 使用量に数えるため、結果保存後も容量を消費し得る。一方、runner_workflow_explore_continuation.rs:98 や runner_task_workflow_replay.rs:71 は両状態を許容する。
- 報告（未検証）: テスト: tests/integration/awop-04-13-result-continuation.test.ts:210-217 の旧実装用 send helper は acknowledgedAt が sentAt 以降であることを確認し、同:231-250 の Implementation と :473-490 の Explore がこれを使用する。これらは enabled 条件によって skip される。指定された Rust ソース範囲では、通常の Workflow／素の結果について保存後の元命令の ACK 状態を検証するテストは確認できなかった。対象外の Rust integration test の有無や実行結果は確認していない。

## Follow-up

- なし
