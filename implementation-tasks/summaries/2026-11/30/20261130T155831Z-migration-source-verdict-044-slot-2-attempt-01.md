# migration-source-verdict-044 実行Summary

- Task: migration-source-verdict-044
- Worker: slot-2
- Attempt: 8c4aac60-0e87-44e6-be3a-b18219d6b5d4
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-30T15:58:31.976Z

## 実行結果

固定版 26d9455 と 81a55d6 のソースを比較し、15ファイルそれぞれの責務と配布側の候補を確認した。ただし、失敗時の副作用、全分岐、呼出元、旧データの互換性までの照合は完了していないため、各判定を保留とする。ファイルは変更していない。

## 変更Path

- なし

## 検証

- git rev-parse 26d9455 81a55d6: 固定版をそれぞれ 26d945574c212d03804845a25b5774eaf7e9a23f、81a55d666c0e65ed38a42e63d2a3379bce7da1df と確認。
- git show、git grep、git ls-tree: 指定範囲内の固定版ソースを読み取り専用で調査。テストは実行していない。

## Findings

- 報告（未検証）: 1 | 保留 | 旧:src/control-server/workflow/controller-restart-reconciliation.ts:535 | 配布:crates/awop-control-plane/src/runner_workflow_recovery.rs:135、crates/awop-control-plane/src/main.rs:319 | 旧実装は非終端Executionと予約を再照合し、失敗時は外部書込みをフェンスする。旧factoryの直接呼出しは確認した範囲では試験のみだが、フェンス評価は旧productionのworker-launch-gate.ts:507等から使われる。配布側には通常serviceで起動する保存済みWorkflow結果の回復があるものの、Execution・予約の再照合と書込みフェンスの対応は未確認。配布側の起動時照合と書込み入口の追跡が必要。
- 報告（未検証）: 2 | 保留 | 旧:src/control-server/workflow/evaluator-result/evaluator-result-acceptance.ts:191 | 配布:crates/awop-control-plane/src/runner_workflow_evaluation.rs:75、crates/awop-control-plane/src/runner_workflow_explore_continuation.rs:297 | 旧実装は受理済みValidationとの一致を確認し、Evaluatorの失敗、不正結果、非PASS、入力不一致を拒否する。旧production-continuation.ts:229から呼ばれる。配布側は結果の正規化とValidation gateを扱うが、受理済み証跡の同一性と各失敗分岐の等価性には呼出鎖と永続化の確認が必要。
- 報告（未検証）: 3 | 保留 | 旧:src/control-server/workflow/execution-management-read.ts:141 | 配布:crates/awop-control-plane/src/receipt_waiting_admission.rs:36、crates/awop-control-plane/src/runner_task_receipt.rs:415 | 旧実装はWaiting再開の競合再確認、旧・新ExecutionとLeaseの読取り、現在Execution判定、restore generationによる無効化を扱う。配布側にWaiting admissionとreceipt処理はあるが、restore前rebindと競合時のDB副作用を個別に追跡する証拠が不足している。
- 報告（未検証）: 4 | 保留 | 旧:src/control-server/workflow/execution-management.ts:82 | 配布:crates/awop-control-plane/src/runner_lease_check.rs、crates/awop-control-plane/src/receipt_waiting_admission.rs、crates/awop-control-plane/src/restore.rs | 旧実装はSerializable transactionで現在Executionを解決し、入力エラーと永続化失敗を区別する。配布側の候補ファイルは特定したが、同じ呼出入口、transaction分離、失敗時のロールバックを確認できていない。
- 報告（未検証）: 5 | 保留 | 旧:src/control-server/workflow/execution-validity.ts:324 | 配布:crates/awop-control-plane/src/runner_lease_check.rs、crates/awop-control-plane/src/receipt_waiting_admission.rs、crates/awop-control-plane/src/restore.rs | 旧実装は通常Execution、Waiting、再開条件、restore前rebindを別々に判定する。配布候補との比較では、期限切れLease、Runner Session、generation、旧・新Executionの各拒否条件と呼出元の照合が未完了。
- 報告（未検証）: 6 | 保留 | 旧:src/control-server/workflow/explore-result-acceptance/explore-result-acceptance-input.ts:804 | 配布:crates/awop-control-plane/src/runner_workflow_explore_result.rs:273 | 旧実装はExplore結果と発行Commandの入力を解析し、永続化するテキストの安全性とサイズを検査する。配布側はCommandに対する結果をvalidateし、配布continuationから利用されるが、危険文字列・境界値・旧入力形式の全分岐の照合が必要。
- 報告（未検証）: 7 | 保留 | 旧:src/control-server/workflow/explore-result-acceptance/explore-result-acceptance.ts:1472 | 配布:crates/awop-control-plane/src/runner_workflow_explore_continuation.rs:110、crates/awop-control-plane/src/runner_task_workflow_replay.rs:187 | 旧実装はCommand、現在Task・Execution、結果Scopeを照合しtransaction内で受理する。配布側にも照合、結果・Evidence保存、続行Commandがありreplayから呼ばれる。重複結果、途中失敗時の副作用、旧データのEvidence形式についてはDB mutationまでの比較が必要。
- 報告（未検証）: 8 | 保留 | 旧:src/control-server/workflow/parent-task-replan-waiting.ts:733 | 配布:crates/awop-control-plane/src/runner_workflow_replan.rs:138 | 旧実装は自己依存・循環を拒否し、dependentとcontinuable Scopeに応じて親のWaiting、子作成、予約保持を計画する。配布側はreplanの依存関係保存と状態処理を行い、explore-continuation.rs:290から呼ばれる。混在Scopeの継続、循環検査、予約保持を確認する必要がある。
- 報告（未検証）: 9 | 保留 | 旧:src/control-server/workflow/scope-expansion-proposal.ts:324 | 配布:crates/awop-control-plane/src/runner_workflow_task_proposal.rs:10、crates/awop-control-plane/src/runner_workflow_scope_gate.rs:16 | 旧実装は現在・追加Scopeの重複とContractを検証し、Human GateかRequester再承認かを分類してstop planを作る。配布側にはstop正規化とGate作成があり、explore-continuation.rs:354から呼ばれる。Contract変更フィールドと部分Scopeの分類が一致するかは未確認。
- 報告（未検証）: 10 | 保留 | 旧:src/control-server/workflow/scope-expansion-resume.ts:778 | 配布:crates/awop-control-plane/src/runner_workflow_scope_gate.rs、crates/awop-control-plane/src/receipt_waiting_admission.rs、crates/awop-control-plane/src/human_gate_decision.rs | 旧実装は承認者、Contract・Map・Conflictの版、追加予約、元Runner、異なる新Execution IDを確認し、失敗時はWaitingまたは管理者へのエスカレーションを返す。配布側の承認からcheckpoint再開までの一連の分岐と旧Gateデータをまだ追跡できていない。
- 報告（未検証）: 11 | 保留 | 旧:src/control-server/workflow/task-human-gate-done-fence.ts:4 | 配布:crates/awop-control-plane/src/runner_workflow_explore_done.rs:67、crates/awop-control-plane/src/browser_integration_confirm.rs:244 | 旧実装は同一Project・TaskのOPEN Gateをtransaction内で確認し、旧implementation-done-fact-repository.ts:639等で完了を抑止する。配布側にもOPEN Gate照会があり、Explore完了処理はexplore-continuation.rs:259から呼ばれる。Implementation完了と統合確認の両入口で同じフェンスが成立するかは未確認。
- 報告（未検証）: 12 | 保留 | 旧:src/control-server/workflow/task-workflow-continuation-process.ts:7 | 配布:crates/awop-control-plane/src/runner_workflow_recovery.rs:135、crates/awop-control-plane/src/main.rs:110 | 旧実装は即時poll後に定期pollし、重複実行を抑え、失敗後も保存済み候補を再試行し、停止時に進行中処理を待つ。配布側はservice起動時に回復workerを開始し、候補を周期的に再試行する。停止時の処理完了待ちと複数processの排他について追加確認が必要。
- 報告（未検証）: 13 | 保留 | 旧:src/control-server/workflow/task-workflow-production-continuation.ts:392 | 配布:crates/awop-control-plane/src/runner_workflow_explore_continuation.rs:110、crates/awop-control-plane/src/runner_workflow_recovery.rs:69 | 旧実装は現在の認可・状態を確認して各Workflow段階をtransaction内で続行し、保存済み候補を再開する。配布側は受理処理をreplayと回復workerから呼ぶ。全ステージ、認可失効、失敗コードと旧Evidenceの再開可否は未照合。
- 報告（未検証）: 14 | 保留 | 旧:src/control-server/workflow/task-workflow-production-input.ts:152 | 配布:crates/awop-control-plane/src/receipt_workflow_start.rs:144、crates/awop-control-plane/src/runner_task_receipt.rs:415 | 旧実装は現在のTask、Execution、Claim、Lease、Runner Session、権限とContractを確認してSTART Commandを組み立て、結果のtraceも照合する。配布側はreceipt処理からSTARTの保存を呼ぶ。各認可条件、CLI選択、traceと入力正規化の対応は未確認。
- 報告（未検証）: 15 | 保留 | 旧:src/control-server/workflow/task-workflow-production-persistence.ts:93 | 配布:crates/awop-control-plane/src/runner_task_workflow_replay.rs:93、crates/awop-control-plane/src/runner_workflow_finalizer_recovery.rs:291 | 旧実装はWorkflow Evidenceのdigestと識別子を検証し、checkpoint Commandを追加し、pending finalizerを再開する。配布側にもEvidence読取りとfinalizer回復がある。既存Evidence envelope、identity競合、checkpoint追加および失敗後の再試行を個別に比較する必要がある。

## Follow-up

- 各保留項目について、固定版の呼出入口からtransaction内のDB mutationまでを追跡し、旧データと重要な失敗分岐を含めて判定を確定する。
