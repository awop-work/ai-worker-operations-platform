# port-census-replan-reservations 実行Summary

- Task: port-census-replan-reservations
- Worker: slot-3
- Attempt: 5f54fa78-fc06-41c5-938c-1f5836dc7300
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-30T13:52:08.553Z

## 実行結果

81a55d6には旧版と同じTypeScriptの予約更新と子タスク採否処理が残っている。ただし、調査範囲の通常のproduction compositionからその処理への呼び出しは確認できず、Rust側にも同じ予約更新は見つからなかった。Rust側には別のSupervisor再計画処理がある。

## 変更Path

- なし

## 検証

- git show / git grep / git ls-tree で26d9455と81a55d6の指定範囲を調査: ソースと既存テストを静的に照合。テストは実行していない。Gitは一時キャッシュ作成の警告を出したが、対象の読み取りは成功した。

## Findings

- 報告（未検証）: 観測事実: 26d9455のsrc/control-server/request/supervisor/worker-task-proposal/child-task-replan-production-composition.ts:363-435では、再承認が必要と判定された後、Serializable transaction内でpending状態と親の権威ある状態を再確認し、予約と再承認Requestを作る。同:411-425のupdateManyはprojectIdとproposalIdが一致し、statusがRESERVED、reapprovalStatusがnullの行に対し、pendingPayload、reapprovalRequestId、reapprovalContractVersionId、reapprovalStatus=OPEN、updatedAtを設定し、versionを1増やす。更新件数が1でなければ例外でtransactionを巻き戻し、staleとして拒否する。
- 報告（未検証）: 観測事実: 旧版の呼び出しはrequester-runner-supervisor.tsのacceptWorkerTaskProposalからworker-task-proposal-production-composition.ts:433-441を経てchildTaskReplan.submitに至る。後者はchildTaskReplan設定がない場合、UNAVAILABLEとして拒否する。
- 報告（未検証）: 観測事実: 81a55d6にも同じchild-task-replan-production-composition.ts:411-425の更新が残り、同:490-527は予約完了のtransaction内でpersistChildReplanを呼び、承認済みの場合はTask Planを結び付け、成功後にACCEPTEDを返す。したがって、コードと明示的に構成した呼び出しは存在する。
- 報告（未検証）: 観測事実: 81a55d6のsrc/control-server/request/request-production-composition.ts:640-642はSupervisorにauthorizationだけを渡し、workerTaskProposal構成を渡していない。requester-runner-supervisor.ts:184-195では構成がなければ予約UNAVAILABLEとして拒否する。指定範囲の検索ではacceptWorkerTaskProposalの実際の呼び出しは既存テストに見られ、通常の製品入口からこの更新または採否処理への呼び出しは確認できなかった。
- 報告（未検証）: 観測事実: 81a55d6のRustではrunner_workflow_task_proposal.rs:99-138がCHILD_TASK_REPLANの入力を検証・正規化する。runner_workflow_explore_continuation.rs:338-365はWorker提案をSupervisor commandへ送り、runner_workflow_replan.rs:138-187はSupervisorのREPLAN結果に応じ再実行、探索子タスク作成、または待機を行う。これらは提案予約のOPEN更新や提案された子タスクの採否そのものではない。Rustのworker_task_proposal_reservations参照はclaim_reservation.rs:373-383の読み取りとproject_deletion.rs:434の削除対象指定で、同等の書き込みは確認できなかった。
- 報告（未検証）: 観測事実: 81a55d6のprisma/migrations/00000000000037_awop_07_10_child_replan_reapproval/migration.sql:3-14は再承認用4列、制約、indexを追加する。指定範囲で予約に同じ更新を行うDB triggerは確認できなかった。別表の同等更新についても、上記Rust再計画経路を含む調査では確認できなかった。
- 報告（未検証）: 既存テスト: 81a55d6のtests/integration/awop-07-10-production/child-task-replan.test.ts:1003-1044は、childTaskReplanを明示設定したSupervisorのacceptWorkerTaskProposalを呼び、WAITING、RESERVED/OPEN、Requester承認後の再呼び出し、ACCEPTEDとCOMMITTEDを検証する。同:1051-1072は予約がstaleになった場合の拒否、同:1097-1113はRequester拒否を検証する。DB設定がない場合はskipされるため、今回これらの実行成功は主張できない。
- 報告（未検証）: 補助確認: 再承認時のsrc/control-server/request/reapproval.ts:295-314は既存のpending Contract Versionを再利用するか新Versionを追加し、Request状態を更新する。既存Contract Versionの書き換えとは区別される。別経路のrequest-intake-result-ingress.ts:452-460にはimpactAnalysisの更新があり、Rustのrequest_contract_version_write.rs:27-30にはVersionのINSERTがある。

## Follow-up

- 配布環境で実際に起動するentrypointや構成が指定範囲外にある場合、その範囲を追加してSupervisorへの接続を確認する。
