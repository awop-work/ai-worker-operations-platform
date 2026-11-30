# test-audit-cp-decision-explore-followup 実行Summary

- Task: test-audit-cp-decision-explore-followup
- Worker: slot-2
- Attempt: e82d9765-9dd5-40b5-a71f-de9f36df0403
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-20T14:38:55.203Z

## 実行結果

読み取り専用で指定HEADの2ファイル、計21登録を確認。各登録とループ内入力を列挙し、重要性と実行・検出上の制限を分離した。代替テストの網羅比較と旧契約の互換性確認は完了していないため、分類は暫定であり削除判断には使えない。テスト・ビルドは実行していない。

## 変更Path

- なし

## 検証

- 読み取りのみ：対象ファイル、HEAD参照、tsconfig、CI、test runner、正式Ticket・要件を確認: 21登録を静的に列挙。実行・ビルド・ネットワーク・変更なし。

## Findings

- 報告（未検証）: 対象HEADは .git/refs/heads/develop で 926772ffe2e8b13644de942190671860012db6c7 と確認。以下 D=tests/unit/awop-09-22-c5-d1/task-decision-answer.test.ts、X=tests/unit/awop-04-04-d0-explore-execution-result.test.ts。各ループは独立登録ではなく、先行assertion失敗で残りは未到達。Aは確認できた対象間での固有性に基づく暫定評価で、全Repository内の同等性の証明ではない。Uは同等性・重要性を未確定とする。
- 報告（未検証）: D:50 A、正常principalのdeepEqualと各例外message。ループ入力は空runnerId、空白入りownerUserId、undefined sessionId、generation -1、1.5、NaN、MAX_SAFE_INTEGER+1。認証済み主体の投影境界はD:259・273のroute境界と異なる。実認証やすべての無効値を検証しない。
- 報告（未検証）: D:78 A、正常通知をtruthy、expectedのoperationId/userId/projectId/taskId/executionId/runnerId/runnerBindingId/sessionId各不一致とclient=CLAUDE_CODEをthrow、不完全通知をnullとassert。D:96は保存済みrowとの比較で別境界。通知IDの変更や全通知内容の比較はこの登録では確認しない。
- 報告（未検証）: D:96 A、同一row replayのnotificationId、projectId/taskId/executionId/decisionOperationId/notificationId/userId/runnerId/runnerBindingId/runnerSessionId/restoreGeneration/client/decisionKind/choices各変更のreject message、create回数0をassert。Prisma transactionはfindFirst/createのスタブであり実DBの一意制約・並行競合・rollbackは未検証。D:78のparse比較とは対象が異なる。
- 報告（未検証）: D:129 A、mutationへのrequest/principal完全転送とACCEPTED・WAITING含む結果全体をdeepEqual。D:163 A、スタブのREJECTED/INVALID_CHOICE結果全体をdeepEqual。前者は本当に副作用がないこと、後者はDENY選択自体が保存・再開で承認されないことまでは証明しない。正式要求は implementation-tasks/09-interface-and-artifacts/tickets/AWOP-09-22-C5-D1-control-task-decision-resume.md:32-38,65-67。
- 報告（未検証）: D:192 A、模擬認証にBearer素材とrunnerId/sessionId/generationが渡り、HTTP 200とJSON status ACCEPTEDをassert。実認証・DBなし、レスポンス全体や認証失効を検証しない。D:229 A、malformed JSON構造で400、verifyRequestがthrowする場合503のみassert；呼出順・mutation未実行は検査しない。D:259 A、認証nullで401、正確なerror、answers=0をassertし、throw時とは別のfail-closed観測。
- 報告（未検証）: D:273 A、同一登録の2条件：ownerUserId空は503/errorとanswers=0、resultId空は同じ503/errorとanswers=1。後者は既にmutation呼出し後の応答失敗であり、DB rollbackを示さない。D:50のprincipal直接検査よりroute上の応答とmutation回数を追加観測。
- 報告（未検証）: D:298 A、回答済同session RESUME_READY、別sessionかつ未回答 RESUME_READY、同session未回答と非DecisionでREJECTED/SESSION_ID_REUSED。D:348 A、execution validatorの同session回答済VALIDと未回答INVALID/SESSION_ID_REUSED。別関数・入力境界なので同一の代替とは断定できない。D:348の名称に反して異なるidentityを変更して拒否させるassertionはない。
- 報告（未検証）: X:218 A/C混在：正常commandのkind/task/stage/execution/claim/target/scope/readOnly、result facts/各配列件数/writeCandidates/readOnlyとchangeSet/commit/push不在をassert（A、requirements/04-workflow.md:122-138）。Object.isFrozen(command/stateHistory/result/evidence)は外部仕様上の必須性が未確認のためC候補であり、他の重要assertionを含む登録全体の削除根拠にはならない。
- 報告（未検証）: X:255 A、taskKind IMPLEMENT、claim RELEASED、execution DONE、終点 REVIEW/REVIEWING の各commandで共通のinvalid messageによるthrowをassert。各ケースは1登録内。独立Claim/Executionは implementation-tasks/04-workflow/tickets/AWOP-04-04-D0-explore-execution-result.md:33-51。
- 報告（未検証）: X:293 A、readScope tests、execution.claimId別値、contract.projectId別値、readOnly false、writeScope指定の各command拒否。claimId別値はX:320の同じcommand入力・同じfaultと重複するが、X:293は正確なmessageもassertし、X:320はError型のみなので観測が完全同一ではない。代替Bの条件未成立。
- 報告（未検証）: X:320 A/U、taskPlan.projectId、taskContractVersion.projectId、execution.projectId、claim.projectId、execution.taskId、claim.taskId、task.taskPlanId、taskPlan.approvedContractVersionId、execution.contractVersionId、execution.claimId、execution.runnerId、execution.restoreGeneration、task.assigneeUserIdを個別変更しError型throw。identity結合それぞれA候補；execution.claimIdはX:293と重複するが前記の観測差によりU。正しい拒否理由・副作用はassertしない。
- 報告（未検証）: X:343 A/U、期待evidence不足→COMPLETION_INVALID、readScope拡大→READ_SCOPE_INVALID、prisma writeCandidate→WRITE_CANDIDATES_INVALID、文字列evidence→EVIDENCE_INVALID、旧executionId→TRACE_MISMATCH、重複evidenceId→EVIDENCE_INVALID。旧executionIdはX:389でも同じboundaryとcodeを観測するが、X:389は追加でfield undefinedをassertするため、該当入力はB候補、比較の完全性未確定につきU。
- 報告（未検証）: X:389 A、task.projectId/taskId/taskPlanId/version、execution.projectId/taskId/executionId/contractVersionId/attemptNumber/version、taskContractVersion.projectId/contractVersionId/versionNumber/contentDigestの14個を個別変更し、ok=false、TRACE_MISMATCH、field undefinedをassert。X:419は任意execution属性の別集合・field値を検査する。
- 報告（未検証）: X:419 A、claimId/runnerId/runnerSessionId/restoreGeneration/status/internalStageを全削除した入力がthrowしないこと、各々other-claim/other-runner/other-session/5/STARTING/FINALIZINGの単独追加でok=false、TRACE_MISMATCH、field executionをassert。全削除の正常値自体やDBのstale排除は未検証。
- 報告（未検証）: X:445 A、unknownsとunconfirmedItems同時指定はUNKNOWNS_INVALID、changeSet指定はINPUT_INVALID、readOnly falseはWRITE_NOT_ALLOWED。項目名どおりの事実・仮説の意味的分離は検証していない。X:465 U、facts空文字とlength accessがthrowするProxyに同一FACTS_INVALID/field factsと公開throw messageをassert；前者の入力検査と後者の例外正規化は別faultで、外部非JSON値の到達可能性は未確認。
- 報告（未検証）: X:484 U、length変動ProxyのexpectedEvidence/factsが元配列にsnapshotされること、添字accessor拒否、257件拒否と256件受理、ownKeys throwのcommand error、getOwnPropertyDescriptor throwのfacts errorをassert。map/constructorが呼ばれればthrowするProxyも使用。防御として有用だが通常のJSON transportからProxy/accessorに到達するか未確認；256/257制限の仕様根拠も未確認。Array.from生成256/257要素は登録数ではない。
- 報告（未検証）: D（実行条件、分類とは独立）：tsconfig.control-plane-tests.json:69 はflat Xをinclude。Dはflat shim tests/unit/awop-09-22-c5-d1.test.ts:1-2 のtriple-slash参照でコンパイル対象に入るが、参照はruntime importではない。出力された scoped .test.js は scripts/quality/run-compiled-tests.ts:44-61,71-85,119-125 で再帰発見される設計。CI .github/workflows/ci.yml:18-39 と package.json:43-45,51-53 はregular checkを呼び、DB gate定義による除外がなければ両対象を選択する。実際の生成物やCI実行結果は未確認。
- 報告（未検証）: 実境界比較：tests/integration/awop-09-22-c5-d1/task-decision-answer.test.ts:1522,1836 は通知→回答→明示resumeと他者・古いsession拒否を対象とするが、対象unitの全row比較・全HTTP応答と同じ故障検出とは未照合。PRのcritical DB gate列挙 .github/workflows/ci.yml:75-105 に当該integrationはない。実DB境界の実行状況をunitの価値や成功と混同しない。E・Fを裏付けるコスト測定、同等実境界、互換性証拠は確認していない。

## Follow-up

- 関連integrationおよび他の同一境界テストのassertion・CI除外一覧を個別比較し、A/UとB/Eを確定する。
- X:465,484の呼出元と公開入力の到達可能性、配列上限と凍結の正式契約を確認する。
- 旧契約・永続データ互換性を検証するまでFを付与しない。
