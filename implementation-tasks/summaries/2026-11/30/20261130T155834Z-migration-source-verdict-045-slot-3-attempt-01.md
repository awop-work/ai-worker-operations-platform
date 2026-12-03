# migration-source-verdict-045 実行Summary

- Task: migration-source-verdict-045
- Worker: slot-3
- Attempt: d2587749-c720-41d7-83de-702c27c84715
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-30T15:58:34.601Z

## 実行結果

固定版 26d9455 と 81a55d6 をソース比較した。7ファイルすべてについて確認した範囲と未確定事項を記載したが、全分岐と配布版の通常起動からの呼出経路の照合は完了していない。

## 変更Path

- なし

## 検証

- git rev-parse --verify、git show、git grep: 両コミットを確認し、指定範囲のソースを読み取り専用で比較した。Git は一時キャッシュを作成できない警告を出したが、記載した参照の取得には成功した。テストは実行していない。

## Findings

- 報告（未検証）: 1 | 保留 | 旧:src/control-server/workflow/task-workflow-production.ts:82 | 配布:crates/awop-control-plane/src/runner_workflow_explore_continuation.rs:293、crates/awop-control-plane/src/runner_task_workflow_replay.rs:251 | 旧版は発行 Command と Result の識別情報・ステージを照合し、各ステージを検証する。配布版にも Implementation、Validation、Evaluation の正規化と再送時の正規化がある。Explore と Supervision の全分岐、特に server-owned assignee と埋込み Command の拒否の比較、および通常起動からの入口を確認する必要がある。
- 報告（未検証）: 1 | 保留 | 旧:src/control-server/workflow/task-workflow-production.ts:199 | 配布:crates/awop-control-plane/src/runner_task_workflow_replay.rs:254、crates/awop-control-plane/src/runner_workflow_explore_continuation.rs:314 | 旧版は完全一致の完了済み再送を照合し、受理時に Result・Evidence・後続処理を同一トランザクションで扱う。旧呼出元は src/control-server/runner-transport/task-transport.ts:2034、:2812。配布版に再送検証と receipt はあるが、Evidence、後続 Command、失敗時の rollback を含む全同等性には配布側のトランザクション入口から書込みまでの照合が必要。
- 報告（未検証）: 2 | 旧試験・ライブラリ限定 | 旧:src/control-server/workflow/timeout-retry-policy.ts:9 | 配布:81a55d6 の crates/awop-control-plane/src、旧版 src と tests の呼出検索 | 30分の既定 timeout、初回後3回の retry、有限コードによる retry・replan・safe stop 分類を副作用なしで判定する。旧 src で createTimeoutRetryPolicy の外部呼出は見つからず、旧 tests/integration/awop-04-12/stale-duplicate-workflow-faults.test.ts:18 に import がある。実行時に Execution を作成する機能としては確認できない。
- 報告（未検証）: 3 | 保留 | 旧:src/control-server/workflow/validation-result-acceptance/validation-result-acceptance-input.ts:95 | 配布:crates/awop-control-plane/src/runner_workflow_validation.rs:102、crates/awop-control-plane/src/runner_workflow_explore_continuation.rs:295 | 旧版は closed record、データプロパティ、alias、Command と Result の一致を検証する。配布版は Result の許可フィールド、ID alias、発行 Validation Command との一致を検証する。旧入力の全 alias、数値・日付、currentExecution の不正入力分岐と配布境界の比較には追加証拠が必要。
- 報告（未検証）: 4 | 保留 | 旧:src/control-server/workflow/validation-result-acceptance/validation-result-acceptance.ts:655 | 配布:crates/awop-control-plane/src/runner_workflow_validation.rs:184、crates/awop-control-plane/src/runner_workflow_explore_continuation.rs:314 | 旧版はトランザクション内で Command と現在の Execution を再読込し、session・generation・stale を検査して Result を保存し、公開 projection を返す。配布版は Validation receipt の状態と安全な projection を生成する。配布側の現在行の再読込、重複・永続化エラーと rollback の各分岐を DB mutation まで照合する必要がある。
- 報告（未検証）: 5 | 保留 | 旧:src/control-server/workflow/verification-snapshot/verification-snapshot-acceptance.ts:242 | 配布:crates/awop-control-plane/src/runner_workflow_verified_snapshot.rs:10、:230、crates/awop-control-plane/src/runner_workflow_explore_continuation.rs:370 | 旧版は受理済み Validation と PASS Evaluator の capability を同一対象・実行・契約に束縛する。配布版は保存済み Validation Result、Command、Evidence、継続証跡を照合し、現在の verified impact があれば Snapshot を保存する。旧 capability と配布側 Evaluator の全識別項目・古いデータ分岐の同等性、および通常起動からの呼出経路は未確認。
- 報告（未検証）: 6 | 旧試験・ライブラリ限定 | 旧:src/control-server/workflow/worker-launch-gate.ts:666 | 配布:旧版 src と tests の evaluateWorkerLaunchGate、launchWorker、createWorkerLaunchGate の呼出検索 | 旧起動ゲートは認可等を判定し、Lease 取得後の process start 失敗時に Lease 解放を試みる。旧 src ではこれらの外部呼出が見つからず、createWorkerLaunchGate は tests/unit/awop-04-03-d2-worker-task-proposal-integration.test.ts:30 で使用される。実製品の通常起動に接続された実装としては確認できない。
- 報告（未検証）: 6 | 保留 | 旧:src/control-server/workflow/worker-launch-gate.ts:705 | 配布:crates/awop-control-plane/src/runner_workflow_task_proposal.rs を含む配布 Rust 側の提案処理 | Worker proposal は直接起動を拒否し、Controller、membership、permission、concurrency、conflict、承認済み Contract を検査する。旧 production composition は src/control-server/request/supervisor/worker-task-proposal/worker-task-proposal-production-composition.ts:418 でこの関数を渡す。配布側の各拒否条件と呼出元の照合が必要。
- 報告（未検証）: 7 | 保留 | 旧:src/control-server/workflow/worker-result-trace.ts:46 | 配布:crates/awop-control-plane/src/runner_task_workflow_replay.rs:251、crates/awop-control-plane/src/runner_workflow_explore_continuation.rs:293 | 旧版は Task、Execution、Contract の全列を発行 Command と一致させ、Explore と Implementation の Result validator から呼ばれる。配布版にも Implementation 正規化があるが、taskPlanId、各 version、attemptNumber、contract digest の照合と Explore 側の呼出を個別に確認する必要がある。

## Follow-up

- 保留箇所について、配布版の通常起動から Runner Result 入口、各検証、トランザクションと DB mutation まで追跡し、旧分岐と失敗時の副作用を個別に比較する。
