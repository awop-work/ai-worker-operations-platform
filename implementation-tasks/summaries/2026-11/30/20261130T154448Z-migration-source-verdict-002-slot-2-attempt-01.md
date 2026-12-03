# migration-source-verdict-002 実行Summary

- Task: migration-source-verdict-002
- Worker: slot-2
- Attempt: 683ac062-2431-4330-83d3-2824934f90a4
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-11-30T15:44:48.350Z

## 実行結果

固定版 84ab9b8 と f25d5bc のソースを比較した。通常の watch と lease loss checkpoint の経路は確認できたが、全分岐の照合は完了していない。特に通常 checkpoint と watch 入力検証の残差は追加調査が必要。

## 変更Path

- なし

## 検証

- git show / git grep / git ls-tree at 84ab9b8 and f25d5bc: 固定版のソース比較を実施。製品やテストの実行はしていない。

## Findings

- 報告（未検証）: 1 | 対応確認 | 旧:src/runtime/runner-task-watch-cli.ts:9 | 配布:crates/awop-runner/src/main.rs:334、crates/awop-runner/src/runtime/status.rs:49、crates/awop-runner/src/runtime/task_terminal.rs:60 | task watch と choice なし answer を通常 CLI から受け、対話選択、回答結果の operation・notification・project・task ID の照合、拒否表示、WAITING 時の明示的 resume 案内を行う。
- 報告（未検証）: 1 | 保留 | 旧:src/runtime/runner-task-watch-cli.ts:14 | 配布:crates/awop-runner/src/runtime/task_terminal.rs:262 | 旧版は SIGINT・SIGTERM で abort し、finally で listener を外す。配布版は stream shutdown と reader thread join を行うが、シグナル時の終了・子処理解放が同等かは入口のシグナル処理とブロッキング入力を追う必要がある。
- 報告（未検証）: 2 | 対応確認 | 旧:src/runtime/runner-task-watch.ts:15 | 配布:crates/awop-runner/src/runtime/task_decision_cli.rs:36、crates/awop-runner/src/state/cli_task.rs:336、crates/awop-runner/src/runtime.rs:893 | scope 検査、現 claim の全 identity に一致する通知の選別、判断待ち・回答済み・完了 phase、最大128件・240 KiB の履歴を投影し、installed service の watch 要求から呼ばれる。
- 報告（未検証）: 2 | 一部欠落 | 旧:src/runtime/runner-task-watch.ts:89 | 配布:crates/awop-runner/src/runtime/task_terminal.rs:172 | 旧 snapshot parser は未知フィールドを拒否し、通知間で runnerId・runnerBindingId・sessionId・userId・client の一致を検証する。配布 terminal は project・task・execution と通知種別を検証するが、表示側の同じ検証は確認できない。service 側の投影は current claim に絞るため、この差は terminal が受信する不正 frame の検証に関するもの。
- 報告（未検証）: 3 | 対応確認 | 旧:src/runtime/runtime-configuration.ts:26 | 配布:crates/awop-runner/src/config.rs:65、crates/awop-runner/src/lib.rs:37、crates/awop-runner/src/main.rs:565 | transport timeout と poll interval の既定値、正の整数・上限検査、および provider の未設定・許可値・不正値処理を実装し、通常 service 起動の Runtime::prepare から呼ぶ。
- 報告（未検証）: 3 | 一部欠落 | 旧:src/runtime/runtime-configuration.ts:82 | 配布:crates/awop-runner/src/config.rs:108、crates/awop-runner/src/lib.rs:37 | HTTP origin の検査関数は存在するが、固定版 Rust の crates/awop-runner/src 内では呼出元が見つからず、通常 service 起動の Runtime::prepare に接続されていない。別の登録・接続設定による代替の同等性は未確認。
- 報告（未検証）: 4 | 一部欠落 | 旧:src/runtime/task-checkpoint-command.ts:30 | 配布:crates/awop-runner/src/runtime/lease_checkpoint.rs:192、crates/awop-runner/src/runtime/lease_stop.rs:36 | 旧版は STOP・CHECKPOINT payload、source command／operation、contract version、scope と privacy を検証し、通常 checkpoint として受理する。配布側で確認できた checkpoint は lease loss に限定される。通常 command の検出・解析・journal 実行・receipt 復元の対応は crates/awop-runner/src の関連語探索で確認できなかった。
- 報告（未検証）: 4 | 一部欠落 | 旧:src/runtime/task-checkpoint-command.ts:90、src/execution/runner-task-ingress.ts:322 | 配布:crates/awop-runner/src/runtime/lease_stop.rs:64、crates/awop-runner/src/runtime/lease_checkpoint.rs:190 | 旧通常 checkpoint は保存の期限切れや失敗時でも finally で稼働中 source を停止し、元の journal 完了を待つ。配布側には lease loss 用の期限付き保存・停止経路があるが、通常 STOP／CHECKPOINT に対する同じ副作用は確認できない。
- 報告（未検証）: 5 | 一部欠落 | 旧:src/runtime/task-checkpoint-host.ts:245、src/runtime/task-checkpoint-host.ts:426 | 配布:crates/awop-runner/src/runtime/lease_checkpoint.rs:49、crates/awop-runner/src/runtime/lease_checkpoint.rs:192、crates/awop-runner/src/runtime.rs:1210 | lease loss では所有 worktree・実行 identity・承認 contract・journal と二度の Git 観測を照合し、期限と所有権を再確認して checkpoint 保存・読み戻しを行う。一方、旧版の通常 checkpoint source 照合、正常終了または安全停止結果への host-issued receipt 発行と再読込検証は、確認した Rust lease loss 経路に存在しない。
- 報告（未検証）: 5 | 一部欠落 | 旧:src/runtime/task-checkpoint-host.ts:436 | 配布:crates/awop-runner/src/runtime/lease_checkpoint.rs:155 | 旧 journal projection は workflow と resultWorkflow を保存し、UNKNOWN の外部 Git 操作を unconfirmedExternal に分類する。配布 command_snapshot はそれら workflow フィールドを保存せず、未完了または未通知の外部 Git 操作を unconfirmedExternal に分類するため、保存データと分類条件が異なる。
- 報告（未検証）: 5 | 保留 | 旧:src/runtime/task-checkpoint-host.ts:100、src/runtime/task-checkpoint-host.ts:549 | 配布:crates/awop-runner/src/runtime/lease_checkpoint.rs:190、crates/awop-runner/src/runtime/lease_stop.rs:64 | 旧版は期限切れ時に Git worker の終了を待たず停止を進め、保存後にも Git と保存内容を再検証する。配布版は blocking 観測後に所有権・期限・journal を再確認し保存を読み戻すが、保存後の Git 再観測と期限切れ時の停止・遅延 IO の全分岐の同等性は、stop と storage の呼出経路をさらに追う必要がある。

## Follow-up

- watch のシグナル終了と不正 frame の境界、通常 checkpoint の ingress・receipt 経路、lease loss の期限切れ・保存後検証を固定 SHA の全呼出元まで追加照合する。
