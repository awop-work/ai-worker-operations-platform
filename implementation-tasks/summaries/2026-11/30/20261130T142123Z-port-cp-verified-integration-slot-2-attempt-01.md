# port-cp-verified-integration 実行Summary

- Task: port-cp-verified-integration
- Worker: slot-2
- Attempt: d6a176a1-b046-41b2-b275-73617827fc37
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-30T14:21:23.300Z

## 実行結果

旧26d9455の通常HTTP経路は、DONE不足をRECONCILIATION evidenceへ保存する単独workflowに接続していない。配布81a55d6でも、確認済みIntegration Evidenceを選択し、baselineMapUpdatedが不足する同一条件では、RECONCILIATION evidenceを追加せず、確認済み事実をTaskに保存してREVIEWに留め、STATE_CHANGE auditを記録する。

## 変更Path

- なし

## 検証

- git rev-parse 26d9455 81a55d6: 両指定Commitを確認。実装と既存試験はGit上の指定版を読み取り専用で照合した。テストは実行していない。
- git grep -n 'integration-confirmation-evidence-workflow\|createIntegrationConfirmationEvidenceWorkflow' 26d9455 -- src tests: workflow自身の定義のみが一致し、srcおよびtestsにimport・呼出しは見つからなかった。

## Findings

- 報告（未検証）: 【旧単独workflow】26d9455のsrc/control-server/workflow/integration-confirmation-evidence-workflow.ts:156は、指定されたDONE条件がfalseで、doneEligibleがfalseの場合にDONE_CONDITION_MISSINGとmissingCondition等を含むsummaryをrepositoryへ渡す。src/control-server/persistence/workflow-evidence-repository.ts:16,512はそれをSERVER由来のRECONCILIATION evidenceとして保存する。一方、当該workflowの実参照は定義だけであり、通常HTTPから到達しない。
- 報告（未検証）: 【旧HTTP経路】26d9455のsrc/app/api/projects/[projectId]/tasks/[taskId]/integration-confirmation/route-implementation.ts:432,489,530はproduction依存のoperation.confirmを呼ぶ。src/auth/server-bootstrap.ts:2038からsrc/control-server/workflow/integration-confirmation-production-composition.ts:522,770を経由し、src/control-server/task-assignment/implementation-done-fact-repository.ts:687へ接続する。既存のINTEGRATION evidenceを参照し、integrationConfirmedをtrueに更新するが、不足条件用RECONCILIATION evidenceは作成しない。
- 報告（未検証）: 【同じ操作・不足条件の比較】確認済みRunner INTEGRATION evidenceを選択し、他の条件が満たされ、baselineMapUpdatedだけがfalseである場合、旧版はintegrationConfirmedをtrueにしてREVIEWを維持し、Task versionを進め、STATE_CHANGE auditを1件追加する。WAITINGからならREVIEWへの履歴も追加する。根拠は26d9455のsrc/control-server/task-assignment/implementation-done-fact-repository.ts:687,727,799とtests/integration/awop-09-05-c1-i3-implementation-fact-lifecycle-port.test.ts:346。配布版はcrates/awop-control-plane/src/http.rs:169からbrowser_integration_confirmation.rs:21,24を経てbrowser_integration_confirm.rs:223,287,302,320,348に到達し、同じTask事実、REVIEW、version、条件付きWAITING→REVIEW履歴、STATE_CHANGE auditを同一transactionで書く。この確認POST自体はevidenceを追加しない。
- 報告（未検証）: 【Evidenceの時点】配布版では確認POSTが選択するINTEGRATION evidenceは事前にRunner結果から作られる。crates/awop-control-plane/src/runner_integration_result.rs:228はCONFIRMED結果にINTEGRATION/RUNNER evidenceを挿入し、WAITING結果ではそれを作らずoperation_resultsを記録する。これはDONE条件不足のRECONCILIATION evidenceとは別である。
- 報告（未検証）: 【試験の証拠範囲】26d9455のtests/integration/awop-04-12/done-condition-fault-evidence.test.ts:166,207は各不足条件を評価するが、RECONCILIATION recordはテスト内のrecordFaultEvidenceで組み立て配列に追加している。実workflowやHTTP経由のDB保存を証明しない。配布版のcrates/awop-control-plane/src/browser_integration_confirm.rs:539にはbaselineMapUpdated=falseのfixtureがあるが、該当箇所は選択evidenceとresponseの単体検証であり、DB書き込みの実行証拠ではない。

## Follow-up

- なし
