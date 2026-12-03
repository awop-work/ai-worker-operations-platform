# rust-runner-background-port-audit 実行Summary

- Task: rust-runner-background-port-audit
- Worker: slot-3
- Attempt: fb088e28-2415-41c1-b226-904bcad620df
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-11-30T10:34:02.517Z

## 実行結果

指定コミットのinstalled service経路を静的に比較し、Initial Analysisのsemantic Supervisor欠落、Finalizer Resultのセッションをまたぐ再送欠落、および通常起動でのFinalizer実行host欠落を確認した。Remote Cancelと静的Initial Analysisのlane自体はRustにも接続されている。差異の全件を保証する調査ではなく、一部の復旧経路とpost-Revert確認の生成元は未確定。

## 変更Path

- なし

## 検証

- git ls-tree、git grep、git show による 84ab9b8 と f25d5bc の指定範囲の読み取り: ソースのみを照合。サービス、テスト、外部操作は実行していない。Gitは一時キャッシュ作成の警告を出したが、参照した各コマンドはソースを返した。

## Findings

- 報告（未検証）: 確認された差異 — Initial Analysisのsemantic proposal: TSはOwnerのCLI providerが設定されている場合、src/runtime/remote-cancel-production-host.ts:1250でInitial Impact Supervisorを構成し、src/initial-analysis/runner.ts:795でproposalを生成してdraftに付加する。Rustのinstalled laneはcrates/awop-runner/src/runtime/initial_analysis.rs:210でhandlerを呼び、crates/awop-runner/src/analysis/handler.rs:198およびcrates/awop-runner/src/analysis/supervisor.rs:53で静的snapshotとTypeScript graphを生成するが、proposal生成を接続していない。これは通常のTask command host欠落とは独立した差異。静的分析laneそのものはRustにも存在する。
- 報告（未検証）: 確認された差異 — Finalizer Resultの新セッションでの再送: TSはsrc/runtime/main.ts:721で接続・reconcile後、同:731、:747でpending Finalizer Resultを再送する。src/runtime/remote-cancel-production-host.ts:1472のresolverは保存されたexecutionIdとgenerationを取り出し、src/execution/runner-finalizer-ingress.ts:208はgenerationを照合して現在のsessionで配送する。Rustも同一session中はcrates/awop-runner/src/runtime/installed_finalizer.rs:258でjournalを走査して再送するが、同:45-56は記録のsessionIdが現在のsessionIdと一致しなければ除外する。このため同じrestore generationでsessionが交代した未通知の確定結果は、Rustのこのlaneから再送されない。
- 報告（未検証）: 確認された差異 — manual／automatic Finalizerの通常起動時host: TSはsrc/runtime/remote-cancel-production-host.ts:1559でinstalled Finalizerを作成し、同:1597と:1736-1778でautomatic claim loopおよびCLI Finalizer bridgeを接続する。Rustの通常serviceはcrates/awop-runner/src/main.rs:606で明示的なtest VM fixtureだけを選択し、crates/awop-runner/src/runtime.rs:676-701でhostがなければNoneを渡す。同:1146-1162ではhostがある場合だけautomatic laneのOwnedLaneを作り、同:960-994のmanual実行もtask_hostを必須とする。したがって通常起動ではFinalizerの新規claim実行とmanual実行が使えない。これは既知の通常Task host欠落の追加的な影響であり、同一session内の保存済みResult再送laneまで不存在という意味ではない。
- 報告（未検証）: 確認された構成 — Remote CancelはRustで単にunit実装されているだけではない。TSはsrc/runtime/remote-cancel-production-host.ts:1937で独立loopを構成し、src/runtime/remote-cancel-loop.ts:115-153でpending Resultと確認を送る。Rustはcrates/awop-runner/src/runtime.rs:1164-1179でinstalled laneを起動し、crates/awop-runner/src/runtime/installed_remote_cancel.rs:316-340および:355-418でpending処理、確認配送、claimを行う。これらの存在だけで完全な動作同等性を保証するものではない。
- 報告（未検証）: 既知の共通制限 — 通常のTask VM境界は両方とも明示的なtest fixtureに依存する。TSのsrc/runtime/installed-vm-task-boundary.ts:215-229とRustのcrates/awop-runner/src/runtime/installed_vm_task.rs:60-69を参照。これをRust固有のVM実行機能欠落として重複計上しない。またCREATE_REVERT_REQUESTの新規発行は両者ともgh pr revertを呼ぶ（TS: src/cancel/remote-cancel-finalizer.ts:479-485、Rust: crates/awop-runner/src/cancel/remote_git.rs:331-343）。このコマンドの実環境での可否はソース比較だけでは判断していない。
- 報告（未検証）: 未確定 — post-Revert confirmation生成: TSのsrc/cancel/post-revert-confirmation-producer.ts:60-77には検証後enqueueするproducerがあり、src/execution/runner-task-ingress.ts:775-793は注入時に呼ぶ。一方、指定されたTS src内でそのfactoryの実際の構築呼び出しは確認できなかった。Rustはcrates/awop-runner/src/runtime/revert_delivery.rs:71-75で既存outboxを配送するが新規作成しない。TS通常installed経路でのproducer注入を確認できないため、生成欠落を確定差異として数えていない。
- 報告（未検証）: 未確定 — Task全般のreconnect復旧: TSのsrc/recovery/reconnect-reconcile.ts:272-365はcheckpoint、旧実行、worktree、Git、journalを照合する。Rustのcrates/awop-runner/src/runtime.rs:299-339は自動経路でCANCELED cleanupを扱い、crates/awop-runner/src/runtime/execution.rs:105-122は空checkpointとidle journalを要求する。Rustには別途CLI recovery経路もあるため、全復旧状態について同等性または欠落を断定するには追加の限定的な経路照合が必要。

## Follow-up

- 必要なら、TS installed serviceのpost-Revert producer注入元と、RustのCLI recoveryからの継続条件を対象に追加の読み取り監査を行う。
