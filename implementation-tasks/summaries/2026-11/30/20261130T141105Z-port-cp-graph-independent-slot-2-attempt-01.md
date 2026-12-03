# port-cp-graph-independent 実行Summary

- Task: port-cp-graph-independent
- Worker: slot-2
- Attempt: 66cf788a-f928-49b6-8b22-3016a650dd29
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-30T14:11:05.861Z

## 実行結果

指定された6領域の旧版公開操作と利用・試験、およびRust側の関連実装を読み取り専用で照合した。関連実装は確認できたが、全操作についてHTTP入口からDB更新までの接続と同等性を検証できていないため、全数照合は未完了。

## 変更Path

- なし

## 検証

- git ls-tree、git grep、git show（指定コミットのsrc、tests、crates/awop-control-plane）: ソースと既存試験を静的に確認。テストは実行していない。Gitは一時キャッシュを作成できない警告を出したが、参照したコマンドは内容を返した。

## Findings

- 報告（未検証）: map-node-lifecycle: 旧版はidentity continuity、状態遷移、TaskImpact参照の3検証関数を公開する（26d9455:src/control-server/analysis/map-node-lifecycle.ts:235、:273、:315）。PROPOSED→ACTIVEにはremote integrationを要求し、RETIRED/MERGEDからの復帰を禁止する（同:265、:290）。identityと遷移の検証はrename/merge/splitライブラリから呼ばれる（26d9455:src/control-server/analysis/map-node-rename-merge-split.ts:299、:334、:371）。Task参照検証の呼出元は指定したsrc/testsの検索では見つからなかった。これらの関数自体はHTTP入口ではない。Rustにはrenameを含むgraph更新と公開時のproof検証がある（81a55d6:crates/awop-control-plane/src/map_incremental_graph.rs:124、map_incremental_application_proof.rs:86）。3検証関数の全条件、特にMERGED状態とTask参照について同等性は未判定。
- 報告（未検証）: task-impact-workflow: 旧版はverify、invalidate、baselineを公開し、それぞれrepositoryへ委譲する（26d9455:src/control-server/analysis/task-impact-workflow.ts:165、:180、:195）。baselineはincremental consistencyで実利用され（26d9455:src/control-server/analysis/incremental-consistency.ts:925）、3操作はDB integration試験で直接呼ばれる（26d9455:tests/integration/awop-08-06-verified-impact-workflow.test.ts:220、:280、:325）。関数自体はHTTP入口ではない。Rustはworkflow reviewでVERIFIEDを書き込み、条件変化時に無効化し、map公開時にBASELINEへ進める（81a55d6:crates/awop-control-plane/src/runner_workflow_impact_review.rs:203、runner_workflow_impact_invalidation.rs:56、map_incremental_application_write.rs:118）。関連する代替はあるが、旧公開関数の入力・エラー・競合条件すべての同等性は未検証。
- 報告（未検証）: task-contract-repository: 旧版Portはcreate/readを公開し（26d9455:src/control-server/persistence/task-contract-repository.ts:86）、Prisma repositoryの直接利用はintegration試験で確認できる（26d9455:tests/integration/awop-03-04-task-contract-scope-evidence.test.ts:469）。指定範囲の検索ではfactoryの実運用呼出元は確認できず、HTTP入口とは区別すべきである。RustにはRequestのcontract version書込みがある（81a55d6:crates/awop-control-plane/src/request_contract_version_write.rs:21）が、旧Task Contractのcreate/readに対応するとまでは確認できていない。対象テーブルとscope/evidence境界の比較が必要。
- 報告（未検証）: task-plan-repository-contract: 旧Portはplanとtaskの作成・読取、最新revision読取、依存graph比較を公開し、複数の同義メソッドを含む（26d9455:src/control-server/persistence/task-plan-repository-contract.ts:39）。request制御とproduction compositionがこのPortを参照する（26d9455:src/control-server/request/request-plan-control.ts:40、request-production-composition.ts:65）。Rustには初期plan/group/taskの書込み、既存graph照合、plan読取がある（81a55d6:crates/awop-control-plane/src/request_initial_plan_store.rs:20、:79、request_plan_read.rs:212）。旧各操作との対応およびHTTP経路の全数は未判定。
- 報告（未検証）: workflow-evidence-repository: 旧PortはRECONCILIATION/SERVER/CONFIRMED evidenceのcreateを公開し（26d9455:src/control-server/persistence/workflow-evidence-repository.ts:16、:55）、integration confirmation workflowがDONE条件不足のsummaryとdigestを作り利用する（26d9455:src/control-server/workflow/integration-confirmation-evidence-workflow.ts:193、:217）。指定範囲でこのworkflow factoryの外部呼出元は確認できておらず、HTTP到達性は未確認。Rustにはworkflow command evidenceの保存があるが、kindはOTHERであり（81a55d6:crates/awop-control-plane/src/receipt_workflow_start.rs:277）、これだけでは旧RECONCILIATION evidenceの代替とは判定できない。
- 報告（未検証）: child-task-receipt-transaction: 旧版はTaskGroupの複数child受領を公開し、durable経路ではSerializable transaction、競合retry、拒否されたchildを分離するsavepointを使う（26d9455:src/control-server/task-assignment/task-group/child-task-receipt-transaction.ts:699、:718、:733）。unitとintegration試験から直接呼ばれる（26d9455:tests/unit/awop-06-04-child-task-receipt-transaction.test.ts:569、tests/integration/awop-06-04-child-task-receipt-transaction.test.ts:1140）。指定範囲の検索では実運用呼出元は確認できず、HTTP入口と同一視できない。Rustのrunner受領はTaskGroupがREADYかを確認する単一Task処理を持つ（81a55d6:crates/awop-control-plane/src/runner_task_receipt.rs:232、:288）。複数childの一括受領、savepoint、競合retryの代替は確認できていない。

## Follow-up

- 各旧公開操作の入力制約、失敗条件、DB mutation、既存試験のケースを列挙し、Rust側の入口からtransactionまで対応付けて全数照合する。
- 特にTask Contractの保存対象、RECONCILIATION evidence、TaskGroup複数child受領、MapNodeのMERGEDおよびTask参照検証について、代替の有無を追加確認する。
