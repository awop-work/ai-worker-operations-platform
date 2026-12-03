# parity-old-checkpoint-os-recovery 実行Summary

- Task: parity-old-checkpoint-os-recovery
- Worker: slot-3
- Attempt: ed0cfb99-c870-42a1-b3f5-9f59a10170bd
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-11-30T15:10:47.194Z

## 実行結果

指定リビジョンの通常サービスを照合した結果、既存 checkpoint からの自動 Execution 再開は旧版の標準本番構成にも存在しない。Rust は checkpoint を読み込んで受信を制限し、明示的な task resume 時に追加検証を行うが、これは自動再開とは別の操作である。

## 変更Path

- なし

## 検証

- git rev-parse 84ab9b8 f25d5bc; 指定範囲の git grep、git show: 両コミットを特定し、保存・読み込み・再開の呼び出し経路を静的に確認。テストやサービスは実行していない。Git は読み取り結果を返したが、sandbox により一時キャッシュを作成できない警告が出た。

## Findings

- 報告（未検証）: 【旧版の保存】84ab9b8 の標準本番構成は task-checkpoint.json の store と実 checkpoint host を組み立てる（src/runtime/remote-cancel-production-host.ts:1156、1177、1214）。実行中 identity と lease が一致し、lease 更新失敗または session 変更が発生し、clock・writer・factory が利用可能な場合、期限内に入力を作り保存を試み、その後停止する。保存失敗でも停止期限は延長しない（src/execution/runner-task-ingress.ts:150、161、207）。通常の STOP／CHECKPOINT command でも、source と identity の検証、journal の receiveAndRun、入力生成と保存を経て停止結果を関連付ける（同:322、src/runtime/task-checkpoint-host.ts:416）。保存は条件付きであり、すべての中断で成功する保証はない。
- 報告（未検証）: 【旧版のロードと自動再開：旧版にもない】起動時に ingress.connect の後 reconcile を実行し、checkpoint store の readOutcome または read を呼ぶ。空なら fresh state と journal の確認後に IDLE、破損等なら WAITING となる（src/runtime/main.ts:719、src/recovery/reconnect-reconcile.ts:222、250）。有効 checkpoint では identity、session の更新、既知の Git 状態、worktree、旧 Execution の停止、Git、journal、外部操作の順に確認する（同:272）。標準本番構成が渡すのは store、worktree、journal 等であり、executionStopper と localGit は渡されないため、worktree が一致しても停止確認で OLD_EXECUTION_NOT_STOPPED となる（src/runtime/remote-cancel-production-host.ts:1333、1646、src/recovery/reconnect-reconcile.ts:496）。起動時 WAITING は安全な起動結果として受理されない（src/runtime/main.ts:723）。
- 報告（未検証）: 【旧版 resume port の到達条件】注入された観測 port が上記の全条件を満たし、caller が newExecutionId を指定しない場合に限り executionResume.resume を呼ぶ。標準構成の resume は undefined を返す no-op なので、仮に先行条件を満たしても EXECUTION_ID_UNAVAILABLE となる（src/recovery/reconnect-reconcile.ts:375、700、src/runtime/remote-cancel-production-host.ts:1218）。注入 port を用いた成功テストやカスタム host の結果を、標準本番の自動再開と数えない。
- 報告（未検証）: 【Rust の保存：部分的に対応】f25d5bc の通常サービスは lease loss を installed stop handler に接続する（crates/awop-runner/src/runtime.rs:1207、runtime/lease_stop.rs:32）。所有中 Execution の停止準備に成功し、host が worktree を提供し、workflow・承認済み contract・journal・安定した Git 観測が整い、既存 checkpoint が空で期限内の場合に保存を試みる（runtime/lease_checkpoint.rs:192）。安全停止成功後のみ停止証跡を記録する（runtime/lease_stop.rs:146）。テスト専用の start は checkpoint callback が None であり、installed 経路の証拠にはならない（同:27）。旧版の通常 STOP／CHECKPOINT command に対応する同等の保存経路は、調査した Rust runtime の checkpoint 呼び出しには確認できなかった。
- 報告（未検証）: 【Rust のロードと自動再開：旧版と同様に自動再開なし】起動時 LocalState は checkpoint を読み、無効・checksum 不一致・読み込み失敗をエラーにする（crates/awop-runner/src/state/mod.rs:33、main.rs:579）。checkpoint が残る間は通常 claim の安全状態を満たさず（runtime/execution.rs:105、141）、サービスの自動経路から recovery/reconnect.rs の reconcile や Execution 割当を呼ぶ参照は確認できなかった。同 reconcile の Decision::Resume は観測と allocate_execution を受ける関数であり、関数の存在や unit test の成功だけでは本番自動再開を示さない（recovery/reconnect.rs:150、238）。
- 報告（未検証）: 【手動 RESUME：別操作】macOS の明示的 task resume は checkpoint を Recovery::read でロードする。新 session、runner・generation、旧 Execution の journal と承認 contract、一意の binding が必要で、さらに対象 task・project・client・前回 Execution、Task の WAITING または既存 intent を再照会する IN_PROGRESS、停止証跡、Git と journal の一致を確認する（runtime/task_cli.rs:244、306、runtime/recovery_session.rs:19、37、recovery/local.rs:44）。その後、保存した operation ID を使って HTTP RESUME claim を送り、認証済みの新 Execution 応答と再検証を経て checkpoint を退役する（runtime/task_cli.rs:341、374）。checkpoint がない場合の通常の手動 RECEIVE／RESUME も、この既存 checkpoint に基づく復旧とは区別する。

## Follow-up

- なし
