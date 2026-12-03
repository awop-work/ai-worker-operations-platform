# parity-fair-queue-runtime-binding 実行Summary

- Task: parity-fair-queue-runtime-binding
- Worker: slot-3
- Attempt: aba89b5e-477e-4e11-a039-f7db83f66df7
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-30T15:24:45.098Z

## 実行結果

指定版の実入口を照合した。旧版の通常Safety workerは条件付きでselectFairProjectCandidatesを呼ぶが、空のheavy候補に対する呼び出しであり、通常workerによるheavyの公平選択は確認できない。新版のfair_project_selectionは単体テストからのみ参照される。通常Safety workerのSQLは旧版のSafety復旧SQLと基本の順位付けを共有するが、対象kindとCancelの接続条件が異なる。

## 変更Path

- なし

## 検証

- git rev-parse --verify 26d9455^{commit}; git rev-parse --verify 81a55d6^{commit}: 両指定commitを確認した。
- 指定read scope内の両commitについてgit grep、git show、git ls-treeによる静的調査: 呼び出し元、workerの生成条件、選択アルゴリズムおよびSQLを確認した。テストや実行時検証は行っていない。

## Findings

- 報告（未検証）: 【観測・旧版の通常worker】26d9455のsrc/auth/server-runtime-owner.ts:646-685は、safetyQueueProcessがある場合、liveness（HEARTBEAT、LEASE_EXPIRY）、cancel（CANCEL、SAFE_STOP）、result（EXECUTION_RESULT、EXECUTION_REPORT）の3 workerを生成する。同:165-209の各tickはclaimSafetyOperationsを呼ぶ。設定はsrc/auth/server-production-runtime.ts:592-620で、productionでは必要となり、非productionでは関連設定が一つもなければ無効となる。
- 報告（未検証）: 【観測・旧版の呼び出し条件】queue-repository.ts:1280-1311のclaimSafetyOperationsはSafety候補をseed後、容量とbatch上限内でruntimeQueue.peekを呼ぶ。queue-scheduler.ts:717-730ではSafetyが存在しないときheavyScheduler.peekを経由してselectFairProjectCandidatesを呼ぶ。通常workerのqueueへのseedはSafetyのみであり（queue-safety-persistence.ts:400-484）、repositoryのenqueueHeavyOperationは拒否する（queue-repository.ts:1084-1087）。したがって3 workerとも、空き容量と残り試行がありSafetyが空になった場合に、空のheavy候補について関数へ到達する。Safetyが残るかclaim上限に達した場合には到達しない。
- 報告（未検証）: 【観測・旧版のheavy選択入口】queue-repository.ts:1089-1110のdequeueと同:1120-1200、1238-1241のdispatchNextは、selectQueueCandidateから別のheavySchedulerを呼ぶ。Safetyを先に選び、その後Projectごとのresumable WAITINGをREADYより優先し、Project間は一件ずつ回す（queue-repository-operations.ts:374-450）。dispatchNextはtransaction成功後にcursorをcommitする。指定範囲内のdispatchNext呼び出しはintegration/load testに限られ、通常workerからの接続は見つからなかった。従ってこの入口は実装・テスト上の入口であり、旧通常workerのheavy公平dispatchとして数えない。
- 報告（未検証）: 【観測・新版の関数】81a55d6のcrates/awop-control-plane/src/assignment.rs:128-179のfair_project_selectionはProject内FIFOのラウンド選択、存在・消滅したcursorからの開始、次cursorを実装する。指定範囲での呼び出しは同:226-254の単体テストのみ。旧関数はProjectをlocaleCompareで自ら整列する（26d9455:src/control-server/task-assignment/queue/queue-scheduler.ts:344-345）のに対し、新関数は呼び出し側が与える順序を使用するため、同じ順序を与える前提でのアルゴリズム対応であり、関数単体の無条件の同等性ではない。通常runtimeへの移植漏れと断定する旧通常heavy workerは確認できない。
- 報告（未検証）: 【観測・SQLの実入口と差分】旧版queue-safety-persistence.ts:287-340のSQLは現generationのPENDING/SENT SafetyをProject内created_at、sequence、command_id順に順位付けし、project_rank、created_at、project_id、sequence、command_id順で制限する。新版safety_outbox.rs:139-194も同じ順位付けを使うが、Cancel向けはCONNECTEDかつ未closeのRunner sessionを要求する。新版の実入口はmain.rs:107-110、290-302、334-339からのCancel、Result、Lease expiry workerで、各々cancel_safety_outbox.rs:173-181、runner_result_safety.rs:310-327、lease_expiry_worker.rs:227-238からSQLへ到達する。serviceでは起動し、local previewでは対応する設定で起動する。
- 報告（未検証）: 【観測・SQLの適用範囲】旧Cancel workerはCANCELとSAFE_STOP、旧Result workerはEXECUTION_RESULTとEXECUTION_REPORTを読む一方、新Cancel SQLはCANCELのみ、新Result SQLはSAFE_STOP、EXECUTION_RESULT、EXECUTION_REPORTを読む。旧LivenessにはHEARTBEATもあり、新Lease expiry SQLはLEASE_EXPIRYのみを対象とする。両SQLのProject内順位とバッチ順は対応するが、workerごとの入力集合、接続条件、処理経路まで同一とはいえない。SQLはcursor付きheavy schedulerの代替でもない。
- 報告（未検証）: 【未解決】SQLの対象集合やworker構成の変更が正式要件上許容されるかは、このtaskで指定されたread scope外の要件・ADRを照合していないため判断していない。

## Follow-up

- なし
