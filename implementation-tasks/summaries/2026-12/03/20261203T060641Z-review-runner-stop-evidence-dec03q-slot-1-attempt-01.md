# review-runner-stop-evidence-dec03q 実行Summary

- Task: review-runner-stop-evidence-dec03q
- Worker: slot-1
- Attempt: b57c6fa4-d70b-4ae8-ba3d-bb58cb101fa2
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-12-03T06:06:41.271Z

## 実行結果

固定版の既存証拠から、親CLIの停止代替、旧Runnerの実プロセス試験、Rustの通常VM呼出経路を区別した。プロセス停止機構には対応する実装があるが、通常VM経路での実資源解放を新旧比較した計測は確認できず、5ファイル全体の移植差を確定するには証拠が足りない。対象5ファイルの明示的な一覧も契約にはない。

## 変更Path

- なし

## 検証

- git rev-parse 84ab9b8 f25d5bc; 固定版の対象ソースと既存試験を git show / git grep で閲覧: 両コミットを確認。実行・停止試験は新たに行っていない。作業ツリーに未コミット変更があるため、判断には固定コミットの内容を使用した。
- 既存の parity/legacy-suite-results.tsv と runner-route-wiring.md を閲覧: 旧 process-group 単体試験は成功10・失敗0・skip 0。boundary-composition は成功15・失敗13、終了コード1。該当シナリオの個別成否は集計行だけでは確定できない。

## Findings

- 報告（未検証）: 観測事実・親CLI: docs/migrations/rust/2026-11-30-parity/runner-route-wiring.md:31 は、旧 parent-cli-production-entry.test.ts の10件成功を記録する一方、226行の INTERRUPTED / SAFE_STOP は試験用関数が作る結果だと明示している。これは実プロセス停止やVM資源解放の計測ではない。
- 報告（未検証）: 観測事実・旧 process-group.ts: tests/unit/awop-05-08-process-group.test.ts:197 は実子プロセスについて SIGTERM、SAFE_STOP、子とグループの終了および子の非生存を検査し、同:227 はTERMを無視する実子に SIGKILL、両観測段階、子とグループの終了を検査する。ただし子孫観測は空の COMPLETE を返す代替であり、実子孫の網羅的な検出は示さない。同:155、176、257 は観測欠落・不完全・既知の生存PIDを RELEASE_BLOCKER とする assertion を持つ。
- 報告（未検証）: 観測事実・旧 task-execution-process.ts と task-execution.ts: 前者:393 はGuest停止を要求して解放証拠を正規化し、:419 は資源制限付きグループ停止へ委譲、:444 と:454 は子とグループを別々に待つ。後者:324、:672、:681 は起動、停止、終了待ちに接続する。tests/unit/awop-05-08-runner-boundary-composition.test.ts:1061 は実子を起動するが、:1033 と:1079 のGuest解放結果は合成値であり、:1120 の結果一致、停止呼出1回、子終了、activeTaskIds空の assertion は実Guest解放の証拠ではない。
- 報告（未検証）: 観測事実・旧 task-execution-contract.ts と task-execution-gate-capabilities.ts: 前者の親CLI試験の代替結果だけでは実資源の解放を示せない。後者に関係する資源事前検査は docs/migrations/rust/2026-11-30-parity/runner-resource-policy.md:3 で3検査の125条件が一致、境界39条件の採否も一致したと記録されるが、実行中の資源消費やVM停止後の解放は測定されていない。
- 報告（未検証）: 観測事実・Rustの正規VM経路: crates/awop-runner/src/security/vm_native_host.rs:232 は ProcessGroup::start_host を呼び、:338 は停止要求後にHostとストリームの終了を待ち、認証された結果から release を返す。runtime/installed_vm_task.rs:493 は held_resources を結果に反映し、:555 は空の held_resources と理由なしを確認してからworktreeの終了処理を進める。execution/lifecycle.rs:132 は結果の存在に加えVMの解放可能性、または非VMグループの終了確認をactive entry解放の条件にする。
- 報告（未検証）: 観測事実・停止方式の差: 旧 task-execution-process.ts:444 は子終了とグループ終了を別々に待つ。Rust process/supervisor.rs:305 はリーダー終了と他のグループ構成員の消滅を確認してから子を回収し、:410 はTERM後にKILL、子孫観測失敗時は ReleaseBlocker を返す。これは実装上の待機・所有方法の差であり、それだけでは利用者に見える停止結果の不一致を意味しない。
- 報告（未検証）: 観測事実・Rust実プロセス試験: crates/awop-runner/src/process/mod.rs:35、:53、:72、:86 はmacOS限定で通常終了、TERM無視後のKILL、観測欠落、生存PIDを検査する。これらは ProcessGroup を直接呼び、空の子孫観測を代替している。今回閲覧した既存結果では、その固定版の個別実行結果や通常VM経路の全資源解放結果を確認できなかった。
- 報告（未検証）: 未解決・旧 resource-limit-gate.ts / resource-limit-probe.ts を対象5ファイルに含める場合: 旧 gate:195 の一括実行関数は既存調査で製品からの直接呼出しが確認されず、Rust resource_probe の通常サービスからの直接呼出しも確認されていない。resource-policy.md は代替観測35条件×3検査のうち103判定一致、CPU終了結果を取得できない条件で旧が許可しRustが停止と記録するが、実プロセスでの発生頻度は未測定。

## Follow-up

- 対象の旧Runner 5ファイルの正確な一覧を提示する。現在の契約はファイル数のみを示し、列挙していない。
- 既存の固定版記録があれば、旧 task-execution.ts → task-execution-process.ts と Rust installed_vm_task.rs → vm_native_host.rs の同条件について、終了した子・グループ、認証済みGuest解放結果、held_resources、active entryまたはworktree解放の最小観測を照合する。記録がなければ未測定のままとし、新たな実機操作は本契約では行わない。
