# review-runner-normal-identity-sink-dec02 実行Summary

- Task: review-runner-normal-identity-sink-dec02
- Worker: slot-3
- Attempt: 2b3201fc-8d17-4bc6-8cc3-e0601411ae6d
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-12-02T12:58:40.478Z

## 実行結果

Runner の固定版 84ab9b8 と f25d5bc を読み取り専用で比較した。旧 Task 入力と Rust の各入口では ID 検査の位置と長さ制限が異なる。旧 workerEventSink の利用先は確認できたが、Rust の通常製品経路でイベントを配信する接続先は確認できなかった。

## 変更Path

- なし

## 検証

- git show / git grep（runner の 84ab9b8、f25d5bc）: 固定版のソースを静的に確認。テストの構築・実行はしていない。

## Findings

- 報告（未検証）: 観測・旧一般入力: 84ab9b8 の src/execution/task-execution-scope-input.ts:17,71-77 は task ID に /^[A-Za-z0-9][A-Za-z0-9._:-]{0,127}$/u を適用する。task-execution-input.ts:151-158 から呼ばれ、scope 内の taskId と任意の record.taskId にも同じ検査と一致確認を行う。
- 報告（未検証）: 観測・旧通常入口: src/execution/runner-task-ingress-parsing.ts:120,269-276,622-630 は受信 envelope の taskId と scope record に同じ ASCII・最大128文字の検査を適用する。その後、同ファイル:747-768 で Task 入力を構築する。
- 報告（未検証）: 観測・Rust 通常入口: f25d5bc の crates/awop-runner/src/runtime/commands.rs:689-749 は claim を受け、transport/message.rs:1053-1088 で protocol の command parser、operation identity、session、credential、scope を検査して VerifiedInbound を作る。execution/ingress.rs:27-80 の identity は必要 ID が空でないことと record・payload の一致を検査するが、そこ自体には旧 ASCII 正規表現はない。protocol parser の具体的な ID 制約は指定された読取範囲外のため断定できない。
- 報告（未検証）: 観測・同じ ID の例: ASCII の a を129文字並べた ID は、旧 parseTaskInput の task ID 検査では128文字上限により拒否される。一方、Rust の task receive/resume CLI 引数検査は runtime/task_cli.rs:47-80 と transport/cli_task_read.rs:47-56 により最大512バイトまで許す。ただしこれは CLI 引数段階の違いであり、その後の claim・protocol・実行まで成功することを意味しない。Rust VM の native_start_request は security/vm_host_protocol.rs:17-21,23-39,54-86 で task ID を最大128バイトに制限する。
- 報告（未検証）: 観測・旧 sink: task-execution-input.ts:164-169 と task-execution-worker-events.ts:213-235 は Runner が生成した信頼済み sink のみを受け入れる。task-execution.ts:202-230,248-255 は VM 側イベントを検証して sink.publish に渡し、sink 不在・失敗時や decision request 時に実行停止を要求する。通常入口の runner-task-ingress.ts:717-747 は session を確認し、identity を付けて currentWorkerEventProducer.publish へ接続する。
- 報告（未検証）: 観測・Rust: security/vm_native_host.rs:369-376 は検証済みイベントを取り出す take_events を提供し、security/vm_boundary.rs:439-444 はそれを公開する。しかし f25d5bc の crates 全体で take_events の呼び出しはこの委譲以外に見つからず、通常の installed VM 実行は runtime/installed_vm_task.rs:465-487 から execution/vm_fixture.rs:315-317,362-369 の結果 polling に進む。確認範囲では旧 producer に相当する正常な配信接続は見当たらない。
- 報告（未検証）: 未確認: Rust の protocol parser 内部の ID 制約と、通常製品経路における worker event の最終配信先。CLI 引数の受理を実行全体の受理と同一視することはできない。

## Follow-up

- 必要なら、固定された protocol の該当ソースを読取範囲に追加し、VerifiedInbound 作成前の ID 制約を確認する。
- Rust の worker event の期待される配信経路について、該当する固定版の要件または設計資料を指定する。
