# review-workflow-contract-source-closure-dec02 実行Summary

- Task: review-workflow-contract-source-closure-dec02
- Worker: slot-2
- Attempt: d3d89dcf-7312-48df-b4f6-f777deed682c
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-02T12:31:57.881Z

## 実行結果

10ソースすべてを個別に確認したが、全値exportと独立ライブラリの対応、未比較の拒否条件まで閉じる根拠が不足するため、いずれも調査完了は保留とする。旧26d9455・Rust 81a55d6の既存比較では通常経路の具体差が確認されているが、その差が要件上の修正必須欠陥かは、対象要件・正式Ticketとの照合が不足する。値exportの完全な宣言一覧は docs/migrations/rust/2026-11-30-parity/source-units.tsv:580,583,588,591,592,622,623,638,639,642 にあり、型のみの宣言は実行時exportとして数えない。Protocol Rustの crates/awop-protocol/src/validation/mod.rs:10 はスキーマ検査を提供するが、それだけでControl Plane固有の正規化・受理処理や旧独立API全体に対応した証拠にはならない。以下は観測事実と不足点であり、同名値の存在や共通試験の成功から全体一致を推定していない。

1. evaluator-input-contract.ts：保留。版・kind・7種のエラーコードと validateEvaluatorInputOutcome／validateEvaluatorInput が入力の契約、実装・検証結果、trace、完全性を扱う。旧 :599,709、Rust通常経路 runner_workflow_validation.rs:215 と runner_workflow_evaluation.rs:75。旧 awop-04-07-d0-evaluator-input-result-contract.test.ts と既存 workflow-result-shapes.md の同一発行入力に戻る33条件では旧受理・Rust拒否。内部検証記録の復元と各エラー・独立API対応の網羅が不足。
2. evaluator-result-contract.ts：保留。版、decision・failure classification・criteria・evidenceの集合、9種のエラーコード、validateEvaluatorResultOutcome／validateEvaluatorResult／isEvaluatorResult が評価結果を検査する。旧 :536、Rust runner_workflow_evaluation.rs:75,156。旧 awop-04-07-d0-evaluator-input-result-contract.test.ts、既存 workflow-result-shapes.md の再計画2,916条件は比較済みで、添付検証記録33条件は旧のみ受理。各拒否コードと独立関数の入出力・例外の対応は未完。
3. explore-result-acceptance-contract.ts：保留。16種の受付エラー、4つの次動作、isExploreResultAcceptanceError／failExploreResultAcceptance が受付エラーの識別・生成を担う。旧 :13,47,120,124、Rust通常経路 runner_workflow_explore_continuation.rs:110 と runner_workflow_explore_done.rs:20。旧 awop-04-04-d1-explore-accept-next-action.test.ts と既存 workflow-verification.tsv では調査結果受理は両者204だが元命令は旧ACKNOWLEDGED・Rust SENT。個々の例外と外部応答、独立エラーAPI対応が不足。
4. explore-worker-command-contract.ts：保留。版・kind、validateExploreWorkerCommand、computeExploreWorkerCommandPayloadDigest、isExploreWorkerCommand が命令検査・ダイジェスト・判定を担う。旧 :611付近、Rust runner_workflow_explore_result.rs:273 は発行命令を使った結果検査であり、旧命令validatorそのものの独立対応とは限らない。旧 awop-04-04-d0-explore-execution-result.test.ts と既存 workflow-result-shapes.md の標準命令・結果比較は部分的根拠。命令生成時の全拒否条件、digestの同一入力・出力と独立API対応が不足。
5. explore-worker-result-contract.ts：保留。版・結果種別・evidence種別・14種のエラーコード・command kind、validateExploreWorkerResultOutcome／validateExploreWorkerResult が調査結果とtraceを検査する。旧 :807,911、Rust runner_workflow_explore_result.rs:151,273。旧 awop-04-04-d0-explore-execution-result.test.ts、既存 workflow-worker-trace.tsv の14同一性項目では4数値項目の小数・指数表記8条件を旧のみ受理。個別エラーと独立validatorの全条件は未照合。
6. implementation-worker-command-contract.ts：保留。版・kind・9種のエラーコード、validateImplementationWorkerCommand、同関数のcreate別名、isImplementationWorkerCommand がclaim・lease・実行・scope等を検査する。旧 :715,770,772、Rust runner_workflow_implementation.rs:292 は結果からの引継ぎ処理で直接の独立validator対応を示さない。旧 awop-04-05-d0-implementation-command-contract.test.ts と既存 source-behavior-index.tsv:622 は部分根拠。発行時の正規化、拒否コード、型ガードと独立APIの照合が不足。
7. implementation-worker-result-contract.ts：保留。版・結果種別、5種類の値判定、validate／create／isImplementationWorkerResult、computeImplementationWorkerChangeSetDigest が結果検査と変更集合のdigestを担う。旧 :99,708,771,783、Rust runner_workflow_implementation.rs:105 と runner_workflow_explore_continuation.rs:293。旧 awop-04-05-d1-implementation-result-proposals.test.ts、既存 workflow-result-shapes.md の結果3種×32条件等ではcontentIdentifierなしの停止・子タスク提案2条件をRustのみ受理し、trace数値表記にも差がある。各値判定とdigestの独立API、未比較入力が残る。
8. validation-command-contract.ts：保留。版・kind・4種のエラーコードとメッセージ、2種類のdigest関数、validateValidationCommandResult／validateValidationCommand／createValidationCommand／isValidationCommand が検証命令を構築・検査する。旧 :123,134,483,563、Rust runner_workflow_validation.rs:122 は受領結果の検査箇所であり、命令の独立validator・digestとの対応証明ではない。旧 awop-04-06-d0-validation-command-contract.test.ts の10件の成功記録は legacy-suite-results.tsv:246。256要件、例外・Proxy、失敗順序などの旧試験と同一条件のRust比較が不足。
9. validation-result-acceptance-contract.ts：保留。10種の受付エラーと isValidationResultAcceptanceError／failValidationResultAcceptance がエラー識別・生成を担う。旧 :1,81,85、Rust runner_workflow_explore_continuation.rs:293 と runner_task_workflow_replay.rs:254。旧 awop-04-06-d2-verifier-integration.test.ts、既存 workflow-verification.tsv では元の検証と不一致の結果を両HTTP入口が409拒否。他のエラー別応答、DBロールバック時点

## 変更Path

- なし

## 検証

- 読み取り専用調査: 対象ソースのexport、Rust通常経路、関連する旧試験名および既存比較記録を確認。新規テスト・実測、環境構築、外部接続、ファイル変更は行っていない。

## Findings

- なし

## Follow-up

- 対象要件・正式Ticketと各ソースの未照合条件、独立ライブラリの対応を確認し、観測された通常経路の差が修正必須か判断する。
