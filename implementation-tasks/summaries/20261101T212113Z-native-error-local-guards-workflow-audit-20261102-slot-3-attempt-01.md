# native-error-local-guards-workflow-audit-20261102 実行Summary

- Task: native-error-local-guards-workflow-audit-20261102
- Worker: slot-3
- Attempt: b080c23c-9e77-4bbe-9e1a-7145dedf49c1
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-01T21:21:13.124Z

## 実行結果

全28件の対象ソースのSHA256はインベントリと一致した。5件について現行の本番分類でidentityが使われることを確認した。残る23件は、生成メタデータと汎用分類から本番利用先までの追跡が未完了のため未解決とする。安全な簡素化候補は確定できなかった。

## 変更Path

- なし

## 検証

- 指定インベントリの各pathについてsrc配下のSHA256を計算して比較: 28件すべて一致。不一致・欠落なし。
- srcおよびtestsのTypeScriptファイルで各identity guardの参照を検索: 参照箇所を確認したが、全件の生成メタデータ、汎用分類、本番経路の追跡は未完了。テストは契約に従い実行していない。

## Findings

- 報告（未検証）: 共通の事実: src/shared/error-family.ts:2のdefineErrorFamilyはnative Errorを生成し、指定されたnameを設定してWeakSetに登録する。guardはコードやnameの一致ではなく発行されたオブジェクトのidentityを判定する。guardの置換は偽装されたエラーの分類を変え得る。
- 報告（未検証）: 現行分類に必要: isSupervisorRoutingError。src/control-server/request/supervisor/supervisor-routing.ts:472は発行済みエラーのcodeをREJECTED結果に渡し、それ以外をINPUT_INVALIDにする。コードだけによる判定への変更は、この区別を変え得る。
- 報告（未検証）: 現行分類に必要: isInitialAnalysisRunnerTransportError。src/control-server/runner/initial-analysis-runner-transport.ts:666は発行済みのSAFE_STOPまたはUNKNOWNを再送出し、それ以外をUNKNOWNへ変換する。tests/baseline-analysis-api/initial-analysis-runner-transport.test.ts:277,353に関連検証がある。
- 報告（未検証）: 現行分類に必要: isTaskTransportError。src/control-server/runner-transport/task-transport.ts:318は既知エラーを診断上REJECTEDに分類し、同ファイル:2752,2782,2817,2902,3397などはcodeやdiagnosticの保持をidentityで分岐する。同ファイル:326はError.causeのcodeも許可リストで分類する。tests/unit/awop-05-11-c1-task-transport.test.tsとtests/integration/awop-06-09-r4-safety-product-paths.test.tsに関連検証がある。
- 報告（未検証）: 現行分類に必要: isChildTaskReceiptTransactionError。src/control-server/task-assignment/task-group/child-task-receipt-transaction.ts:473は発行済みエラーのcodeとmessageを拒否結果に使用し、未知のエラーを固定のpersistence errorへ分類する。認可・トランザクション失敗時に未知のメッセージが結果へ漏れない境界である。関連検証はtests/unit/awop-06-04-child-task-receipt-transaction.test.ts。
- 報告（未検証）: 現行分類に必要: isChildTaskReceiptEligibilityError。src/control-server/task-assignment/task-group/child-task-receipt-transaction.ts:488は発行済みエラーからのみreasonsとcurrentAssigneeUserIdを取得する。非発行エラーを同等に扱う変更は拒否結果の内容を変え得る。
- 報告（未検証）: 未解決: isRequestApiError（src/control-server/request/request-api.ts:123,422,434）。mutation/readのエラーマッピングで再送出に使われ、codeとoptional fieldを生成するが、route側の汎用分類を含めた追跡が未完了。
- 報告（未検証）: 未解決: isSupervisorProposalContractError（src/control-server/request/supervisor/supervisor-proposal-contract.ts:123,411,1198）、isCancelAuditBoundaryError（src/control-server/task-assignment/cancel-audit-boundary.ts:49,144）、isCancelReviewStateMachineError（src/control-server/task-assignment/cancel-review-state-machine.ts:77,486）、isTaskStateContractError（src/control-server/task-assignment/task-state-contract.ts）。
- 報告（未検証）: 未解決: isControllerRestartReconciliationError（src/control-server/workflow/controller-restart-reconciliation.ts）、isDashboardCancelCleanupReadError（src/control-server/workflow/dashboard-cancel-cleanup-read.ts）、isEvaluatorInputError（src/control-server/workflow/evaluator-input/evaluator-input-contract.ts:92,974）、isEvaluatorResultError（src/control-server/workflow/evaluator-result/evaluator-result-contract.ts:119,563）、isExploreWorkerCommandError（src/control-server/workflow/explore-worker-command/explore-worker-command-contract.ts:133,930）。
- 報告（未検証）: 未解決: isFinalizerActiveExecutionReadError（src/control-server/workflow/finalizer/finalizer-active-execution-read.ts:45,999）、isFinalizerCommitResultReconcileError（src/control-server/workflow/finalizer/finalizer-commit-result-reconcile.ts:111,772）、isFinalizerPushPrResultReconcileError（src/control-server/workflow/finalizer/finalizer-push-pr-result-reconcile.ts:122,816）、isFinalizerPushPrCommandError（src/control-server/workflow/finalizer/finalizer-push-pr-sequencing-contract.ts:70,659）、isRevertRequestTerminalError（src/control-server/workflow/finalizer/revert-request-terminal.ts:70,1058,1278,1356）。
- 報告（未検証）: 未解決: isImplementationWorkerCommandError（src/control-server/workflow/implementation-worker-command/implementation-worker-command-contract.ts:109,796）、isImplementationWorkerResultError（src/control-server/workflow/implementation-worker-result/implementation-worker-result-contract.ts:106,852）、isIntegrationConfirmationEvidenceWorkflowError（src/control-server/workflow/integration-confirmation-evidence-workflow.ts:32,171）、isValidationCommandError（src/control-server/workflow/validation-command/validation-command-contract.ts:69,502）。
- 報告（未検証）: 未解決: isVerificationSnapshotBindingError（src/control-server/workflow/verification-snapshot/verification-snapshot-binding-contract.ts:118,1121）、isVerificationSnapshotContentError（src/control-server/workflow/verification-snapshot/verification-snapshot-content-contract.ts:81,449,565）、isVerificationSnapshotError（src/control-server/workflow/verification-snapshot/verification-snapshot-contract.ts:76,330,371,394,463）、isCorrelationContextValidationError（src/shared/correlation-context.ts:39,217）。
- 報告（未検証）: 未解決項目は、guardのローカル参照を確認できたものも含む。参照がローカルだけであることは、name、code、field、cause、messageまたはエラーオブジェクト自体が汎用処理に利用されない証拠にはならない。

## Follow-up

- 残る23件について各factoryのname・code・field・cause、catch後の汎用分類、production compositionと関連テストを追跡し、要件と照合する。簡素化を提案する場合は挙動を保存する最小変更と具体的な検証対象を特定する。
