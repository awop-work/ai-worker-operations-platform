# native-error-workflow-evaluator-review-20261102 実行Summary

- Task: native-error-workflow-evaluator-review-20261102
- Worker: slot-2
- Attempt: 0399326f-c0a5-46b2-a819-16d5f85a76af
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-01T20:25:50.394Z

## 実行結果

4対象ファイルのハッシュは指定値と一致した。Evaluator ReplanとEvaluator Result Acceptanceのcodeは本番診断で使用されるため、メタデータを持たないErrorへの一律置換はできない。Snapshotの2 familyは追跡した本番経路ではfamily固有メタデータを使わないが、全汎用consumerの追跡は完了しておらず、置換を安全と確定できない。

## 変更Path

- なし

## 検証

- shasum -a 256 <指定された4ファイル>: 4ファイルともTASK_CONTRACT指定のSHA-256と一致。
- 読み取り専用のrg・ソース調査: 主要な生成、呼出し、catch、診断、関連テストを確認。テスト実行は契約により行っていない。

## Findings

- 報告（未検証）: 共通事実: src/shared/error-family.ts:5 は生成されたnative Errorのnameを設定し、WeakSetで発行元を識別する。4 familyはいずれもError subclassではなく、作成したErrorにcodeなどを付与している。対象familyのError自体にcauseは設定されない。生成時のname、WeakSet identity、code、fieldは別々に評価する必要がある。
- 報告（未検証）: Evaluator Replan: src/control-server/workflow/evaluator-replan/evaluator-replan-contract.ts:118,191,377 は入力不正、現在のExecution／Contract不足、不一致、stale、分類不足などをcodeとfield付きでthrowする。Evaluator Result検証の元エラーはcatchしてRESULT_INVALIDに置き換える。src/control-server/workflow/task-workflow-production-continuation.ts:426 の本番EVALUATION経路から直接伝播し、task-workflow-production.ts:274のtransaction内で失敗する。runner-transport/task-transport.ts:245,252,320,325,2781 は許可リストにあるreplan codeを汎用的に読み、RESULT_WORKFLOW診断に保存する。従ってcodeを削除すると診断が変わる。tests/unit/awop-04-07-d1-replan-classification-stale.test.ts:305,374 はguardと特定codeを検証するが、これらはidentity／分類表現へのテスト依存でもある。
- 報告（未検証）: Evaluator Result Acceptance: evaluator-result/evaluator-result-acceptance.ts:76,113,222 は入力・receipt不一致、runner失敗、結果不正などをcodeと任意field付きでthrowし、入力検証、runner、結果検証の元エラーはcauseを付けずに置き換える。task-workflow-production-continuation.ts:189 は発生エラーをworkflowStepのcauseとして包む。task-transport.ts:245,325,2781 は外側のworkflow codeとcauseの許可済みcodeを診断するため、Acceptanceのcodeを削除するとcauseCodeがUNCLASSIFIEDになる。tests/unit/awop-04-07-d0-evaluator-input-result-contract.test.ts:516 とtests/unit/awop-04-08-evaluator-validation-contract-binding.test.ts:164 はguardとcodeを確認する。
- 報告（未検証）: Verification Snapshot Acceptance: verification-snapshot/verification-snapshot-acceptance.ts:31,272 は不正receiptやbinding不一致を単一codeのErrorとしてthrowし、binding検証の元エラーを破棄する。本番呼出しはtask-workflow-production-continuation.ts:462で、同transaction内のactivate前に失敗する。task-transport.ts:325の汎用診断はcodeを読むが、このfamilyのcodeは許可リストに含まれず、追跡した直接経路ではフォールバックになる。tests/integration/awop-04-06-d2-verifier-integration.test.ts:845 とtests/unit/awop-04-08-d1-validation-evaluation-impact-snapshot.test.ts:275,334 はguardやcodeを直接検証する。観察範囲では単一messageの直接Errorは候補だが、全汎用consumer未確認のため確定ではない。
- 報告（未検証）: Verification Snapshot Invalidation: verification-snapshot/verification-snapshot-invalidation-contract.ts:98,215,686 はsnapshotや現在値の不正・identity不一致をcodeと任意field付きでthrowする。verification-snapshot-finalizer-guard.ts:284,291 はfreshness評価の例外を受け、Finalizer Guard自身の発行エラー以外をそのGuardの失敗に変換する。finalizer/finalizer-commit-command-contract.ts:478 はGuardを通して操作を制限する。tests/unit/awop-04-08-d3-snapshot-invalidation-finalizer-guard.test.ts:373 は直接呼出し時のidentity mismatch codeを検証する。追跡したGuard経路では元のcode、field、name、identity、causeを使わないため直接Errorの候補だが、exportされた直接呼出しの全経路を確定できていない。
- 報告（未検証）: 提案: 現在の診断を維持するならEvaluator ReplanとEvaluator Result Acceptanceのcodeを保持する。4 familyのfieldとfamily nameは、確認した本番経路では分岐に使用されていない。identity guardは上記テストで使われるが、確認した本番経路には対象family guardの使用を見つけていない。これらを削除する場合もテストの期待値を変更し、入力検証、receiptの真正性、stale拒否、transaction rollback、Finalizerのfail-closedを維持する必要がある。
- 報告（未検証）: 要件根拠: ai-worker-operations-platform/requirements/04-workflow.md:150,160,190 はEvaluator、変更後の再検証、検証内容とCommit／Push対象の一致を要求する。エラーメタデータの簡素化はこれらの拒否条件を変更する根拠にはならない。

## Follow-up

- 残作業: srcとtests全体の汎用code・field・name・identity・cause consumer、および各exportの間接呼出しを網羅的に追跡し、Snapshot両familyとfield／name／identityの削除可否を確定する。
- 実装時には関連する拒否、診断、transaction rollback、Finalizerのテストを維持または振る舞いを検証する形に更新する。今回は指定に従いテストを実行していない。
