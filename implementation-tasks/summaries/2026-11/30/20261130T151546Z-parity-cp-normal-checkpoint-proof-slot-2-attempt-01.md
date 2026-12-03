# parity-cp-normal-checkpoint-proof 実行Summary

- Task: parity-cp-normal-checkpoint-proof
- Worker: slot-2
- Attempt: 5d4cec15-e283-47f2-bb04-89af6414555e
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-30T15:15:46.949Z

## 実行結果

配布 CP 81a55d6 が生成・claim する通常 CHECKPOINT は、Runner f25d5bc の実運用 resolve_scope で拒否される。仮に scope を通しても cancel parser は拒否する。旧 CP 26d9455 で確認できた通常発行元は CHECKPOINT であり、通常 STOP の発行元は確認できなかった。

## 変更Path

- なし

## 検証

- git rev-parse --verify、指定 commit に対する git grep / git show: 指定された CP 26d9455・81a55d6、Runner 84ab9b8・f25d5bc の commit を確認し、対象ソースを静的調査した。テストや製品処理は実行していない。

## Findings

- 報告（未検証）: 【観測】旧 CP は IMPLEMENTATION の STOP_PROPOSAL が scope gate を要する場合、および WORKER_PROPOSAL に対する REPLAN で Human／Dependency 待ちとなり、直前の IMPLEMENTATION が STOP_PROPOSAL の場合に CHECKPOINT を発行する。後者は元の command・result を照合する（26d9455: src/control-server/workflow/task-workflow-production-continuation.ts:375, :417）。
- 報告（未検証）: 【観測】旧 CP の通常 CHECKPOINT は repositoryId、operation='CHECKPOINT'、元 START の commandId／operationId、完全な taskContractVersion を payload に持つ。成功済み元 result、WAITING execution、session・binding・contract 等を照合し、別の commandId／operationId と digest を持つ outbox 行を追加する（26d9455: src/control-server/workflow/task-workflow-production-persistence.ts:180, :228）。配布 CP の Rust 実装も同じ形の CHECKPOINT を生成する（81a55d6: crates/awop-control-plane/src/runner_workflow_stop_checkpoint.rs:34, :102）。
- 報告（未検証）: 【観測】旧 Runner は operation='STOP' または 'CHECKPOINT' を通常 checkpoint payload と判定し、閉じた payload、source ID、contract を検証する。保護 Journal 内の元 command、execution／session／generation、workflow trace と contract を照合し、worktree・Git 状態と Journal を観測して保存・再読込する。元 operation の完了または安全停止を確認した後、checkpoint receipt を結果に結び付ける（84ab9b8: src/runtime/task-checkpoint-command.ts:30、src/execution/runner-task-ingress.ts:322、src/runtime/task-checkpoint-host.ts:382, :426, :465, :549）。
- 報告（未検証）: 【観測】配布 CP の claim は通常 lane で CHECKPOINT を候補に含め、検証済み payload を command envelope に載せる。control payload の検証は STOP／CHECKPOINT の operation と command_kind の一致、source、contract 等を確認する（81a55d6: crates/awop-control-plane/src/runner_task_command_claim.rs:89, :183、crates/awop-control-plane/src/runner_lease_command.rs:146）。実際の claim 成功は現行 lease・認可などの条件を満たす場合に限る。
- 報告（未検証）: 【観測】Runner f25d5bc の installed VM host の resolve_scope は対象の CHECKPOINT を拒否する。task_payload は特定の REPOSITORY_COMMAND を要求し、代替条件は action='CANCEL' または operation='cancel' だけである。CHECKPOINT payload はそのいずれにも該当しないため ScopeDenied となる（f25d5bc: crates/awop-runner/src/runtime/installed_vm_task.rs:178, :301、crates/awop-runner/src/runtime/commands.rs:711）。
- 報告（未検証）: 【観測】仮に別の scope resolver が許可しても、operation フィールドがあるため dispatcher は cancel 検証へ振り分ける。cancel parser は repositoryId と CANCEL／cancel のみの2フィールドを要求するため、operation='CHECKPOINT' と source・taskContractVersion を持つ payload は InvalidMessage となる（f25d5bc: crates/awop-runner/src/runtime/commands.rs:719、crates/awop-runner/src/transport/message.rs:895）。これは実際の installed VM 経路では scope 拒否に続く仮定上の判定である。
- 報告（未検証）: 【観測】旧 CP の通常発行箇所として確認できたのは CHECKPOINT のみで、通常 operation='STOP' を生成する箇所は対象 production source の検索では見つからなかった。STOP は台帳・通常 checkpoint の受理側では許容種別だが、確認できた STOP 行の発行元は action='CANCEL' の cancel 用である（26d9455: src/control-server/task-assignment/queue/queue-repository.ts:431, :476、src/control-server/persistence/task-checkpoint-receipt-repository.ts:86）。これは検索対象内での結論であり、他リポジトリや未指定範囲の発行元を否定するものではない。
- 報告（未検証）: 【区別】lease loss は旧 Runner の別の停止・checkpoint 経路で、元 operation の停止結果に receipt を関連付ける。通常 command に対する NORMAL_CHECKPOINT と区別される（84ab9b8: src/runtime/task-checkpoint-host.ts:416, :456, :481）。cancel STOP や lease loss の存在は、通常 STOP command の発行を示さない。
- 報告（未検証）: 【提案】移植の修正時は通常 STOP／CHECKPOINT を cancel と別の ingress 種別として扱い、旧 Runner の source Journal・contract・保存後検証と receipt の結合までを対象にする。旧 CP の通常 STOP 発行は確認できていないため、既存の受理種別だけを根拠に新たな発行要件を追加しない。

## Follow-up

- なし
