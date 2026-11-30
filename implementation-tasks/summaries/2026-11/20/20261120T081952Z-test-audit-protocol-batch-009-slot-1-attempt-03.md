# test-audit-protocol-batch-009 実行Summary

- Task: test-audit-protocol-batch-009
- Worker: slot-1
- Attempt: 4c36100a-8cc5-4ca8-90f8-f85101810c0c
- Outcome: partial
- Execution Repository: protocol
- Updated At: 2026-11-20T08:19:52.613Z

## 実行結果

静的に対象ファイル全体の77件のtest宣言を確認した。すべてトップレベル登録で、ループ内の入力は別のruntime testではない。Cを3件、比較に必要な代替テストの網羅的検証または混在するassertionの評価が不足するUを74件とした。A/B/D/E/Fは確定0件。全件を最終分類する受入条件は未達。テストは実行していない。以下の行番号は特記のない限りtests/runner-protocol-contract.test.tsを指す。

## 変更Path

- なし

## 検証

- 静的読取: tests/runner-protocol-contract.test.ts全3080行、package.json、.github/workflows/ci.yml、関連requirements: 完了。77件を列挙。テストやCIは実行せず、成功を主張しない。
- 対象ファイルのtest宣言検索およびファイル全体の目視確認: 77トップレベル宣言。内部の入力ループは追加登録なし。
- 他テストの限定検索: compareRunnerConversationCommands、parseRunnerFinalizerClaimResponseForRequest、parseRunnerCliTaskReadResultForRequest: 対象ファイルおよびtests/boundary-entrypoints.test.tsに参照あり。代替の同値性を確定する包括的照合は未実施。

## Findings

