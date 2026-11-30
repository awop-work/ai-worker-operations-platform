# cp-local-runner-wire-differential 実行Summary

- Task: cp-local-runner-wire-differential
- Worker: slot-3
- Attempt: e35bfe21-ea36-4462-a442-a823eecdc987
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-26T13:01:47.682Z

## 実行結果

旧 TypeScript と Rust の指定経路を読み取り専用で比較し、Finalizer queue に成立する挙動差を確認した。安全性を高める可能性のある差も含むため、旧挙動への復元が必要とは判断していない。messages と commands/claim については、影響の大きい具体的な差を確定できていない。

## 変更Path

- なし

## 検証

- ソースおよび既存 integration test の読み取り: 実施。テストや DB 操作は実行していない。

## Findings

- 報告（未検証）: 【観察：Finalizer claim】対象 Runner の接続と認証が有効で、その Runner の Execution に対応する PENDING command があり、Repository Runner Binding が ALLOWED でない場合、旧 queue は PAUSED / REPOSITORY_BINDING_UNAVAILABLE を返す（src/control-server/persistence/runner-finalizer-command-queue.ts:569、:579、:637）。Rust は binding 不一致を他の認可・Execution・Snapshot 不一致とまとめて PAUSED / PROJECT_SCOPE_DENIED と返す（crates/awop-control-plane/src/runner_finalizer_queue.rs:260、:299）。対処案：専用 Test DB で同一前提の claim を両実装に送り、status と reasonCode、および未 claim のままであることを比較する。理由コードに依存する Runner の動作への影響は未確認。
- 報告（未検証）: 【観察：Finalizer claim／delivery】既存の旧版 DB test は IN_PROGRESS Task、RUNNING Execution、対応する verification snapshot を作らない fixture で queue に command を enqueue し、CLAIMED、ACCEPTED、DUPLICATE を検証している（tests/integration/awop-09-19-c11-finalizer-settings-execution.test.ts:1112、:1175、:1216、:1284）。Rust は claim と初回 delivery で、Task が REVIEW または WAITING、対応 Execution が STARTING または RUNNING、同じ attempt の ACTIVE snapshot が存在することを要求する（crates/awop-control-plane/src/runner_finalizer_queue.rs:204、:260、:369）。したがって、この旧 queue fixture を Rust の認証・binding 前提も満たすよう移植すると claim は PAUSED となり、同様に CLAIMED 行を用意した初回 delivery は REJECTED / RESULT_REJECTED となる。旧 test は queue 直呼びであり、同じ状態が旧 production HTTP 経路から到達可能だった証拠ではない。要件は検証済み変更の照合を要求しているため（requirements/04-workflow.md:190）、この差を修正必要と断定しない。回帰試験では旧 fixture と正常な ACTIVE snapshot fixture の両方を設け、拒否と正常配送をそれぞれ確認する。
- 報告（未検証）: 【未確認：messages】旧実装は protocol validator と payload digest を通した後、heartbeat、event、artifact、git-operation-report、result、cli-availability-report に分岐する（src/control-server/runner-transport/task-transport.ts:1177）。Rust も同じ6種類を処理し、git-operation-report の outcome 分類も一致する（crates/awop-control-plane/src/runner_task_liveness.rs:103、:250）。個々の result・event 分岐の網羅的な同値性は確認できていない。
- 報告（未検証）: 【未確認：commands/claim】旧候補 SQL は __awop_queue.lane が SAFETY の行を除外し、Rust は __awop_queue キーを持つ行をすべて除外する（src/control-server/persistence/command-outbox/command-outbox-delivery.ts:206、crates/awop-control-plane/src/runner_task_command_claim.rs:93）。ただし、旧版で有効な非 SAFETY の当該キー付き Runner command が生成される根拠は確認できず、成立する回帰とは扱わない。
- 報告（未検証）: 【範囲】正式 Ticket と ADR は指定された参照先がなく照合できていない。Finalizer の関連要件は requirements/04-workflow.md:176、:190 を確認した。外部サービスへの接続は行っていない。

## Follow-up

- 指定経路の差を完了判定するには、関連する正式 Ticket／ADR と、旧 production composition で到達可能な Finalizer 状態を確認する。
- 専用 Test DB を用意できる環境で、記載した claim／delivery の比較試験を実行し、messages と commands/claim の残る分岐を検証する。
