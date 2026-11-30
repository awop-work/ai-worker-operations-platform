# test-case-audit2-runner-workflow 実行Summary

- Task: test-case-audit2-runner-workflow
- Worker: slot-2
- Attempt: eb09f1ad-030e-4c4b-b502-3dba767ba618
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-11-18T16:42:38.915Z

## 実行結果

固定コミット 8b19f239580201c5b686fb65d7850c9439cbde6f の指定40宣言を判定した。残す36件、削除可4件。ファイルは変更していない。

## 変更Path

- なし

## 検証

- git rev-parse HEAD; 対象テスト、関連製品経路、近接テスト、要件およびCI設定の読み取り: HEADは指定コミットと一致。読み取り専用で確認し、テストは実行していない。
- CASE|tests/unit/awop-04-13-runner-workflow.test.ts|19|削除可|構造化workflowの保存漏れで再送時の証拠が失われるが、410のValidationとEvaluationの両ケースが保存・再読込後のworkflow全体を比較する|tests/unit/awop-04-13-runner-workflow.test.ts:410、src/execution/runner-task-ingress-durable.ts:149: 判定済み
- CASE|tests/unit/awop-04-13-runner-workflow.test.ts|43|残す|解放未確認資源の不正値や状態を受理すると安全でない実行結果を再利用する|src/execution/task-execution-contract.ts:467、src/execution/runner-task-ingress-durable.ts:309: 判定済み
- CASE|tests/unit/awop-04-13-runner-workflow.test.ts|69|残す|Journal再生時に古いContractの結果を受理すると別バージョンの証拠を採用する|src/execution/runner-task-ingress-durable.ts:330、src/runtime/task-workflow-results.ts:135: 判定済み
- CASE|tests/unit/awop-04-13-runner-workflow.test.ts|78|残す|実行前・実行後・結果読取後にSessionが失効すると旧処理や旧結果が通る|src/runtime/task-workflow-dispatch.ts:45、src/runtime/task-workflow-dispatch.ts:49、src/runtime/task-workflow-dispatch.ts:61: 判定済み
- CASE|tests/unit/awop-04-13-runner-workflow.test.ts|109|残す|各stageのprocess成功時にdomainのFAILが失われると失敗した判断を成功と誤認する|src/runtime/task-workflow-dispatch.ts:51、src/runtime/task-workflow-dispatch.ts:63: 判定済み
- CASE|tests/unit/awop-04-13-runner-workflow.test.ts|124|残す|結果出力Hostがないままprocessを起動すると証拠を回収できない実行が発生する|src/runtime/task-workflow-dispatch.ts:34: 判定済み
- CASE|tests/unit/awop-04-13-runner-workflow.test.ts|139|残す|出力欠落、古いidentity、秘密情報やローカルパスを含む結果をexit zeroだけで採用すると不正な証拠や情報漏えいにつながる|src/runtime/task-workflow-dispatch.ts:53、src/runtime/task-workflow-results.ts:14、src/runtime/task-workflow-results.ts:135: 判定済み
- CASE|tests/unit/awop-04-13-runner-workflow.test.ts|151|残す|実行後の結果読取例外を成功扱いすると証拠のない完了を通知する|src/runtime/task-workflow-dispatch.ts:53、tests/integration/awop-04-13-runner-workflow.test.ts:180: 判定済み
- CASE|tests/unit/awop-04-13-runner-workflow.test.ts|165|残す|envelopeとworkflowのidentity不一致を受け入れると別Executionや古いSessionの指示が実行される|tests/unit/awop-04-13-runner-workflow.test.ts:164、src/execution/runner-task-ingress-parsing.ts:364、requirements/13-decisions.md:34: 判定済み
- CASE|tests/unit/awop-04-13-runner-workflow.test.ts|176|残す|一致する正規commandまで拒否するとworkflowが開始できない。165の拒否ケースだけでは正常経路を保証できない|tests/unit/awop-04-13-runner-workflow.test.ts:165、tests/unit/awop-04-13-runner-workflow.test.ts:181: 判定済み
- CASE|tests/unit/awop-04-13-runner-workflow.test.ts|188|残す|Hostによる実行ファイル差替えやOS境界不在時の実行を許すと指定外の処理や隔離なしの処理が走る|src/runtime/task-workflow-dispatch.ts:42、tests/unit/awop-04-13-runner-workflow.test.ts:196: 判定済み
- CASE|tests/unit/awop-04-13-runner-workflow.test.ts|204|残す|準備後の現在性確認が例外を返すとき実行が進むと失効した指示でprocessを起動する。このテストはHuman Gate自体の承認可否を検証していない|src/runtime/task-workflow-dispatch.ts:45、requirements/07-conflict-and-gates.md:208: 判定済み
- CASE|tests/unit/awop-04-13-runner-workflow.test.ts|212|削除可|実行前と結果読取前の明示的STALE_SESSION拒否および起動・読取回数は78の該当2フェーズで同じ条件を検証する|tests/unit/awop-04-13-runner-workflow.test.ts:78、src/runtime/task-workflow-dispatch.ts:45: 判定済み
- CASE|tests/unit/awop-04-13-runner-workflow.test.ts|234|残す|Validationのdomain失敗をCLI成功として返すと利用者が失敗を見落とす一方、processの実際の完了状態は保持する必要がある|src/runtime/task-workflow-results.ts:179: 判定済み
- CASE|tests/unit/awop-04-13-runner-workflow.test.ts|241|残す|Validationの再送用aliasをcommand traceのoperationIdと混同すると指示と結果の照合が壊れる|src/runtime/task-workflow-results.ts:114、src/runtime/task-workflow-results.ts:158: 判定済み
- CASE|tests/unit/awop-04-13-runner-workflow.test.ts|256|残す|通知元とclaim、owner、Runner、Session、generationの不一致を見逃すと他の実行の通知を受理する|src/runtime/task-workflow-results.ts:256、requirements/13-decisions.md:34: 判定済み
- CASE|tests/unit/awop-04-13-runner-workflow.test.ts|301|残す|認証済みstage通知の元command情報がJournalや再読込で失われると正しいclaimへ配送できない|src/runtime/cli-task-coordinator-state.ts:320、tests/unit/awop-04-13-runner-workflow.test.ts:303: 判定済み
- CASE|tests/unit/awop-04-13-runner-workflow.test.ts|318|残す|偽造receiptや異なる実行・Sessionのstage eventが通知や待機状態を変更すると誤った利用者判断を誘発する|src/runtime/task-workflow-results.ts:203、src/runtime/cli-task-coordinator-state.ts:320: 判定済み
- CASE|tests/unit/awop-04-13-runner-workflow.test.ts|335|残す|stageのdecision回答先operationを取り違える、または回答失敗後に自動再開すると未解決の判断を飛ばす|tests/unit/awop-04-13-runner-workflow.test.ts:337、src/runtime/cli-task-coordinator.ts:538、requirements/07-conflict-and-gates.md:208: 判定済み
- CASE|tests/unit/awop-04-13-runner-workflow.test.ts|350|残す|保存済み通知を別restore generationに再生すると復元前の実行が現在の判断を汚染する|tests/unit/awop-04-13-runner-workflow.test.ts:353、requirements/13-decisions.md:34: 判定済み
- CASE|tests/unit/awop-04-13-runner-workflow.test.ts|361|残す|Task由来の引数でproviderの安全設定を無効化できると隔離境界を迂回できる|src/runtime/cli-adapters/local-cli-adapter.ts:928、src/runtime/cli-adapters/local-cli-adapter.ts:939: 判定済み
- CASE|tests/unit/awop-04-13-runner-workflow.test.ts|369|残す|読み取り専用stageでClaudeを準備・起動するとソース変更を防げない|src/runtime/task-workflow-dispatch.ts:37、src/runtime/cli-adapters/local-cli-adapter.ts:936、tests/integration/awop-04-13-runner-workflow.test.ts:355: 判定済み
- CASE|tests/unit/awop-04-13-runner-workflow.test.ts|379|残す|読み取り専用Codexのsandboxまたは固定結果出力指定が欠けるとソース保護や結果回収が壊れる|src/runtime/cli-adapters/local-cli-adapter.ts:943、src/runtime/cli-adapters/local-cli-adapter.ts:944: 判定済み
- CASE|tests/unit/awop-04-13-runner-workflow.test.ts|385|残す|ImplementationのClaude起動が拒否されたり引数が壊れたりすると許可された実装作業を開始できない|src/runtime/cli-adapters/local-cli-adapter.ts:936、src/runtime/cli-adapters/local-cli-adapter.ts:944: 判定済み
- CASE|tests/unit/awop-04-13-runner-workflow.test.ts|394|残す|旧domain result IDを受理すると別operationのValidationやEvaluation結果を再送・採用する|src/runtime/task-workflow-results.ts:110、src/runtime/task-workflow-results.ts:114: 判定済み
- CASE|tests/unit/awop-04-13-runner-workflow.test.ts|398|残す|promptからHost所有result IDや受理済みValidation参照が失われるとproviderが誤ったidentityを返す|src/runtime/cli-adapters/task-workflow-prompt.ts:10: 判定済み
- CASE|tests/unit/awop-04-13-runner-workflow.test.ts|404|残す|Validationのroot result IDと再送aliasが矛盾したまま受理されると再送の同一性が曖昧になる|src/runtime/task-workflow-results.ts:114、tests/unit/awop-04-13-runner-workflow.test.ts:430: 判定済み
- CASE|tests/unit/awop-04-13-runner-workflow.test.ts|410|残す|Hostが結果のroot identityを固定できない、または入力内の受理済みValidation参照を書き換えると再送と証拠の関連付けが壊れる|src/runtime/task-workflow-results.ts:122、src/execution/runner-task-ingress-durable.ts:330: 判定済み
- CASE|tests/unit/awop-04-13-runner-workflow.test.ts|430|残す|providerが矛盾するValidation aliasを出した際に黙って修復すると不整合を隠して結果を受理する|src/runtime/task-workflow-results.ts:122、tests/unit/awop-04-13-runner-workflow.test.ts:404: 判定済み
- CASE|tests/unit/awop-04-13-runner-workflow.test.ts|438|残す|HTTP claim後のJournal再送でtransport結果IDやdomain参照が変わると重複結果や別証拠の関連付けが発生する|tests/unit/awop-04-13-runner-workflow.test.ts:448、tests/unit/awop-04-13-runner-workflow.test.ts:457、tests/integration/awop-04-13-runner-workflow.test.ts:37: 判定済み
- CASE|tests/unit/awop-04-13-runner-workflow.test.ts|486|残す|既存bindingやUnicodeを含むTaskの派生値が変わると既存Worktreeやbranchを見失う|src/repository/task-worktree-lifecycle-support.ts:232、tests/unit/awop-04-13-runner-workflow.test.ts:480: 判定済み
- CASE|tests/unit/awop-04-13-runner-workflow.test.ts|496|残す|旧bindingのID欠落と明示的undefinedが異なるidentityを生成すると既存Worktreeを見失う。486のlegacy goldenは欠落形だけを検証する|src/repository/task-worktree-lifecycle-support.ts:220、tests/unit/awop-04-13-runner-workflow.test.ts:482: 判定済み
- CASE|tests/unit/awop-04-13-runner-workflow.test.ts|502|残す|NULを含む不正なopaque identityをWorktree導出に通すと安全な識別やGit操作が成立しない|src/repository/task-worktree-lifecycle-support.ts:232、tests/unit/awop-04-13-runner-workflow.test.ts:503: 判定済み
- CASE|tests/unit/awop-04-13-runner-workflow.test.ts|515|残す|Impact Reviewのpromptから閉じた出力形式や受理済み参照が失われると利用可能な提案を生成できない|src/runtime/cli-adapters/task-workflow-prompt.ts:15: 判定済み
- CASE|tests/unit/awop-04-13-runner-workflow.test.ts|521|残す|Supervisor出力にserver所有の結果や証明を混入させると権限境界と承認状態が曖昧になる|src/runtime/task-workflow-results.ts:98、src/runtime/cli-adapters/task-workflow-prompt.ts:16: 判定済み
- CASE|tests/unit/awop-04-13-runner-workflow.test.ts|525|残す|server所有Map identityや異なるEvaluator参照を許すと未承認のMapや別結果にImpactを結び付ける|src/runtime/task-workflow-results.ts:20、src/runtime/task-workflow-results.ts:46、src/runtime/task-workflow-results.ts:98: 判定済み
- CASE|tests/unit/awop-04-13-runner-workflow.test.ts|530|残す|Project、Task、Execution、Contract、内容や検証参照が不一致のImpact Reviewを受理すると別の変更に基づく判断を行う|src/runtime/task-workflow-results.ts:46、tests/unit/awop-04-13-runner-workflow.test.ts:531: 判定済み
- CASE|tests/unit/awop-04-13-runner-workflow.test.ts|556|削除可|通常の受信commandはJSON由来でgetterの読取回数4回は外部で観測される契約ではない。不正scope拒否は530が同じproject不一致を検証する|tests/unit/awop-04-13-runner-workflow.test.ts:532、tests/unit/awop-04-13-runner-workflow.test.ts:563、src/runtime/task-workflow-results.ts:46: 判定済み
- CASE|tests/unit/awop-04-13-runner-workflow.test.ts|570|残す|Impact ReviewのdispatchやJournalがcarrierに余分なresult IDを加える、または提案を失うとserver側の所有権と再送内容が壊れる|src/runtime/task-workflow-dispatch.ts:53、src/execution/runner-task-ingress-durable.ts:149、tests/unit/awop-04-13-runner-workflow.test.ts:577: 判定済み
- CASE|tests/unit/awop-04-13-runner-workflow.test.ts|588|削除可|不正メッセージの拒否自体は必要だが、このテストが固定するProxyのproperty descriptor読取順は通常のJSONメッセージでの製品上の結果ではない|tests/unit/awop-04-13-runner-workflow.test.ts:590、src/execution/runner-task-ingress-parsing.ts:124、src/initial-analysis/command.ts:56: 判定済み

## Findings

- 報告（未検証）: 40宣言を各1回報告した。削除可の19、212は指定の代替テストが実際に維持されることを前提とする。
- 報告（未検証）: 556と588はテストが固定するgetterやProxyの読取順・回数に製品上の必要性を確認できないため削除可と判断した。不正入力の拒否そのものを削除対象としていない。
- 報告（未検証）: CIはunitに加えてintegrationも実行する設定である。npm test単体はunitを収集する。package.json:15、package.json:22、.github/workflows/ci.yml:75、.github/workflows/ci.yml:78。

## Follow-up

- なし
