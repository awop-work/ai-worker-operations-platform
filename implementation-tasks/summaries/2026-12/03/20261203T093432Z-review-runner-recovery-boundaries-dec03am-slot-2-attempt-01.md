# review-runner-recovery-boundaries-dec03am 実行Summary

- Task: review-runner-recovery-boundaries-dec03am
- Worker: slot-2
- Attempt: 0587751c-de46-4a59-b52f-3947f64342d8
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-12-03T09:34:32.247Z

## 実行結果

固定版の製品呼出元と既存の比較記録を確認した。両ソースともRustに関連する配布経路はあるが、照合は部分的であり、実機での再開・VM解放の完了を示すものではない。

## 変更Path

- なし

## 検証

- git rev-parse 84ab9b8 f25d5bc; git show / git grep: 旧 84ab9b88b281af2aac237c1239f0b1e0951f273a、Rust f25d5bc32fd83dde3bb13ed544780883924e7ff4 のローカル原典を読み取り。Gitは一時キャッシュ作成不可の警告を出したが、参照結果は取得できた。テストは実行していない。

## Findings

- 報告（未検証）: 【再接続・呼出元】旧84ab9b8では src/runtime/remote-cancel-production-host.ts:1647 が factory を構成し、src/runtime/main.ts:151 が createRunnerReconnectReconciler を生成する。main.ts:723 で reconcile、:748 と :754 で reconnect／reconcile を呼ぶ。Rust f25d5bcでは機能が分割され、crates/awop-runner/src/runtime.rs:314-334 が通常サービスで recovery の読取り、状態確認、取消後処理、受領前照合を行い、runtime/task_cli.rs:260,334,391 が再開時の読取りと送信前・受理後の検証を呼ぶ。旧ファイル全体に対する単一のRust対応関数は確定していない。
- 報告（未検証）: 【再接続・既存実測】docs/migrations/rust/2026-11-30-parity/runner-recovery-and-worker-events.md:3-12 と同名TSV:2以降の22条件では、旧 reconnect とRustの実ファイルを使うローカル Journal 照合を比較した。別タスクの5状態、追加記録なし、旧実行の終了済み9条件は比較範囲で一致。一方、同一タスクで実行ID・セッションID・復元世代のいずれかが異なる RECEIVED／STARTED の6条件は旧 JOURNAL_MISMATCH、Rustは照合成功。現在の識別子で追加 STARTED 命令がある1条件は旧が再実行候補に追加し、Rustは JournalMismatch となった。Rust側は原典から抜き出した判定の実行であり、再開成功の実測ではない。
- 報告（未検証）: 【再接続・残る条件】同文書の取消後処理では、初回一時停止失敗、最初の待機失敗、停止結果が最後まで不明の3条件で試行回数・受領閉鎖が旧期待値と一致した。closure.md:22 は空Checkpointの単独判定差も記録する。実行ホスト、Worktree、停止確認、サーバー承認を含む通常経路の再開可否、空Checkpoint時の受領可否、旧の復旧手順とRustの理由のみの返却差は追加照合が必要。旧 remote-cancel-production-host.ts:1333-1339,1646 は外部操作・Git照合の任意ポートを渡しておらず、それらを渡す旧単体試験を旧配布経路の挙動とは数えられない。
- 報告（未検証）: 【VM・呼出元】旧84ab9b8では src/runtime/remote-cancel-production-host.ts:795 → src/runtime/installed-vm-task-boundary.ts:285,294-298 → 同:190,214-215 → src/security/vm-task-os-boundary.ts:1307 の経路。試験用VM設定を省くと基底設定を返し、指定時も固定 fixture ID を要求する。Rust f25d5bcでは crates/awop-runner/src/main.rs:61-65,606-623 が service 引数から testOnly の VmBoundary を構成し、runtime.rs:676 → runtime/installed_vm_task.rs:60-69,465 が組込みホストを準備・実行する。両者のこの経路は試験用VMの明示指定に依存し、通常構成でAI CLIのVM実行があるという証拠ではない。
- 報告（未検証）: 【VM・既存実測】docs/migrations/rust/2026-11-30-parity/runner-resource-policy.md のVM解放節と runner-vm-release-and-task-results.tsv は、7種類のゲスト結果と4確認項目による模擬ホスト112組を記録する。内部状態・保持資源・理由は一致したが、保持資源の残る106組で旧Runnerは RELEASE_BLOCKER と保持対象を返し、Rust Runnerは FAILED、配送側 UNKNOWN で保持対象を省く。TSV:16 はゲスト側3確認済み・ホスト制御未解放で、旧停止読取り SAFE_STOP、Rust組込み停止不可を示す。TSV:17 の全解放済み正常終了は両版 COMPLETED。実VMの解放証明ではない。
- 報告（未検証）: 【VM・欠ける呼出元と未確認】旧試験ホストではWorker通知2件の記録が確認されているが、Rust f25d5bcの crates/awop-runner/src/security/vm_boundary.rs:435,439 の task_signals／take_events は内側ホストへの委譲のみで、組込み実行側の呼出元が見つからない。旧通常起動でAI CLIがこの通知を発行していたとは確認できない。実ゲスト、共有解除、外部ホスト操作、実機での取消・タスク完走と通知配送は別途照合が必要。根拠は runner-recovery-and-worker-events.md のWorker通知・旧起動条件、および runner-resource-policy.md の組込みホスト停止観測。

## Follow-up

- なし
