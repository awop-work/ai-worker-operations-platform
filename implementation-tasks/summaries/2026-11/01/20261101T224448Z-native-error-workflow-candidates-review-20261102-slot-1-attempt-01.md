# native-error-workflow-candidates-review-20261102 実行Summary

- Task: native-error-workflow-candidates-review-20261102
- Worker: slot-1
- Attempt: 7a9d1434-490b-4d92-ba77-e8ea353fa603
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-01T22:44:48.840Z

## 実行結果

4系統を読み取り専用で調査した。例外メタデータを直接削除しても実行時の振る舞いを維持できると確認できた候補はない。Evaluator InputとValidation Commandのcodeは汎用診断で参照される。ExploreとImplementationも、発行元の識別と外側のcatchに依存するため、現時点では維持を推奨する。全呼び出し経路と必要な検証範囲の追跡は未完了であり、リポジトリ全体の網羅性は主張しない。

## 変更Path

- なし

## 検証

- shasum -a 256 <4 owner files>: 全ハッシュが指定prefixと一致。Evaluator: 50b25c34eeca8683bf309d6a1685af96a35e44fcadb827675519c1b3d17e9f99; Validation: 87a8c5f094b79427f54da98dd3307ee58dbd554a4a98727c0a3e61dde5900bfa; Explore: e18bbf78cc8ac9e5f5f9f6c3a3f816ed213ea77916bcbc6139f4afa60927259b; Implementation: bfbcc99098096c4a04dfea1ae6c42c4f76dd56aa7e26903350e8dfd7ac12bb1e
- rgによる指定scope内の定義・参照・呼び出し経路の静的調査: 実施。テスト、DB、外部接続、実装コマンドは実行していない。

## Findings

- 報告（未検証）: 共通の観察: 4ファミリーはnative Errorに固定メッセージ、code、fieldを付け、defineErrorFamilyがnameとWeakSetによる発行元識別を与える。各validatorの外側catchは自ファミリーだけを再throwし、それ以外を汎用入力エラーに変換する。単純なnew Error置換やcatch削除は、この識別と予期しない例外の安全な正規化を変える。根拠: src/shared/error-family.ts:2、各ownerのfactoryと末尾catch。
- 報告（未検証）: Evaluator Input: metadataの削除は、診断を維持する明示的な結果と呼び出し元の変更が必要。7種のcodeとfieldはsrc/control-server/workflow/evaluator-input/evaluator-input-contract.ts:30、:55、:69、:86にあり、:973で識別して再throwする。Evaluator Resultとacceptanceはそれぞれ別の安全なエラーに変換する（src/control-server/workflow/evaluator-result/evaluator-result-contract.ts:504、evaluator-result-acceptance.ts:228）。一方、production continuationは入力検証を直接呼び出し（task-workflow-production-continuation.ts:416）、task-transport.ts:229と:317-331はguardを使わずReflect.getでcodeおよびcause.codeを診断に採用する。guardの外部参照が少ないことだけを根拠にcodeを削除できない。
- 報告（未検証）: Validation Command: metadataの削除は、診断と呼び出し元の変換を維持する明示的な結果と呼び出し元の変更が必要。4種のcode、field、固定メッセージと発行元識別はsrc/control-server/workflow/validation-command/validation-command-contract.ts:26、:52、:63、:501にある。Result検証はコマンドエラーを別のcodeに変換する（validation-result/validation-result-contract.ts:317）。Acceptanceは例外のnameを詳細に渡す（validation-result-acceptance/validation-result-acceptance-input.ts:334-354）。production continuationの直接呼び出し（task-workflow-production-continuation.ts:391）とtask-transport.ts:262、:317-331の汎用code診断も維持対象。
- 報告（未検証）: Explore Worker Command: 現時点では維持。9種のcodeとfieldはsrc/control-server/workflow/explore-worker-command/explore-worker-command-contract.ts:74-145、:929-931にあり、read-only、scope、claim、execution、state historyなどの拒否を区別する。Result検証はcommand invalidに変換し（explore-worker-result/explore-worker-result-contract.ts:975-985）、normalized acceptanceはTypeError("command")に変換する（explore-result-acceptance/explore-result-acceptance-input.ts:268-277）。productionは状態遷移後にtransaction内で作成する（task-workflow-production-input.ts:260-292）。テストは発行元guardを確認する（tests/unit/awop-04-04-d0-explore-execution-result.test.ts:220）。直接native Error化に伴うすべての伝播経路とrollbackの同等性は未確認。
- 報告（未検証）: Implementation Worker Command: 現時点では維持。9種のcodeとfieldはsrc/control-server/workflow/implementation-worker-command/implementation-worker-command-contract.ts:32-121、:795-797にあり、claim、leaseの失効、runner/session、worktree、scope、identityを検証する（同:543-621、:653-778）。Result検証はcommand invalidに変換する（implementation-worker-result/implementation-worker-result-contract.ts:793-802）が、productionは直接作成し（task-workflow-production-input.ts:100-112、:300-312）、テストはfactory、guard、nameを検査する（tests/unit/awop-04-05-d0-implementation-command-contract.test.ts:193-195）。直接native Error化の全伝播先は未確認。
- 報告（未検証）: 仕様上、Exploreの完了条件とVerifier/Evaluatorの検証Snapshotの一致・再検証を維持する必要がある（ai-worker-operations-platform/requirements/04-workflow.md:122-160）。既存メッセージは各ownerのERROR_MESSAGESに固定され、fieldがある場合は「 Field: ${field}」を付加する。例外の型やメッセージを変更する提案を安全と判定するには、wire出力、認可、トランザクションと状態遷移までの追加追跡が必要。

## Follow-up

- 残る各production呼び出しと汎用例外処理を入口からtransaction境界まで追跡し、name・code・field・messageの観測先を確定する。具体的な変更候補が確定した後、対応する契約単体テスト、result acceptanceテスト、continuationとtransportの診断・rollbackテストを選定する。
