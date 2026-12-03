# review-worker-result-contracts-dec03p 実行Summary

- Task: review-worker-result-contracts-dec03p
- Worker: slot-2
- Attempt: a4016f8e-11bb-4624-94ae-6bc95ecd12b1
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-03T05:14:25.013Z

## 実行結果

固定版 26d9455 と 81a55d6 の呼出経路と既存試験を調査した。旧公開関数ごとの同一入力による Rust 側の結果と到達性までは確認できず、互換性の判定は未完了。

## 変更Path

- なし

## 検証

- git rev-parse 26d9455; git rev-parse 81a55d6: 両固定コミットの存在を確認。
- 固定コミットの対象ソース、呼出元、既存試験と parity 文書の読み取り: 静的調査のみ。試験は実行していない。

## Findings

- 報告（未検証）: 【観測：Worker Command】旧 validateExploreWorkerCommand は省略された commandVersion、commandKind、readOnly をそれぞれ 1、EXPLORE、true に正規化し、不正入力を共通エラーにする。computeExploreWorkerCommandPayloadDigest は正規化後の値をハッシュし、isExploreWorkerCommand は検証結果を真偽値に変換する（26d9455: src/control-server/workflow/explore-worker-command/explore-worker-command-contract.ts:611、682、692）。製品呼出元には task-workflow-production-input.ts:249 と explore-result-acceptance.ts:315 がある。旧 Implementation の createImplementationWorkerCommand は validateImplementationWorkerCommand の別名で、isImplementationWorkerCommand はその真偽値化である（implementation-worker-command-contract.ts:715、770、772）。製品生成は task-workflow-production-input.ts:267、再検証は同:105 にある。Rust の生成箇所 receipt_workflow_start.rs:202–263 は両種の 1 と種別を設定し、Explore に readOnly=true を設定する。ただし、この生成経路は旧公開関数の任意入力を直接受けるものではなく、同じ入力・出力の照合結果ではない。既存試験は旧 tests/unit/awop-04-04-d0-explore-execution-result.test.ts の「normalizes an independent read-only Explore command and structured result」「requires an Explore Task, active Claim, active Execution, and current state history」、旧 tests/unit/awop-04-05-d0-implementation-command-contract.test.ts の「normalizes a fully bound Implementation Worker Command」「requires an active Claim and a live Lease」、Rust runner_workflow_explore_result.rs:427 の ties_explore_evidence_to_the_issued_command_and_scope。具体的な拒否入力、digest、真偽値の Rust 対応と製品到達性は未確認。
- 報告（未検証）: 【観測：Validation 受付入力】旧 parseValidationResultAcceptanceInput は result／validationResult／verifierResult／workerResult の別名を受け、projectContext と結果の projectId を照合する（26d9455: src/control-server/workflow/validation-result-acceptance/validation-result-acceptance-input.ts:270–307）。直接の製品呼出元は validation-result-acceptance.ts:824。補助公開関数 dateValue は有効な Date のコピーを返し、parseCurrentExecution は実行識別子などを検証し、identifierValue は不正値に null を返す（同 input.ts:191、440、490）。Rust の runner_workflow_validation.rs:102–125 は配送された result の識別子と発行済み command を検証するが、旧受付入力全体と同一境界ではない。Rust の reports_verdict_only_from_matching_independent_observations（同:317）は ERROR を UNABLE_TO_RUN／FAIL に正規化し、矛盾する PASSED と別 contentIdentifier を拒否する。旧 tests/unit/awop-04-06-d1-validation-result-gate.test.ts には「normalizes a traceable result and passes only when every required validation passes」「rejects missing required validations and inconsistent explicit gate outcomes」がある。これらは受付入力の各公開補助関数についての同一入力比較を証明しない。

## Follow-up

- Explore では正常 Command、readOnly=false、期限切れまたは不一致の参照、digest 入力を、旧関数と Rust の生成・配送・結果受付で同じ境界に合わせて観測する。特に isExploreWorkerCommand と digest の Rust 側に直接対応する呼出点があるか確認する。
- Implementation では正常入力、空 forbiddenScope、空または範囲外 executionScope、lease 期限境界を照合する。旧 tests/unit/awop-04-13-result-continuation.test.ts:256 のケースと Rust の製品生成経路を結び、各公開関数の結果と到達性を確認する。
- Validation では result の別名衝突、receivedAt の Date、不正な currentExecution、identifier、accessor・追加キーを対象に、旧受付経路と Rust 側で受ける入力形、拒否結果、製品到達性を観測する。isRecord、hasOwn、readDataProperty、closedRecord を含む各公開関数の対応も残る。
- 既存の Runner 入力96条件と Explore 結果52条件は、それぞれ parity/task-input-layers.md:17 と parity/source-decisions-plan-and-explore.tsv:6 に記録されている。追加照合時はそれらの入力表と照合して重複を除く。
