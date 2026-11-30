# test-audit-protocol-batch-009 実行Summary

- Task: test-audit-protocol-batch-009
- Worker: slot-1
- Attempt: e62cd2a6-1e5b-4087-83f0-eb409641bbac
- Outcome: partial
- Execution Repository: protocol
- Updated At: 2026-11-20T08:45:31.910Z

## 実行結果

静的調査で78個のトップレベルtest宣言を確認した。登録を生成するループはなく、実行時も登録数は78件と推定される。一次分類はA 5、C 4、U 69、B/D/E/F 0。Uは価値が低いという意味ではなく、同一境界・故障を検出する代替の全探索と動的参照の検証が未完了であることを示す。ループ内パラメータの完全な列挙も未完了のため部分報告とする。

## 変更Path

- なし

## 検証

- 静的読取: tests/runner-protocol-contract.test.ts、package.json、.github/workflows/ci.yml、関連requirements、および対象APIのテスト内参照検索: 実行なし。ファイル内全test宣言を読取。CIの実際の実行、テスト成功、baseline一致は未検証。

## Findings

- 報告（未検証）: 実行経路: package.json:64 は build、test:types の成功後に node --test --experimental-strip-types tests/*.test.ts を実行する。.github/workflows/ci.yml:3 はPRとmainへのpushで起動し、同:18のself-hosted macOS ARM64 Runner上で同:38-39がnpm testを呼ぶ。条件上対象ファイルは含まれるが、Runnerの可用性、先行step成功、実際の実行結果は未確認。実行状態と検出価値は独立・重複し得るため、CI設定に含まれることは全件実行成功を意味しない。
- 報告（未検証）: 宣言単位の記法: 以下の行番号はすべて tests/runner-protocol-contract.test.ts。各行が1登録で、括弧内の反復はその登録の内部アサーションであり別testではない。Uは他ファイルを含む完全な代替比較未完了。
- 報告（未検証）: 63 U initial-analysis claim: セッションとProject/Repository scope、null・別operation/project/repositoryの拒否、配列/Date scopeの受理と参照を検査。
- 報告（未検証）: 261 U finalizer operations: COMMIT、PUSH、DRAFT_PRの成功command/resultとfreeze。
- 報告（未検証）: 277 U safe-stop: PUSHのSNAPSHOT_MISMATCHとoperationを維持。
- 報告（未検証）: 301 U finalizer invalid command: v1、MERGE、余分なshellCommand/credential、識別子とbranchの不正を拒否。
- 報告（未検証）: 317 A result binding: PUSH resultのproject、repository、task、snapshot、digest、operationId、operation、commitを変え拒否。parseRunnerFinalizerResultForCommandの他の呼出しは同ファイル:264,278にあり、この不一致群は検査していない。要件 requirements/04-workflow.md:190 は検証済み変更との一致を要求するが、このテスト自体はwire bindingのみを検証する。
- 報告（未検証）: 345 U public runner entrypoint: DRAFT_PRのbase branch、commit、URLとresult serialization。
- 報告（未検証）: 372 U PR URL: HTTP、認証情報、番号違い、query、fragment、issues、末尾slash、非URL、undefinedを拒否。
- 報告（未検証）: 439 U v1/v2 boundary: v1 command、v1 result、v1 deliveryの各拒否。
- 報告（未検証）: 464 A claim session: sessionId、runnerId、restoreGenerationのrequest/response不一致、旧version、余分なfieldを拒否。claim responseの他の呼出し:503はEMPTY/PAUSEDの契約で、session不一致の検査ではない。
- 報告（未検証）: 503 A claim outcomes: EMPTY、PAUSED、既知reason受理と未知reason拒否。claim responseの他のテスト:464はCLAIMEDとsession bindingで、同じstatus境界を検出しない。
- 報告（未検証）: 535 U delivery: PUSH command/resultを受理し、session/runner/generation/version、operationId、余分なcredentialを拒否。
- 報告（未検証）: 560 U delivery responses: ACCEPTED/DUPLICATE/REJECTEDとsession、generation、resultId、operationId、reason、extraの不一致。
- 報告（未検証）: 610 U initial-analysis command: binding、scope、capabilities、base情報、freeze、serialization、secret風key不在。
- 報告（未検証）: 644 U initial-analysis results: RECEIVED、DUPLICATE、SAFE_STOPPED、既存Mapの3 snapshot fieldとserialization。
- 報告（未検証）: 705 U initial-analysis replay: 同一payload replay、別binding new、commit/binding変更拒否。Map version、root version、digestの各変更で比較とresult bindingを拒否。
- 報告（未検証）: 768 U initial-analysis invalid inputs: version、未知field、kind、binding/ID、capabilities、Map snapshot、expiry、localPathとresultのscope/binding/snapshot/reasonを拒否。
- 報告（未検証）: 866 U conversation primitives: text x、改行、64000文字は許容、null/空/前後空白/NUL/64001は拒否。revision 0/2147483647は許容、文字列/負数/小数/安全整数超過/上限超過は拒否。
- 報告（未検証）: 881 U payload primitive classification: REQUEST_ANSWER、TASK_CONTRACT_APPROVAL、INITIAL_TASK_PLAN、PLAN_REVISION_RESULT、TASK_RESULT、PLAN_REVISION_REQUEST、SPECIFICATION_INTENT_QUESTION、SPECIFICATION_INTENT_ANSWER各fieldの不正値をcommand/resultで拒否しINVALID_FORMATを確認。approval digest不正も確認。
- 報告（未検証）: 911 U task IDs: null、数値、不正ID、疎配列、513件、extra、prototype変更を拒否。getterによる先頭不正時の短絡と、INITIAL_TASK_PLAN/PLAN_REVISION_RESULTでの読取順、freeze、512件受理を併せて検査。
- 報告（未検証）: 940 C primitive read order: REQUEST_MESSAGEとINITIAL_TASK_PLANで不正fieldの後のProxy getterを読まないこと、および修正後getter例外を伝播することが主眼。通常のJSONで見える入力境界は:866にあり、このテスト固有の観測は内部読取順。
- 報告（未検証）: 965 U JSON text: REQUEST_MESSAGE、REQUEST_ANSWER、TASK_RESULT、PLAN_REVISION_REQUEST、SPECIFICATION_INTENT_QUESTION、SPECIFICATION_INTENT_ANSWERの文字列とresult/delivery拒否。choices長1024/1025、NULも検査。
- 報告（未検証）: 999 C choice getter order: 最初の空choiceが不正なら次のProxy getterに到達しないという内部走査順。通常の空choice拒否は:1013にもある。
- 報告（未検証）: 1013 U payload/choices: null、extra、accessor、空/33件/sparse/extra/prototype不正/空文字/数値choiceの拒否、32件許容、getter/descriptor例外。
- 報告（未検証）: 1044 U result/intake: 不正textと不正intake decisionでINVALID_FORMAT、parserのエラー形状を検査。
- 報告（未検証）: 1073 U result classifications: extra、kind、status、operation、reason、operationId不一致とdescriptor例外のvalidator/parser挙動。
- 報告（未検証）: 1105 U malformed command: null、extra、version、kind、payload等を先に拒否し、result未読とdescriptor例外を確認。
- 報告（未検証）: 1188 U request-only capability: message、answer、impact、contract-bound message、contract必須approval、ID/number片欠けの7行について受否とoperation読取回数。変化・例外を投げるProxyも検査。
- 報告（未検証）: 1252 U specification decisions: approved without Map、absent/draft/rejected Contract、stale/unknown Map、別target、同desired stateの8条件×SPECIFICATION_CHANGE/INDEPENDENT_CONFLICTの受否。
- 報告（未検証）: 1294 U specification review: INTENT_UNKNOWN、SPECIFICATION_CHANGE、INDEPENDENT_CONFLICTのproposal/evidence/basisの優先順位、draft Contract可否、例外伝播。内部順序と意味的な判定が混在。
- 報告（未検証）: 1349 U specification evidence: 不正factsのINVALID_FORMAT/parse拒否とproposal/basis未読。
- 報告（未検証）: 1369 U specification codes: facts/basisそれぞれで有効code、空/小文字/129文字/ピリオド/数値/不正code、後続getter短絡を確認。
- 報告（未検証）: 1398 U invalid project ID: request/review両位置でparse error、validator INVALID_FORMAT、delivery INVALID_PROJECT_IDと読取順。
- 報告（未検証）: 1427 U target: 不正nodeKeyのINVALID_FORMAT、desiredState/nodeKey読取順、descriptor例外。
- 報告（未検証）: 1457 U intake authority: project、requestVersion、PLANNING actorのcontext付きcommandを拒否し、legacy contextなしPLANNINGを許容。
- 報告（未検証）: 1476 U proposal authority: Requester approval受理、duplicate、別operation、REJECT、PLANNINGの拒否とread order、legacy PLANNING、getter例外。
- 報告（未検証）: 1518 U answer correlation: duplicate REQUEST_ANSWERの異なるquestionId拒否、SAFE_STOPPED受理、SPECIFICATION_INTENT_ANSWERのSUCCEEDED/DUPLICATEで別questionId許容。
- 報告（未検証）: 1534 U resolution metadata: 元commandのunresolved questionとanswer sequenceに一致する場合を許容し、foreign/異なるsequenceはcommand-bound parserで拒否。accessorを実行せず拒否。
- 報告（未検証）: 1554 U safe-stop metadata: 4 code×fieldなし/scope/repositoryAssessmentsを受理し、未知code、不許可field、message/value、undefined、別reason/status、accessorを拒否。
- 報告（未検証）: 1576 U conversation scope: WEB/REQUESTER/null contractとCLI/PLANNING/contract-bound revisionのpayloadを確認。
- 報告（未検証）: 1605 U records: null、prototype、extra、missing、accessor拒否、descriptor例外とrecord走査順。
- 報告（未検証）: 1632 U public outcomes: command、command delivery、result delivery、responseのvalidator/parser一致・freeze・Proxy例外、nested failuresとversion/generationの優先順位。
- 報告（未検証）: 1689 U delivery envelope: command/result/response各parserのsession ID境界、version、runner、prototype、extra、generation、accessorと例外・読取順。
- 報告（未検証）: 1726 U delivery nesting: command/result deliveryで外側version/generationとnested不正の優先順位、Proxy読取順。:1632と重なるがexact read sequenceや例外まで同一とは未確認。
- 報告（未検証）: 1757 U payload operations: REQUEST_ANSWER、TASK_CONTRACT_APPROVAL、INITIAL_TASK_PLAN、TASK_RESULT、PLAN_REVISION_RESULT、SPECIFICATION_INTENT_QUESTION、SPECIFICATION_INTENT_ANSWERのcommand payload operationを確認。
- 報告（未検証）: 1793 U specification review: result-only payloadをcommandで送ることを拒否。
- 報告（未検証）: 1804 U conversation replay/delivery: command/result binding、replay、result delivery、DUPLICATE response、serializationとREQUEST_MESSAGE応答text。
- 報告（未検証）: 1868 U delivery response: ACCEPTED/DUPLICATE/REJECTEDの値とserialization、ID/status/reason不正、commandとのoperationId/idempotencyKey不一致、generationとnew/reused key。
- 報告（未検証）: 1905 C delivery response getter order: Proxyで取得順の厳密な配列とfield別例外変換を固定。通常のresponse値・不正入力は:1868で検査され、固有部分は内部getter順。
- 報告（未検証）: 1932 U actor: idempotencyKey/requestId/requestVersion/entryPoint/actor/operationの不正と取得順、null・bad ID・VIEWERのresult/delivery拒否、getter例外。
- 報告（未検証）: 1977 U conversation identity: contract version ID/numberと他primitiveの不正、反復読み取り、および変化するoperation Proxy。
- 報告（未検証）: 2009 U conversation invalid identity: version、idempotencyKey、request、contract、actor、entryPoint、payload、同key変更、cross-project result、delivery extraを拒否。
- 報告（未検証）: 2050 U safe-stop: CONTRACT_VERSION_STALEの受理とsuccessful payloadを同時に持つ不正resultの拒否。
- 報告（未検証）: 2080 U specification review result: command operationとreview payload、evidence、proposal、freeze、delivery保持。
- 報告（未検証）: 2119 U identity errors: operation/project/contract/request/version不正時のresult validatorとdelivery parser分類。
- 報告（未検証）: 2140 U specification review invalid: schema/version、欠落、requestVersion不一致、余分なcredential、矛盾するMap evidenceとsecret風goalを拒否。
- 報告（未検証）: 2227 U unknown intent: stale MapのINTENT_UNKNOWNでASK_REQUESTER質問を保持。名前と異なりconflictへの変換拒否は直接assertしていない。
- 報告（未検証）: 2310 U CLI receipt/resume: RECEIVEのidentities、RESUMEのpreviousExecutionIdとCODEX/CLAUDE_CODEを確認。
- 報告（未検証）: 2334 A CLI request replay: 同一payload replay、別operation new、同operationでtask/project/binding/actionを変更した場合の拒否。:2356はRESUMEのpreviousExecutionIdを変更する別境界。
- 報告（未検証）: 2356 A CLI RESUME replay: 同一previousExecutionId replayと別previousExecutionId拒否。:2334はRECEIVEを基準にした変更であり、このRESUME固有境界の代替ではない。
- 報告（未検証）: 2371 U CLI request/result invalid: 欠落ID、version、client、actionとcommandKindの不一致、他resultKindを拒否。
- 報告（未検証）: 2391 U CLI result/notification: receipt-resultとexecution binding、worker public state/CLI content、decision WAITING、serialization、別execution拒否。
- 報告（未検証）: 2517 U CLI task read: task/actionを持たないread request、2 tasksのeligibility、freeze、request/result serialization。mutationが実際に起こらないことはparserだけでは検証しない。
- 報告（未検証）: 2552 U CLI read: CLAUDE_CODEと空task list受理。
- 報告（未検証）: 2568 U CLI read invalid: version/kind、transcript、unknown status、unsafe displayName、eligibility矛盾、unknown release condition。
- 報告（未検証）: 2628 U CLI read binding: user/project/binding/session/generation/operationの相違、別kind、requestへのtaskId追加を拒否。
- 報告（未検証）: 2649 U CLI read rejection: SESSION_STALE受理、tasks不在、内部情報風/未知reason拒否。
- 報告（未検証）: 2689 U CLI availability: CODEX AVAILABLEとCLAUDE_CODE NOT_CONFIGURED、session情報不在、serialization/freeze。
- 報告（未検証）: 2714 U CLI availability invalid: unknown client/status、session field、rawLog、credential、localPath、unknown reasonを拒否。
- 報告（未検証）: 2778 C payload/proposal read priority: version/kind、payload operation/status、proposal kind/project/requestのProxy取得順と早期拒否が主目的。意味的なproposal不正は:2873にもある。
- 報告（未検証）: 2826 U approved proposal: result-only、任意taskId、freeze、legacy approval/receipt、deliveryとserialization。
- 報告（未検証）: 2845 U proposal fences: DUPLICATE/FAILED/SAFE_STOPPED、REJECT/extra/digest変更、各scope/actor/operation/idempotency不一致、別operation placementを拒否。
- 報告（未検証）: 2873 U proposal defects: 外部evidence、unknown field、version/length制限、重複、task/依存の不正・cycle・sparse配列・accessorを拒否しINVALID_FORMAT。
- 報告（未検証）: 2909 U draft impact: serialization、元Mapに存在しない参照の拒否、差し替えMapでの許容、INVALID_REFERENCE/INVALID_FIELDとdelivery error分類。
- 報告（未検証）: 2958 U intake context: 通常command/result、legacy text、別request/operation、contextのresult混入、DUPLICATEと別operationのdecisionを検査。
- 報告（未検証）: 2986 U intake question IDs: messageでquestionId拒否、answerで不一致拒否と一致許容、legacy answerの一致/不一致を検査。
- 報告（未検証）: 3030 U proposal limits: evidence/task/dependency各256件、goal/title 8192文字、ID 512文字、dependency省略を受理。テスト名のdefaultやID非生成は値を直接assertしていない。
- 報告（未検証）: 3046 U planned impact: package public entrypoint経由でimpact保持、deep freezeと元入力変更からの独立、serialization、空/undefined/null/sparse/257件/foreign project/extra/invalid enum/null state拒否、legacy欠落。
- 報告（未検証）: B/Eの推奨はなし。同一入力・観測結果・故障を検出する具体的代替の網羅的照合が未完了。Dも条件不成立を示す証拠なし。Fも互換性・動的参照の調査不足で判定しない。

## Follow-up

- 残るUについて、他のテストと実装・正式Ticketを照合し、各入力境界、観測結果、検出故障の同一性を確認する。
- 各テスト内部の全ループ・配列展開のパラメータを完全に列挙し、複合アサーションのうち保持すべき契約と内部順序依存を分離する。
- baseline 81074ac10f0502472cc7f7ffb7597814b71e4a0d と実際の作業ツリーの一致を読み取り専用のGit検査で確認する。今回の提供情報に後続変更の証拠はないが、独立したGit検証はできていない。
