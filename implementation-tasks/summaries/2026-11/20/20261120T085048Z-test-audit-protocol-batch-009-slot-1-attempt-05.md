# test-audit-protocol-batch-009 実行Summary

- Task: test-audit-protocol-batch-009
- Worker: slot-1
- Attempt: d6d86c60-9058-4ed1-a663-136e32854683
- Outcome: partial
- Execution Repository: protocol
- Updated At: 2026-11-20T08:50:48.510Z

## 実行結果

静的調査。対象は77宣言・通常77登録テスト。動的登録なし。暫定分類 C=4、U=73、A/B/D/E/F=0。Uは価値がないという意味ではなく、同一境界の代替テストとの完全な照合が不足し、Aの一意性またはBの重複を確定できないことを示す。各行のパスはすべて tests/runner-protocol-contract.test.ts。テスト実行なし。

## 変更Path

- なし

## 検証

- 静的読取: 対象テスト全3080行、package.json、.github/workflows/ci.yml、および該当requirements検索: 77の静的test宣言を確認。テスト・ビルド・外部接続は契約に従い実行せず。baselineは提供値でありgitの実HEADや差分は独立検証していない。

## Findings

- 報告（未検証）: CI: package.json:61-65 は build と型検査成功後に node --test --experimental-strip-types tests/*.test.ts を実行し、対象ファイルはglobに一致する。.github/workflows/ci.yml:3-7,16-18,38-39 はPRとmainへのpushでself-hosted runner上のnpm testを指定する。ランナー可用性・前段成功・実際の実行結果は未確認。実行状態と検出価値は独立し得るため、実行未確認をDとしない。
- 報告（未検証）: 登録調査: 対象ファイル全体でtest()は77箇所、いずれもトップレベルの静的宣言。コールバック内のfor、配列、mapは追加テスト登録でなく、1登録内の複数アサーションを生成する。動的登録を展開するパラメータは存在しない。通常登録数77は静的推定で、buildや登録時例外などによる実行数を保証しない。
- 報告（未検証）: L63 U initial-analysis claim: session/project/repository scope、operation違反拒否、配列・Date scope受理と凍結。
- 報告（未検証）: L261 U finalizer successful operations: COMMIT/PUSH/DRAFT_PRのcommand/result整合・凍結。
- 報告（未検証）: L277 U safe stop: PUSHとSNAPSHOT_MISMATCHの保持。
- 報告（未検証）: L301 U finalizer invalid inputs: version、operation、余分なfield、識別子とbranchの拒否。
- 報告（未検証）: L317 U finalizer binding: project/repository/task/snapshot/digest/operation/commit不一致拒否。
- 報告（未検証）: L345 U public runner entry: DRAFT_PR targetとresult、URLのserialize保持。
- 報告（未検証）: L372 U PR URL: 非HTTPS、認証情報、番号不一致、query、fragment、異なるpath、末尾slash、不正・欠落URLの拒否。
- 報告（未検証）: L439 U finalizer v1: command/result/deliveryのv2境界での拒否。L301にもv1 command拒否があるが、resultとdeliveryは別境界。
- 報告（未検証）: L464 U claim session: runner/session/generationのrequest・response照合、version・余分field拒否。
- 報告（未検証）: L503 U claim empty/paused: EMPTYとPAUSED理由保持、未知reason拒否。
- 報告（未検証）: L535 U finalizer delivery: command/result保持とsession/runner/generation/version、operationId、余分fieldの拒否。
- 報告（未検証）: L560 U delivery response: ACCEPTED/DUPLICATE/REJECTEDとidentity・理由・余分field拒否。
- 報告（未検証）: L610 U initial-analysis command: binding、project、repository、actor、baselineとcapability、serialize、禁止field不在。
- 報告（未検証）: L644 U initial-analysis result: RECEIVED/DUPLICATE/SAFE_STOPPEDと既存Map snapshot・serialize保持。
- 報告（未検証）: L705 U initial-analysis replay: 同一replay、新binding、変更payload拒否、Map version/root/digest変更とresult mismatch拒否。
- 報告（未検証）: L768 U initial-analysis invalid: version、kind、field、ID、capabilities、snapshot、expiry及びresult identity/reason拒否。
- 報告（未検証）: L866 U conversation text/integer: text長・空白・制御文字、revision上下限と不正値。
- 報告（未検証）: L881 U conversation primitives: 8 operationのID/digest/integer不正をcommandとresultで拒否しINVALID_FORMATと例外を確認。
- 報告（未検証）: L911 U task IDs: null、要素型、穴、サイズ、追加property、prototype拒否、最大512受理、凍結とgetter順。
- 報告（未検証）: L940 C primitive early stop: Proxyの後続field参照順と例外伝播を観測する実装順序依存の検査。具体的な通常wire入力での別の意味的結果は検査しない。
- 報告（未検証）: L965 U JSON text: 6 operationの各text fieldの受理・前置空白拒否、result/deliveryのINVALID_FORMAT、choice長と制御文字。
- 報告（未検証）: L999 C choice early stop: Proxyを使い不正な先頭choice後に次要素を読まない内部順序のみ検査。
- 報告（未検証）: L1013 U payload/choices: null、extra、accessor、空・過長・疎・不正prototype・要素不正拒否、32件受理と例外。
- 報告（未検証）: L1044 U invalid result/decision: text及び不正intake decisionのINVALID_FORMATと例外形式、cause不在。
- 報告（未検証）: L1073 U result failures: extra/kind/status/payload/reason及びcommand mismatch拒否、validatorとparserの例外境界。
- 報告（未検証）: L1105 U malformed command: null、extra、version、kind、payload不正をresult parsingより先に拒否しINVALID_FORMAT。
- 報告（未検証）: L1188 U nullable contract pairing: message/answer/impact及びcontract必須approval、IDとnumber片欠けの受理拒否に加えProxy読取回数。
- 報告（未検証）: L1252 U specification decisions: 承認済み/欠落/DRAFT/REJECTED contract、Map欠落/古さ/UNKNOWN、対象や望ましい状態の違いをCHANGEとCONFLICTで比較。
- 報告（未検証）: L1294 U specification review order: INTENT_UNKNOWN/CHANGE/CONFLICTに対するproposal、DRAFT evidence、basisの順序と例外、承認済みcontract要否を併せて検査。
- 報告（未検証）: L1349 U review evidence: 不正factsをINVALID_FORMAT・例外として拒否しproposal/basisを未読にする。
- 報告（未検証）: L1369 U review codes: facts/basisの形式・長さ上下限と不正コード、後続getter読取停止。
- 報告（未検証）: L1398 U review project ID: request/review内不正IDについてparser例外とresult/deliveryの異なるエラー分類。
- 報告（未検証）: L1427 U review target: 危険なnodeKeyのINVALID_FORMAT及びdescriptor例外、property読取順。
- 報告（未検証）: L1457 U intake authority: project/requestVersion不一致とPLANNING actorのintake拒否、legacy messageではPLANNING受理。
- 報告（未検証）: L1476 U proposal authority: status/operation/decision/actorでproposal許可を区別し、legacy approvalとproperty読取順・例外を検査。
- 報告（未検証）: L1518 U answer correlation: DUPLICATE request answerのquestion mismatch拒否、SAFE_STOPPEDとspecification answerの例外。
- 報告（未検証）: L1534 U resolution: authenticated commandのunresolved questionとanswer sequence照合、accessor拒否。
- 報告（未検証）: L1554 U safe-stop metadata: 4既知codeと許容field、未知code・秘密風field・raw値・余分な配置・accessor拒否。
- 報告（未検証）: L1576 U conversation identity: WEB/REQUESTER/null contractとCLI/PLANNING/contract-bound operationの保持。
- 報告（未検証）: L1605 U conversation record: null、prototype、extra、欠落・accessor拒否とdescriptor例外、property読取順。
- 報告（未検証）: L1632 U public outcomes: command/delivery/responseのvalidatorとparser、凍結、nested failure、restoreGeneration優先順位、Proxy例外。
- 報告（未検証）: L1689 U delivery envelope: 3 parserのsessionId長・形式、version、extra、generation、accessor、Proxy例外とfield読取順。
- 報告（未検証）: L1726 U delivery nested: command/resultのnull、外側version/generationとの優先順位とnested getter読取順。L1632に同じ外側・nested無効入力の一部があるが、getterの観測内容が異なる。
- 報告（未検証）: L1757 U operation payload: REQUEST_ANSWER、TASK_CONTRACT_APPROVAL、INITIAL_TASK_PLAN、TASK_RESULT、PLAN_REVISION_RESULT、SPECIFICATION_INTENT_QUESTION/ANSWERの受理。
- 報告（未検証）: L1793 U result-only review: SPECIFICATION_INTENT_REVIEWをcommandとして拒否。
- 報告（未検証）: L1804 U conversation delivery/replay: command-result binding、replay、result delivery、DUPLICATE response、serialize、message reply保持。
- 報告（未検証）: L1868 U conversation response: ACCEPTED/DUPLICATE/REJECTEDのserialize、identity/status/reason不正拒否、replay key変更。
- 報告（未検証）: L1905 C response getter order: Proxy property取得順と例外変換の実装詳細。通常JSONのresponse有効性自体はL1868で検査するが、例外変換は同一とは断定しない。
- 報告（未検証）: L1932 U actor: identity各fieldとactorの不正拒否、result/delivery分類、getter順と例外。
- 報告（未検証）: L1977 U identity: contract version反復読取に加えresultのID/version/entryPoint/operation不正と分類。
- 報告（未検証）: L2009 U conversation rejection: identity欠落、version、actor、payload、不正replay、cross-project result、nested delivery。
- 報告（未検証）: L2050 U safe stopped: CONTRACT_VERSION_STALE保持と成功payloadの混入拒否。
- 報告（未検証）: L2080 U specification review result: ANSWER operationとreview payload、evidence、proposal、凍結、delivery保持。
- 報告（未検証）: L2119 U conversation identity result: operation/project/contract/request各値不正についてresult validator/parser及びdeliveryの分類。
- 報告（未検証）: L2140 U review invalid: schemaVersion、requestVersion欠落・不一致、余分field、矛盾Map evidence、秘密風goal拒否。
- 報告（未検証）: L2227 U unknown intent: stale MapでINTENT_UNKNOWNとASK_REQUESTER questionを保持。名前中のconflictへの誤符号化拒否は明示assertされない。
- 報告（未検証）: L2310 U CLI Task receipt/resume: RECEIVEとRESUMEのidentity、previousExecutionId、CODEX/CLAUDE_CODE保持。
- 報告（未検証）: L2334 U CLI replay: 同一、新operationとtask/project/binding/action変更の拒否。
- 報告（未検証）: L2356 U CLI resume replay: previousExecutionIdが同じならreplay、異なると拒否。
- 報告（未検証）: L2371 U CLI task parser: ID欠落、version、client、action/kind組合せとresultKind拒否。
- 報告（未検証）: L2391 U CLI result/notification: accepted execution、worker public stateとCLI content、decision WAITING、execution mismatch拒否、serialize。
- 報告（未検証）: L2517 U CLI read: task/actionなしのquery、受領可否・理由、凍結とserialization。これはDTO境界であり実際のmutation不在の統合検証ではない。
- 報告（未検証）: L2552 U CLI read empty: CLAUDE_CODEと空task list受理。
- 報告（未検証）: L2568 U CLI read invalid: version/kind/extra、状態、unsafe display、eligibility矛盾、未知condition拒否。
- 報告（未検証）: L2628 U CLI read binding: user/project/binding/session/generation/operation/kind不一致とqueryへのtaskId混入拒否。
- 報告（未検証）: L2649 U CLI read rejection: SESSION_STALEとtasks不在、未知・機密風reason拒否。
- 報告（未検証）: L2689 U CLI availability: CODEX/CLAUDE_CODE entries、session identity不在、serializeと凍結。
- 報告（未検証）: L2714 U CLI availability invalid: client/status/理由、余分なidentity/rawLog/credential/localPath拒否。
- 報告（未検証）: L2778 C payload/proposal priority: version、kind、payload operation/status、proposal identityでのProxy取得順。拒否そのものも見るが期待順配列が主目的で、実装順変更に敏感。
- 報告（未検証）: L2826 U approved proposal: result-only placement、legacy approval・receipt、delivery、freezeとserialize。
- 報告（未検証）: L2845 U proposal fences: 不適切なstatus/placement/decision/digestとcommand identity変更のresult/delivery拒否。
- 報告（未検証）: L2873 U proposal invalid: foreign/duplicate evidence、field/size bounds、task duplicate/self-dependency/cycle、sparse/accessor拒否。
- 報告（未検証）: L2909 U impact snapshot: serialized draft、元commandのMap外参照拒否・INVALID_REFERENCE、goal INVALID_FIELDとdelivery分類。
- 報告（未検証）: L2958 U intake conversation: context scope、正常decision、legacy、別request/operation、context混入、duplicate、不適切なoperationへのdecision拒否。
- 報告（未検証）: L2986 U intake answer: messageへのquestionId拒否、answerのquestion一致・不一致とlegacy answer。
- 報告（未検証）: L3030 U proposal maximum: evidence/tasks/dependencies 256、text 8192、ID 512と省略dependencyの受理。名前にあるデフォルトやID非生成の出力値は明示assertされない。
- 報告（未検証）: L3046 U planned impact: package entrypointから保持、deep freeze・入力変更後の独立性・serialize、invalid impacts、legacy省略。
- 報告（未検証）: 根拠となる仕様例: requirements/coordinator-worker-architecture.md:105,113-115 はSupervisorのTask Plan・Planned ImpactとFinalizerのsnapshot照合を記述し、requirements/07-conflict-and-gates.md:172 はTask Contract・Map・Task Impactに基づく競合を記述する。これらは重要性の裏付けだが、各テストの一意性の証明ではない。
- 報告（未検証）: 多くのテストが通常の有効/無効入力とProxy読取順を同居させる。Cとした4件も完全な削除推奨ではなく、例外伝播など公開互換性に当たるかの確認が必要。特にL1905は例外境界を含み、必要なら分割を検討する。

## Follow-up

- 73件のUについて、同一input boundary・観測結果・検出faultを対象外テストも含め具体的に突き合わせ、一意ならA、完全な代替があればBに確定する。
- CのProxy例外挙動が公開互換契約かを仕様・consumer evidenceで確認する。実行履歴やCI環境を閲覧していないため、実際の実行可否は別途確認する。
