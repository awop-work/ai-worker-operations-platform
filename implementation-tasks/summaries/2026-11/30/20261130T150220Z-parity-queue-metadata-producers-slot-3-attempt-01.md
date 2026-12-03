# parity-queue-metadata-producers 実行Summary

- Task: parity-queue-metadata-producers
- Worker: slot-3
- Attempt: f391cd72-2008-48b1-96ca-da48ab878788
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-30T15:02:20.867Z

## 実行結果

旧版の本番経路が command_outbox に生成する __awop_queue.lane は SAFETY のみ。配布版の通常 claim はキーの存在だけで除外するが、旧版の正常な生成データについては両版とも通常 claim の対象外であり、この条件の違いによる配送差はない。配布版には各 durable Safety kind を取得して処理する専用経路がある。

## 変更Path

- なし

## 検証

- git rev-parse --verify 26d9455^{commit} && git rev-parse --verify 81a55d6^{commit}: 対象をそれぞれ 26d945574c212d03804845a25b5774eaf7e9a23f、81a55d666c0e65ed38a42e63d2a3379bce7da1df と確認した。
- 指定版の src、crates/awop-control-plane/src、tests に対する git grep と git show: マーカーの生成箇所、通常 claim、専用 queue の取得・処理経路、および本番 wiring を読み取りで照合した。実行時テストは行っていない。

## Findings

- 報告（未検証）: 観測事実: 26d9455 の通常 Safety 永続化は src/control-server/task-assignment/queue/queue-safety-persistence.ts:151-163 で lane を SAFETY に固定し、同ファイル:748、803-817 で command_outbox.safeParameters に保存する。別の Cancel 生成箇所 src/control-server/task-assignment/cancel-state-machine.ts:1490-1511、1524-1536 も SAFETY に固定する。指定範囲の全マーカー生成箇所を検索した結果、別の lane 値を生成する箇所はない。
- 報告（未検証）: 観測事実: 旧版の本番設定は src/auth/server-production-runtime.ts:592-621、929、1037 で Safety worker 設定を構成し、src/auth/server-runtime-owner.ts:646-685 で liveness、cancel、result の worker を起動する。永続マーカーの kind は Cancel、Lease expiry、Runner result の SAFE_STOP／EXECUTION_RESULT、EXECUTION_REPORT から生じる。それぞれ cancel-state-machine.ts:1499-1502、queue/queue-repository.ts:913-934、runner-transport/task-transport.ts:2657-2671、2723-2750、3243-3273 に生成経路がある。HEARTBEAT は runner_sessions に保存され、command_outbox のマーカーは生成しない（queue-safety-persistence.ts:585-668、697-704）。
- 報告（未検証）: 観測事実: 26d9455 の通常 claim は src/control-server/persistence/command-outbox/command-outbox-delivery.ts:206-228 で lane が SAFETY の行を除外する。81a55d6 の通常 claim は crates/awop-control-plane/src/runner_task_command_claim.rs:95-114 で __awop_queue キーを持つ行をすべて除外する。したがって旧版が生成する正常な SAFETY マーカー行は、いずれも通常 claim に配送されない。SAFETY 以外や不正なマーカーに対する条件差は存在するが、調査対象の旧版本番生成データには該当しない。
- 報告（未検証）: 観測事実: 旧版の専用取得は queue/queue-safety-persistence.ts:287-320、400-466 で現行 generation、PENDING／SENT、SAFETY および対象 kind を選び、server-runtime-owner.ts:175-187、649-685 の worker が処理する。
- 報告（未検証）: 観測事実: 81a55d6 の専用取得は crates/awop-control-plane/src/safety_outbox.rs:139-194 で現行 generation、PENDING／SENT、SAFETY および対象 kind を選ぶ。CANCEL は接続済み session を条件に cancel_safety_outbox.rs:173-190、LEASE_EXPIRY は lease_expiry_worker.rs:227-246、SAFE_STOP／EXECUTION_RESULT／EXECUTION_REPORT は runner_result_safety.rs:310-340 が取得して処理する。main.rs:290-301、334-339 に各 worker の起動経路がある。

## Follow-up

- なし
