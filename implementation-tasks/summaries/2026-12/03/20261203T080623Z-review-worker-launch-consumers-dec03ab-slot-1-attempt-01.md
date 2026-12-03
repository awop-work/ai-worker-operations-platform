# review-worker-launch-consumers-dec03ab 実行Summary

- Task: review-worker-launch-consumers-dec03ab
- Worker: slot-1
- Attempt: 12c267df-e82f-4ff0-be9e-a36ff9549534
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-03T08:06:23.582Z

## 実行結果

固定版の旧Worker起動ゲートと主要な呼出経路を調査した。旧通常compositionから提案受付ゲートへの接続は確認できず、RustにはWorker結果の提案を受けてSupervisorへ渡す別の製品経路がある。ただし、全exportの利用定数・全旧試験とRustの対応を網羅できていないため、受入条件は未達。

## 変更Path

- なし

## 検証

- git rev-parse 26d9455 81a55d6; git show / git grep on the declared control-plane paths: 指定された両コミットを確認し、固定版のソースと一部試験を読み取り専用で調査した。テストは実行していない。

## Findings

- 報告（未検証）: 観測: src/control-server/workflow/worker-launch-gate.ts の実行時exportは、18個のWORKER_LAUNCH_GATE_*_CODE、WORKER_KINDS、evaluateWorkerLaunchGate、canLaunchWorker、evaluateWorkerTaskProposal、launchWorker、createWorkerLaunchGate。型exportは実行時には存在しない。
- 報告（未検証）: 観測: evaluateWorkerLaunchGateはcanLaunchWorker、launchWorker、createWorkerLaunchGate().evaluateから間接呼出しされる。launchWorkerとcreateWorkerLaunchGateのlaunch/evaluateはtests/unit/awop-04-03-d2-worker-task-proposal-integration.test.ts:29で使用され、WORKERを起動元とした入力が拒否されLease取得・プロセス起動の副作用が0であることを検証する。指定されたsrc全体の参照検索では、これらの関数への通常製品側呼出しは確認できなかった。canLaunchWorkerの外部呼出しも確認できなかった。
- 報告（未検証）: 観測: evaluateWorkerTaskProposalはworker-task-proposal-integration-runtime.ts:196の既定評価器、およびworker-task-proposal-production-composition.ts:418の既定gateとして使われる。requester-runner-supervisor.ts:157-166,184-195は明示的にcompositionを与えた場合にacceptWorkerTaskProposalからsubmitへつなぐ。一方、通常のrequest-production-composition.ts:640-642はauthorizationのみでSupervisorを生成し、src内にacceptWorkerTaskProposalの呼出しは見つからなかった。したがって、名前にproductionを含むcompositionの存在だけでは通常入口からの到達を示せない。
- 報告（未検証）: 観測: tests/unit/awop-04-02-D2-worker-launch-restart-reconcile.test.ts:15は、ACTIVE所属、TASK_RECEIVE許可、reconciliation完了、空き枠、適格conflict、承認・有効なcontractを持つWORKERのEXPLORE提案をPROPOSEDとし、executionIdを返さないことを確認する。別projectの所属・許可、conflict欠落、空contract、および直接executionIdを指定した提案はそれぞれ拒否される。
- 報告（未検証）: 観測: Rust固定版crates/awop-control-plane/src/runner_workflow_implementation.rs:96-110,230-234とrunner_workflow_task_proposal.rs:54-139は実装WorkerのTASK_PROPOSALを形式・scope等で検査する。runner_workflow_explore_continuation.rs:286-301,338-365は結果と現行Task・Execution版およびscopeを確認し、scope gateまたはWORKER_PROPOSAL目的のSupervisor commandへ進める。これは旧の単独提案評価器と同一の入出力や判定順を実証するものではない。claim_reservation.rs:373-383に旧予約行の参照があることだけでは提案の作成経路の同等性を示せない。
- 報告（未検証）: 未解決: 18個の定数とWORKER_KINDSについて個々の直接・間接利用者、旧試験の全入力と期待値、対応するRust試験・製品入口からDB mutationまでの対応は未完了。通常運用の全機能が同等、または未接続であるとは結論できない。
- 報告（未検証）: 提案（通常経路）: 旧通常Worker結果受付から提案のSupervisor処理、Rustの結果受信・次コマンド・最終保存までを同一入力で追跡し、認可失効、世代、競合、重複および子タスク作成の結果を比較する。
- 報告（未検証）: 提案（試験専用・単独API）: 旧launchWorker、canLaunchWorker、createWorkerLaunchGate、および明示注入した提案compositionの既存試験を入力・期待値単位で整理し、Rustに直接対応するAPIがない場合は通常製品経路の不具合と混同せず、移植要否を判断する。

## Follow-up

- 全実行時定数の利用箇所と旧試験を列挙し、Rust固定版の実際のHTTP入口から保存まで、および対応試験を追加調査する。
