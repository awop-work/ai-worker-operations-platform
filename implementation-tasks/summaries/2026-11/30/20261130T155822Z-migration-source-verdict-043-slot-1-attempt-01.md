# migration-source-verdict-043 実行Summary

- Task: migration-source-verdict-043
- Worker: slot-1
- Attempt: 367194f4-87f8-4101-9ba0-e86f03bd8ae9
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-30T15:58:22.319Z

## 実行結果

固定版 26d9455 と 81a55d6 のソースを部分的に照合した。15ファイルを列挙したが、各分岐と通常起動からの呼出経路をすべて追跡できていないため、未確定の項目は保留とした。

## 変更Path

- なし

## 検証

- git cat-file、git show、git grep、git ls-tree（対象は契約記載の固定SHA）: 両コミットを確認し、旧実装と配布Rust側の関連箇所を部分調査した。テスト実行やファイル変更は行っていない。

## Findings

- 報告（未検証）: 1 | 保留 | 旧:src/control-server/persistence/task-group-dashboard-display.ts:701 | 配布:crates/awop-control-plane/src/browser_dashboard.rs:466 | 旧bindはsourceの版を照合し、古い版や同版の不一致を拒否する。配布側はbindingを読みsource版・日時を照合するが、binding作成・更新の通常経路と競合時の副作用の照合が必要。
- 報告（未検証）: 2 | 保留 | 旧:src/control-server/persistence/task-impact-workflow-mapping.ts:117 | 配布:crates/awop-control-plane/src/runner_workflow_impact_context.rs:25 | 旧はimpact digest、snapshot変換、現在状態およびintegration evidenceとの一致を検証する。配布側にimpact context読取はあるが、各変換と不一致分岐の対応には呼出元から証拠までの追跡が必要。
- 報告（未検証）: 3 | 保留 | 旧:src/control-server/persistence/task-impact-workflow-memory.ts:49 | 配布:crates/awop-control-plane/src/runner_workflow_impact_review.rs:174 | 旧はメモリ上でimpactとsnapshotをseedし、PLANNEDからVERIFIEDへの束縛等を実装する。旧呼出元を調べて試験・ライブラリ限定か確定し、配布側の状態遷移との差を確認する必要がある。
- 報告（未検証）: 4 | 保留 | 旧:src/control-server/persistence/task-impact-workflow-prisma.ts:368 | 配布:crates/awop-control-plane/src/runner_workflow_impact_review.rs:174 | 旧はtransaction内の束縛、authoritative state、remote integration evidenceおよびverified proofを扱う。配布側にはVERIFIED更新があるが、旧データ読取と証拠不一致時の分岐を照合する必要がある。
- 報告（未検証）: 5 | 保留 | 旧:src/control-server/persistence/task-impact-workflow-repository.ts:85 | 配布:crates/awop-control-plane/src/runner_workflow_impact_invalidation.rs:7 | 旧repositoryは束縛・読取をtransactionに接続し、重複や競合を分類する。配布側には変更時のimpactとsnapshotの無効化があるが、旧repository全操作、競合時の結果と呼出元を照合する必要がある。
- 報告（未検証）: 6 | 保留 | 旧:src/control-server/persistence/task-impact-workflow-state.ts:64 | 配布:crates/awop-control-plane/src/runner_workflow_impact_context.rs:25 | 旧はsnapshotから状態を構築し、project境界検証とimpact phase更新を行う。配布側で同じauthoritative stateを形成する分岐と検証失敗時の扱いの確認が必要。
- 報告（未検証）: 7 | 保留 | 旧:src/control-server/persistence/task-plan-workflow-admission.ts:48 | 配布:crates/awop-control-plane/src/request_initial_plan_store.rs:188 | 旧はREADY plan、承認contract、requester membership、restore generationを確認してimpact保存とqueue admissionを行う。配布側のenqueue_graphはrunner_conversation_delivery.rs:335から呼ばれるが、各拒否条件とtransaction rollbackを照合する必要がある。
- 報告（未検証）: 8 | 保留 | 旧:src/control-server/persistence/task-plan-workflow-impact.ts:32 | 配布:crates/awop-control-plane/src/request_initial_plan_store.rs:309 | 旧はcurrent map・repository・evidence・generationを検証しplanned impactを保存、replay時は内容一致を要求する。配布側にもevidenceとimpactの挿入があるが、replayや旧evidence分岐の一致確認が必要。
- 報告（未検証）: 9 | 保留 | 旧:src/control-server/persistence/verification-snapshot-repository.ts:1184 | 配布:crates/awop-control-plane/src/runner_workflow_verified_snapshot.rs:230 | 旧はsnapshotのcreate、read、invalidateを提供する。配布側にactivateとsnapshot挿入、runner_workflow_impact_invalidation.rs:71に無効化があるが、旧snapshotの再読取、重複・競合・失敗時の副作用を照合する必要がある。
- 報告（未検証）: 10 | 保留 | 旧:src/control-server/persistence/workflow-evidence-repository.ts:387 | 配布:crates/awop-control-plane/src/receipt_workflow_start.rs:265 | 旧はRECONCILIATION evidenceについてsummary digest、最新execution、generation等を検証する。配布側の確認箇所はOTHERのworkflow command evidenceを保存し、browser_task_receipt.rs:257等から呼ばれるため、これだけでは旧RECONCILIATION作成の対応を証明できない。同種evidenceの書込経路とidentity conflict処理の追加探索が必要。
- 報告（未検証）: 11 | 対応確認 | 旧:src/control-server/task-comments/task-comment-web-operation.ts:17 | 配布:crates/awop-control-plane/src/browser_comments.rs:145 | 旧のweb operationはrepositoryのlistとappendに委譲する薄い層。配布側はlistとappendを実装し、http.rs:167でrouteを接続する。配布側ではproject認可、appendのCSRF確認とDB書込も行う。
- 報告（未検証）: 12 | 一部欠落 | 旧:src/control-server/workflow/active-controller.ts:51 | 配布:crates/awop-control-plane/src/db.rs:187 | 両者ともserializable transaction内で同じadvisory transaction lockを取得する。旧は取得失敗時に例外を返すが、配布のtry_active_controllerはrollbackしてNoneを返す。配布ではrunner_workflow_finalizer_recovery.rs:34などが使用するため、各呼出元の競合時挙動は個別確認が必要。
- 報告（未検証）: 13 | 保留 | 旧:src/control-server/workflow/blocker-recovery.ts:587 | 配布:crates/awop-control-plane/src/runner_task_resume.rs:46 | 旧はrunner再接続、依存完了、承認反映、最新条件、approver不在を判定し、queue末尾再投入またはcheckpointからの新executionを計画する。配布側に未解決blockerのresume制限はあるが、各回復分岐と通常起動からの接続を確認する必要がある。
- 報告（未検証）: 14 | 保留 | 旧:src/control-server/workflow/bounded-dense-array.ts:2 | 配布:crates/awop-control-plane/src/runner_workflow_task_proposal.rs:95 | 旧は最大256要素、空配列可否、疎配列やaccessorを拒否する共通入力処理。配布側はJSON配列を処理するが、各利用箇所の長さ・空配列制約と、旧のJavaScript固有検査が境界上不要かを確認する必要がある。
- 報告（未検証）: 15 | 保留 | 旧:src/control-server/workflow/child-task-proposal.ts:369 | 配布:crates/awop-control-plane/src/runner_workflow_task_proposal.rs:51 | 旧はproject、親の責務・worktree、依存、contractと親scopeを検証し提案を分類する。配布側のnormalizeはrunner_workflow_implementation.rs:231から呼ばれ、project・scope・worktree形状を検証するが、親と同じ責務やworktree、contract再承認分岐を後続処理まで照合する必要がある。

## Follow-up

- 保留項目について旧コードと配布Rustの全分岐、DB mutation、通常起動からの呼出経路を固定SHAで引き続き照合する。特に旧RECONCILIATION evidence、dashboard bindingの書込、blocker回復、child proposalの後続処理を確認する。
