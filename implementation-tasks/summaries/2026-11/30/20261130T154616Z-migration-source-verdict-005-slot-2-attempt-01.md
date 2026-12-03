# migration-source-verdict-005 実行Summary

- Task: migration-source-verdict-005
- Worker: slot-2
- Attempt: 1d37f562-18e2-4759-94f9-2ca92ec356a8
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-11-30T15:46:16.951Z

## 実行結果

固定版 84ab9b8 と f25d5bc を読み取り専用で部分照合した。Rust の Task ingress、slot、VM host には対応する処理があるが、Installed VM Task の起動設定は test-only 指定を要求し、その入力も限定される。15 ファイルの全分岐、失敗時の副作用、通常起動からの全呼出経路の照合は完了していないため、判定を保留した。

## 変更Path

- なし

## 検証

- git show / git grep / git ls-tree at 84ab9b8 and f25d5bc: 対象ソースを部分調査。旧ファイルの一括出力は途中で切り詰められたため、全責務を読了した証拠にはならない。実装・テストは実行していない。

## Findings

- 報告（未検証）: 1 | 保留 | 旧:src/execution/execution-slots-queue.ts:20、113、127、545 | 配布:crates/awop-runner/src/execution/slots.rs:25、67、85; crates/awop-runner/src/runtime/execution.rs:211、348 | 旧は重い処理を1件に制限し、Scanner receipt の世代確認と再認可を行う。Rust は重い処理1件と Scanner 1〜4件、待機後の認可再実行を実装し ingress から利用する。旧 receipt の同一性・record-independent 分岐と実際の認可呼出元の同等性には追加照合が必要。
- 報告（未検証）: 2 | 保留 | 旧:src/execution/runner-availability.ts:279 | 配布:crates/awop-runner/src/availability.rs:49; crates/awop-runner/src/availability/installed.rs | 旧は初期 PAUSED、再起動時 reset、Owner と expectedVersion の検証、version 枯渇時の失敗を実装する。配布側の同期実装を確認したが、各分岐と通常起動での接続を照合する必要がある。
- 報告（未検証）: 3 | 保留 | 旧:src/execution/runner-task-ingress-durable.ts:91、124、163、194、216、419 | 配布:crates/awop-runner/src/execution/ingress.rs:390、426 | 旧は状態変換、結果の検証・永続化、provider permission 失効結果の replay 拒否を扱う。Rust は journal の intent・context を検証し、完了結果を replay、未完了の重複を拒否する。旧形式の結果や失効 replay の各分岐は journal codec を含む追加比較が必要。
- 報告（未検証）: 4 | 保留 | 旧:src/execution/runner-task-ingress-identity.ts:16、35、59、78 | 配布:crates/awop-runner/src/execution/ingress.rs:38、390; crates/awop-runner/src/runtime/commands.rs:747 | 旧は execution と operation の identity を構築・比較する。Rust は session、generation、project、repository、task、execution と record を照合し、replay 時に intent を検証する。CANCEL と task の全比較項目および重複処理の同等性は未確認。
- 報告（未検証）: 5 | 保留 | 旧:src/execution/runner-task-ingress-parsing.ts:334、452、572、747 | 配布:crates/awop-runner/src/execution/ingress.rs:225、426; crates/awop-runner/src/runtime/execution.rs:348 | Rust は task kind、command、args、repository と workflow trace を検証する。旧の accepted command、integration confirmation、heartbeat・境界オプションの全分岐とエラー時の副作用は追加比較が必要。
- 報告（未検証）: 6 | 保留 | 旧:src/execution/runner-task-ingress.ts:110 | 配布:crates/awop-runner/src/runtime/execution.rs:348、447; crates/awop-runner/src/runtime/installed_vm_task.rs:178、465; crates/awop-runner/src/config.rs:14 | Rust の task/cancel ingress は runtime から呼ばれるが、確認した Installed VM Task は特定の repository command のみを受け、起動設定には --test-only-vm-task が必要。旧 ingress の lease loss、finalizer、再接続、結果通知の全経路と通常起動で利用可能な Task host の有無をさらに確認する必要がある。
- 報告（未検証）: 7 | 保留 | 旧:src/execution/task-execution-contract.ts:20、27、63 | 配布:crates/awop-runner/src/execution/lifecycle.rs:14、36; crates/awop-runner/src/runtime/execution.rs:64 | 旧は task kind、状態、無効化理由、OS boundary の契約を定義する。Rust に lifecycle と disabled result はあるが、全状態・理由・release evidence の意味と出力互換性は未照合。
- 報告（未検証）: 8 | 保留 | 旧:src/execution/task-execution-gate-capabilities.ts:99、108、122、192 | 配布:crates/awop-runner/src/runtime/installed_vm_task.rs:60、87、270、281 | 旧は queue、stop、resource、owner policy capability を読み取る。Rust の Installed VM Task は resource probe と session・scope を確認するが、欠落 capability の fail-closed 動作と owner policy の全条件について呼出経路の照合が必要。
- 報告（未検証）: 9 | 保留 | 旧:src/execution/task-execution-gate-preparation.ts:107、131、144、178、193、219、261 | 配布:crates/awop-runner/src/runtime/installed_vm_task.rs:60、178、411; crates/awop-runner/src/config.rs:14 | 旧は provider permission、OS boundary、availability、resource、worktree、isolation、egress の準備失敗で実行を無効化する。確認した Rust host は test-only 設定かつ限定 repository command 用であり、AI_CLI を受けない。残るゲートと失敗時副作用は個別照合が必要。
- 報告（未検証）: 10 | 保留 | 旧:src/execution/task-execution-input.ts:39、117、125、136、151 | 配布:crates/awop-runner/src/execution/ingress.rs:225; crates/awop-runner/src/runtime/installed_vm_task.rs:178 | Rust ingress は task kind、command、args を検証する一方、確認した host は特定 repository command に制限する。旧の入力全フィールドと invalid input 時の結果を照合する必要がある。
- 報告（未検証）: 11 | 保留 | 旧:src/execution/task-execution-process.ts:84、208、235、265、341、394、419 | 配布:crates/awop-runner/src/execution/vm_fixture.rs:259; crates/awop-runner/src/runtime/installed_vm_task.rs:458、465; crates/awop-runner/src/execution/lifecycle.rs:133 | 旧は OS boundary の検証、開始・結果・停止、process group と VM resource の解放証拠を扱う。Rust に fixture 実行と lifecycle 解放判定はあるが、開始失敗、停止失敗、未確認 resource の副作用と通常起動時の到達性の照合が必要。
- 報告（未検証）: 12 | 保留 | 旧:src/execution/task-execution-provider-permission-input.ts:138、175、196、245、299 | 配布:crates/awop-runner/src/execution/ingress.rs:234、262、374; crates/awop-runner/src/runtime/installed_vm_task.rs:178 | 旧は permission envelope、material、scope、policy snapshot を検証する。Rust ingress は envelope を受け digest に含めるが、確認した Installed VM Task は envelope を拒否する。別の配布 Task host に旧同等の検証・AI_CLI 実行があるか確認が必要。
- 報告（未検証）: 13 | 保留 | 旧:src/execution/task-execution-provider-permission-revocation.ts:108、131、163、191 | 配布:crates/awop-runner/src/execution/ingress.rs、crates/awop-runner/src/runtime/installed_vm_task.rs、crates/awop-runner/src/security/vm_host_protocol.rs の provider permission・revocation 検索 | 旧は実行中の permission の現行状態を読み、失効を待ち、状態 port に反映する。調査した Rust 範囲では対応する provider permission 監視・反映処理を特定できず、確認した host は envelope を拒否する。配布側全体と停止・永続状態への副作用の探索が必要。
- 報告（未検証）: 14 | 保留 | 旧:src/execution/task-execution-scope-input.ts:72、90、124 | 配布:crates/awop-runner/src/execution/ingress.rs:38; crates/awop-runner/src/runtime/installed_vm_task.rs:281、301 | 旧は project、repository、task、execution と record の一致を検証する。Rust は ingress の identity と record を照合し、host が binding を解決・認可する。省略値、余分な record 項目、拒否時の結果の同等性は未確認。
- 報告（未検証）: 15 | 保留 | 旧:src/execution/task-execution-worker-events.ts:97、152、180、213、228 | 配布:crates/awop-runner/src/security/vm_host_protocol.rs:132、164; crates/awop-runner/src/runtime/installed_vm_task.rs:465 | 旧は partial result と decision request を厳密に検証し、信頼済み sink に限定する。Rust に同種イベントの形式・機密らしい文字列の検証があるが、認証された Worker からの送信、sink の所有権、通常起動時の到達性を確認する必要がある。

## Follow-up

- 15 ファイルを切り詰めのない範囲で分割して読み、旧の全責務と失敗時の副作用を列挙したうえで、対応する Rust 関数と通常起動からの呼出元を追跡する。
- 特に test-only VM host 以外の配布 Task host、provider permission の失効監視、旧 journal result の読み戻し、Worker event の配信経路について証拠を追加し、各保留を確定する。
