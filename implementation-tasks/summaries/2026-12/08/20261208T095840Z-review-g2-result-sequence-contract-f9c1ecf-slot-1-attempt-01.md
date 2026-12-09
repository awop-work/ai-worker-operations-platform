# review-g2-result-sequence-contract-f9c1ecf 実行Summary

- Task: review-g2-result-sequence-contract-f9c1ecf
- Worker: slot-1
- Attempt: b4a11015-7d58-4c96-ae84-c6b5ae26743d
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-08T09:58:40.697Z

## 実行結果

調査した通常の TypeScript Task Runner 経路では、同一 Command に異なる resultSequence の複数の終端 Result を生成する動作は確認できなかった。汎用 Result repository には複数 sequence を保存できる経路があるが、調査範囲でその経路を使う通常 Runner producer は確認できていない。過去の Runner 版や全 producer の網羅的な動作は未検証のため、機能差が存在しないとは断定できない。

## 変更Path

- なし

## 検証

- git rev-parse HEAD HEAD^{tree}: 指定 Control Plane の HEAD 3b8ce968 と tree ce546746 を確認。ソースの読み取りのみを実施し、テストや外部接続は行っていない。

## Findings

- 報告（未検証）: 要件: requirements/09-interface-and-artifacts.md:117-121 は、同一 Operation・同一内容の再受信で保存済み Result を返し、異内容を拒否すること、Git 操作の通知喪失時には実状態を確認することを要求する。requirements/05-local-runner.md:102,141-143 と implementation-tasks/09-interface-and-artifacts/tickets/AWOP-09-02-C1-result-replay-stale-guard.md:13-25 は、旧 Execution・Session・復元世代の Result の拒否と再送の冪等性を要求する。これらから同一 Command に複数の異なる終端 Result が必要とは読み取れない。
- 報告（未検証）: 通常 Task producer: runner/src/transport/task-transport-http.ts:732-802 は結果ごとに Operation ID から安定した Result ID を作り、resultSequence を送らない。同ファイル:927-942 は claim ごとに結果を一つ送信する。runner/src/execution/runner-task-ingress.ts:281-309 は同一 Operation の実行 promise を再利用し、同一性不一致を拒否する。runner/src/runtime/task-workflow-results.ts:109-111 は Result ID の決定方法を示す。再送は新しい sequence の生成とは区別される。
- 報告（未検証）: TypeScript consumer: control-plane/src/control-server/runner-transport/task-transport.ts:1941-1950 は省略された resultSequence を 0 にし、同:2903-2959 は通常 Result を repository に渡す。control-plane/src/control-server/persistence/command-outbox/command-result-repository.ts:320-385 は Result ID と Command・sequence の競合を確認する一方、異なる ID・sequence の保存を一般的には表現でき、sequence の連続性検査は任意である。これは通常 Runner の複数終端 Result の実証ではなく、調査した producer に対しては未使用の汎用永続化経路と分類する。
- 報告（未検証）: Rust の通常 Result 対応箇所 control-plane/crates/awop-control-plane/src/runner_task_plain_result.rs:34-44,101-118,154-184 も sequence 省略を 0 とするが、同じ Command または Result ID の既存行に対して完全一致だけを再送として受け入れ、異なる行を拒否する。これは汎用 TypeScript repository の保存能力との差であり、現行の調査済み通常 Runner における実際の挙動差とは確認できない。
- 報告（未検証）: Cancel を混同しない: control-plane/src/control-server/runner-transport/remote-cancel-transport.ts:103-117 の sequence は handoff から与えられ、control-plane/crates/awop-control-plane/src/runner_remote_cancel_terminal.rs:30-56 では close と delete の別 Operation の順序を表す。runner/src/cancel/remote-cancel-finalizer.ts:542-573 は再送時に実状態を照合し、保存済み Result を返す。これらは同じ Command の複数終端 Result の証拠ではない。
- 報告（未検証）: 最低限維持すべき挙動: 同一内容の有効な再送を重複副作用なしに扱い、異内容や競合する Result を拒否する。current authorization、Execution・Session・restore generation、無効化、Lease、Task／Queue version の判定と、限定された安全な停止確認の境界を保持する。根拠は control-plane/src/control-server/persistence/command-outbox/command-result-applicability.ts:150-265 と control-plane/src/control-server/runner-transport/task-transport.ts:2020-2042,2045-2071。

## Follow-up

- 全履歴の通常 TypeScript Runner に複数終端 Result がなかったかは未確定。対象 Runner の対応する immutable revision と、必要なら許可された履歴・追加 producer の読み取り範囲を指定すること。