- 報告（未検証）: 観測: package.json:60-65のnpm testはbuildと型テストの後、node --test --experimental-strip-types tests/*.test.tsを実行し、対象を含む。.github/workflows/ci.yml:3-8,16-19,33-39はPRとmainへのpushでself-hosted macOS ARM64 runner上のnpm testを指定する。実際のCI成功、runnerの可用性、前段build成功は未確認。実行状態と検出価値は重なり得るため、CIへの登録だけでAともD以外とも断定しない。
- 報告（未検証）: 観測: ファイル全体で77宣言、通常のトップレベル登録は77 runtime cases相当。testを登録するループやデータ駆動登録はない。各test内部のループは同一runtime case内の複数assertionであり、途中の失敗で後続パラメータは実行されない。
- 報告（未検証）: 判定原則: Uは価値が低いという意味ではない。Aの必須性・独自性、Bの完全に一致する代替、Eの実境界との比較、Fの互換性を十分確認できていない。B/Eは具体的な同一境界・入力・結果・故障を検出する代替を示せないため付けない。Cもテスト全体の主たる内容に対する暫定評価で、部分的な公開例外のassertionを削除してよいとの結論ではない。
- 報告（未検証）: 要件との接点: requirements/06-task-assignment.md:29-41はCLIの明示受領、本人性と競合を要求し、requirements/04-workflow.md:176はFinalizerの権限・Snapshot検証を要求する。requirements/09-interface-and-artifacts.md:87-89,115は初期解析の重複防止とCLI結果の境界を規定する。DTO parserの検査は実際の認可や原子性の実行保証そのものではない。
- 報告（未検証）: 63 U initial-analysis claim scope: 正常claimの凍結、null/operationKey/projectId/repositoryIdの不一致拒否と配列・Date scopeの受理を同居させる。配列等を許容する互換性と他テストとの重複は未確定。
- 報告（未検証）: 261 U finalizer 3 operations: COMMIT/PUSH/DRAFT_PRごとにcommandと成功resultを対応付け、operation/status/凍結を検査。
- 報告（未検証）: 277 U safe-stop: PUSHのSNAPSHOT_MISMATCH構造とcommand対応を検査。
- 報告（未検証）: 301 U finalizer invalid inputs: version、MERGE、余分なshellCommand/credential、project/task/operation IDとunsafe branchを拒否。
- 報告（未検証）: 317 U result binding: project/repository/task/snapshot/digest/operationId/operation/commitの相違を拒否。権限・整合性上重要だが独自性未確定。
- 報告（未検証）: 345 U public runner result: DRAFT_PRのbase branch、commit、URLとserializationを確認。261と一部重なるが同一assertionではない。
- 報告（未検証）: 372 U PR URL: HTTP、userinfo、番号相違、query、fragment、issues、末尾slash、不正URL、undefinedを拒否。
- 報告（未検証）: 439 U v1 outside v2: command、旧形式result、delivery requestでv1を拒否。301とcommand v1拒否は重なるが他assertionは別。
- 報告（未検証）: 464 U claim session: runner/session/restoreGenerationのrequest・response差異、旧version、extraを拒否し正常claimを確認。
- 報告（未検証）: 503 U empty/paused: EMPTYとPAUSED reasonの保持、未知reason拒否。名前にextra fieldsとあるが実際の拒否assertionは未知reason。
- 報告（未検証）: 535 U delivery request: command/result正常対応とsession、runner、generation、version、operationId、余分なcredentialの拒否。
- 報告（未検証）: 560 U delivery response: ACCEPTED/DUPLICATE/REJECTED、session/runner/generation/resultId/operationIdの差異、未知reason、extraを検査。再送のDTO表現であり実際の冪等処理は検査しない。
- 報告（未検証）: 610 U analysis command: 読取/Draft capability、bindingとsnapshot属性、禁止情報の不在、凍結・serializeを検査。
- 報告（未検証）: 644 U analysis result: RECEIVED/DUPLICATE/SAFE_STOPPED、理由・serialize、既存Map snapshotの対応。
- 報告（未検証）: 705 U analysis replay: 同一binding replay、新binding、変更commit/bindingおよびmapVersion/rootVersion/sourceDigestの競合を検査し、同snapshotの結果照合も検査。
- 報告（未検証）: 768 U analysis rejection: 旧version、extra、kind、ID、capability、snapshot、timestamp、pathを拒否し、result側のproject/repository/runner/user/binding/snapshot/reason/version/secret相違を拒否。
- 報告（未検証）: 866 U conversation primitive bounds: textはx、改行、64000文字を許容しnull、空白付き、NUL、64001文字を拒否。revisionは0と2147483647を許容し文字列、負数、小数、安全整数超過、2147483648を拒否。
- 報告（未検証）: 881 U conversation primitive classifications: REQUEST_ANSWER.questionId、TASK_CONTRACT_APPROVAL.contentDigest、INITIAL_TASK_PLAN.taskPlanId、PLAN_REVISION_RESULT.revision、TASK_RESULT.taskId、PLAN_REVISION_REQUEST.baseRevision、SPECIFICATION_INTENT_QUESTION/ANSWER.questionIdの正常payload凍結と不正値のcommand/result parser・validatorを確認。approval resultの不正digestも確認。具体値は881-908。
- 報告（未検証）: 911 U taskIds: null、数値、不正ID、sparse、513件、extra、異常prototypeを拒否。後続getterを読まない挙動、INITIAL_TASK_PLAN/PLAN_REVISION_RESULTで読取順・凍結と512件許容も検査。公開境界と内部順序が混在。
- 報告（未検証）: 940 C primitive read order: REQUEST_MESSAGE.textとINITIAL_TASK_PLAN.revisionの失敗時に後続getterを読まないことと、修正後にgetter例外が伝播することをProxyで検査。主眼は実装順序。
- 報告（未検証）: 965 U JSON text: REQUEST_MESSAGE.text、REQUEST_ANSWER.text、TASK_RESULT.summary、PLAN_REVISION_REQUEST.requestedChange、SPECIFICATION_INTENT_QUESTION.question、ANSWER.answerの正常/先頭空白を各command/result/delivery経由で検査。choice長1024許容、1025とNUL拒否。
- 報告（未検証）: 999 C choice read order: 最初の空choiceの後にあるProxy getterが読まれないことのみ検査。
- 報告（未検証）: 1013 U payload and choices: null/extra/accessor、空、33件、sparse、extra、異常prototype、空文字、数値を拒否し32件許容。resultとdeliveryで分類、getter例外伝播も検査。
- 報告（未検証）: 1044 U result text/decision: 空textと不正CONTINUE decisionについてvalidator分類とparser例外を確認。例外のname/causeも検査。
- 報告（未検証）: 1073 U result rejection: extra、kind/status/operation/reason不正、operationId不一致の分類、validatorと3 parserの結果、descriptor例外の扱いを検査。
- 報告（未検証）: 1105 U malformed command: null、extra、version、kind、null/空payloadのcommand・result-for-command検証と、descriptor例外伝播を検査。
- 報告（未検証）: 1188 U nullable pairing: message、answer、impact、contract-bound message、contractなしapproval、ID欠落、number欠落の7行で受理/拒否とoperationの正確な読取回数を検査。変化するoperationと1〜4回目のgetter例外も検査。順序と契約検査が混在。
- 報告（未検証）: 1252 U specification evidence: approved without Map、absent/draft/rejected Contract、stale Map、unknown Map state、different targets、same desired stateの8行×SPECIFICATION_CHANGE/INDEPENDENT_CONFLICTで受理を比較。
- 報告（未検証）: 1294 U specification proposal priority: INTENT_UNKNOWN/SPECIFICATION_CHANGE/INDEPENDENT_CONFLICTごとにproposal/basis getter例外順序、draft evidence、未知decisionの拒否を検査。順序だけでなく判定条件も混在。
- 報告（未検証）: 1349 U invalid evidence: 不正factsのvalidator分類・parser拒否に加えproposal/basisが読まれないことを検査。
- 報告（未検証）: 1369 U facts/basis codes: 両フィールドでA、CODE_1:PART-2、128文字を許容、空・小文字・129文字・ドット・数値・不正形式を拒否し後続getterの読取停止を検査。
- 報告（未検証）: 1398 U invalid project ID: request/review両位置でparserの例外、validator INVALID_FORMATとdeliveryのINVALID_PROJECT_ID、読取順を検査。
- 報告（未検証）: 1427 U target validation: unsafe nodeKeyのINVALID_FORMATと読取順、descriptor例外に対するvalidator/parserの差を検査。
- 報告（未検証）: 1457 U intake authority: context付きmessageの異なるproject/versionとPLANNING actorを拒否し、contextなしlegacy PLANNING messageを許容。実際の認証は検査しない。
- 報告（未検証）: 1476 U proposal authority: REQUESTER approval、duplicate、wrong operation、REJECT、PLANNINGの5行で受理/拒否と読取順、legacy result許容、getter例外伝播を検査。
- 報告（未検証）: 1518 U answer correlation: REQUEST_ANSWER duplicateの異なるquestionIdを拒否、SAFE_STOPPEDを許容、SPECIFICATION_INTENT_ANSWERはSUCCEEDED/DUPLICATEで異なるquestionIdを許容。
- 報告（未検証）: 1534 U resolution correlation: 元commandのunresolved questionと回答sequenceに一致するmetadataを許容、foreign IDやsequence 0/2をcommand照合時に拒否、accessor非実行を検査。
- 報告（未検証）: 1554 U validation metadata: 4 validation code×fieldなし/scope/repositoryAssessmentsを許容し、未知code、許可外field、message/value、明示undefined、不適切なstatus/reason、accessorを拒否。
- 報告（未検証）: 1576 U conversation scope: WEB REQUESTERのnullable contract、CLI PLANNINGのcontract-bound plan revisionを検査。
- 報告（未検証）: 1605 U record validation: null、異常prototype、extra、欠落、accessor拒否とdescriptor例外・prototype/keys読取順を検査。
- 報告（未検証）: 1632 U public outcomes: command、command delivery、result delivery、delivery responseのvalidator/parser値と凍結、prototype/ownKeys/descriptor trapを検査。nested command/resultでversion、generation、nested errorの優先順位とgetterも検査。
- 報告（未検証）: 1689 U delivery envelope: command/result/responseの3 parserでsession ID境界、null/prototype/extra/symbol/version/runner等の拒否、generation分類とgetter順序・例外を検査。
- 報告（未検証）: 1726 U outer/nested failure: command/result deliveryでnull nested、generation/versionの優先順位、nested getterと読取順を検査。1632に部分重複があるが全観測は一致しない。
- 報告（未検証）: 1757 U conversation payload success: REQUEST_ANSWER、TASK_CONTRACT_APPROVAL、INITIAL_TASK_PLAN、TASK_RESULT、PLAN_REVISION_RESULT、SPECIFICATION_INTENT_QUESTION/ANSWERの7 operationでpayload.operationを確認。881にも正常payload検査があるが各入力・assertionは同一でなくBを未確定。
- 報告（未検証）: 1793 U review result-only: SPECIFICATION_INTENT_REVIEWをcommandとして拒否。
- 報告（未検証）: 1804 U result replay/delivery: approvalのresult binding、同一command replay、result delivery、DUPLICATE response、serialize、request message resultを検査。永続的な冪等性は検査しない。
- 報告（未検証）: 1868 U delivery response: ACCEPTED/DUPLICATE/REJECTEDの値・凍結・serialize、ID/reason/status不正、command照合、generation、replayとnew判定を検査。
- 報告（未検証）: 1905 U response getter boundary: operationId/status/resultIdとidempotencyKeyに対するgetter順序・例外変換、serialize時の例外を検査。公開例外も混在するためCと断定しない。
- 報告（未検証）: 1932 U actor: idempotencyKey/requestId/requestVersion/entryPoint/actor/operationの不正と読取順、actor null/不正ID/VIEWERのcommand/result/delivery拒否、getter例外を検査。
- 報告（未検証）: 1977 U identity: contractVersionId/numberの読取回数と不正値、resultの各identity primitive不正、変化するoperationの読取を検査。
- 報告（未検証）: 2009 U stale/cross-context: version、identity欠落、contract欠落、VIEWER、entryPoint、payload不正、同key異payload、異project result、余分なdelivery fieldを拒否。
- 報告（未検証）: 2050 U safe stop: CONTRACT_VERSION_STALEのpayloadなしresultを許容し成功payload付きsafe stopを拒否。
- 報告（未検証）: 2080 U specification review: answer operationに対しreview payloadのdecision、evidence、proposal、凍結、deliveryを検査。
- 報告（未検証）: 2119 U conversation identity failures: 空operation/project、nullable contract片欠落、project/request/version差異のresult/delivery分類を検査。
- 報告（未検証）: 2140 U review rejection: schema version、requestVersion欠落/不一致、extra credential、矛盾したcomparison、secret候補goalを拒否。
- 報告（未検証）: 2227 U unknown intent: stale Map evidenceからINTENT_UNKNOWNとASK_REQUESTERのquestionを保持。テスト名の『conflictとしてencode不可』に対応する明示的な拒否assertionはない。
- 報告（未検証）: 2310 U CLI receipt/resume: RECEIVE/CODEXとRESUME/CLAUDE_CODE、previousExecutionId等の保持を検査。
- 報告（未検証）: 2334 U CLI operation replay: 同内容replay、新operationId、task/project/binding/action変更時の再利用拒否を検査。実永続処理は対象外。
- 報告（未検証）: 2356 U CLI resume replay: 同一previousExecutionId replay、変更時拒否を検査。
- 報告（未検証）: 2371 U CLI malformed: operation/task/binding欠落、version、client、action/kind/previousExecutionId不整合と不正resultKindを拒否。
- 報告（未検証）: 2391 U CLI result/notification: ACCEPTED resultとserialization、WORKER_RESULT publicState/cliContent、DECISION_REQUEST waiting状態、異executionId拒否。
- 報告（未検証）: 2517 U CLI read: taskId/actionを持たないquery、2件のeligibility/reason、凍結・serializeを検査。『mutationなし』はDTO形状であり実DB非変更は未検査。
- 報告（未検証）: 2552 U CLI read empty: CLAUDE_CODE queryと空タスク一覧を検査。
- 報告（未検証）: 2568 U CLI read rejection: version/resultKind/transcript、不明task status、unsafe displayName、eligibility矛盾、未知release conditionを拒否。
- 報告（未検証）: 2628 U CLI query binding: user/project/binding/session/generation/operation/kind相違とread requestへのtaskId追加を拒否。
- 報告（未検証）: 2649 U CLI read rejection: SESSION_STALEとtasks不在、未知reason codeを検査。
- 報告（未検証）: 2689 U CLI availability: CODEX/CLAUDE_CODE entries、session等の不在、serialization、凍結を検査。
- 報告（未検証）: 2714 U availability rejection: 未知client/status、余分なrunner session、rawLog/credential/localPath、非公開reasonを拒否。
- 報告（未検証）: 2778 C field read priority: command/resultのversion/kind、approval/task payload、proposal identityについてProxyによる厳密な読取順と拒否を検査。主眼は内部評価順序。
- 報告（未検証）: 2826 U approved proposal: resultのみproposal受理、legacy approval/receipt、delivery、serialize、optional taskIdと凍結を検査。
- 報告（未検証）: 2845 U proposal fences: DUPLICATE/FAILED/SAFE_STOPPED、approval変更・extra・digest変更、project/request/version/contract/entryPoint/operation/key/actor変更、無関係operationへのproposalを拒否。
- 報告（未検証）: 2873 U proposal bounds/graph: extra/kind/identity/version、foreign/duplicate/oversize evidence、空/重複/巨大/不正task、重複依存、自己依存、循環、257件、sparse、accessorを拒否。各配列の具体値は2873-2906。
- 報告（未検証）: 2909 U impact map binding: serializationと元command Map snapshotに対するnode参照、差し替えsnapshotの許容、INVALID_REFERENCE/INVALID_FORMAT/INVALID_FIELD、deliveryのnested分類、例外を検査。
- 報告（未検証）: 2958 U intake conversation: 正常CONTINUE、legacy text、requestId/operationId相違、結果へのcontext、不適切なDUPLICATE、別operationへのdecisionを検査。
- 報告（未検証）: 2986 U question IDs: messageへのquestionIdを拒否し、REQUEST_ANSWERでdecisionあり/legacyそれぞれ一致を許容し別IDを拒否。
- 報告（未検証）: 3030 U proposal exact bounds: evidence/task/dependency各256件、goal/title 8192文字、ID512文字、空evidenceと依存省略の許容を検査。名前にあるdefaultの実際の値やID非生成は明示assertionしていない。
- 報告（未検証）: 3046 U planned impact: package self-referenceの公開entrypointを動的importし、impactの保持・deep freeze・入力mutationからの独立・serialize、空/undefined/null/sparse/257件、foreign project/evidence、extra、不正accessMode、null beforeStateを拒否。legacy proposalのfield不在も検査。
- 報告（未検証）: baseline: 指定された81074ac10f0502472cc7f7ffb7597814b71e4a0dと現在ファイルの一致は、read-onlyなGit状態取得手段がこのセッションにないため独立検証できない。会話に提供された開始時snapshotは81074acを示すが、その後の変更の有無は未確認。

## Follow-up

- 残る74件のUを、他の現行testと入力・観測結果・検出故障単位で照合し、必要な仕様・互換性を確認してA–FまたはUに確定する。
- Gitの読み取り専用状態・対象ファイル差分を確認して指定baselineとの一致を検証する。
