# test-audit-cp-conflict-evaluator-followup 実行Summary

- Task: test-audit-cp-conflict-evaluator-followup
- Worker: slot-1
- Attempt: 212f06bd-0e60-4c4e-9576-065e7fb9ecf8
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-20T14:11:49.625Z

## 実行結果

静的監査。対象はC5の17登録、D0の16登録、計33登録。生成パラメータは各登録内の反復であり追加のnode:test登録ではない。A/Uは当該登録全体の暫定評価、Dは独立したassertion有効性の注記。実行・変更・外部接続なし。

## 変更Path

- なし

## 検証

- 静的読取: 対象2ファイル、関連C5 DB integration、D0代替、CI設定、test runner、正式Ticketおよび要件: 33登録と内部反復を確認。テスト・ビルド・DB・ネットワークは依頼制約により未実行。

## Findings

- 報告（未検証）: 根拠と表記: C=tests/unit/awop-09-21-c5-conflict-gate-control.test.ts、E=tests/unit/awop-04-07-d0-evaluator-input-result-contract.test.ts。C5正式受入はimplementation-tasks/09-interface-and-artifacts/tickets/AWOP-09-21-C5-conflict-gate-control.md:24-43、requirements/07-conflict-and-gates.md:92-94,156-166。D0はimplementation-tasks/04-workflow/tickets/AWOP-04-07-D0-evaluator-input-result-contract.md:31-46、requirements/04-workflow.md:150-160。Aは重要境界に対する実際の観測に基づく保持推奨で、他のすべてのテストとの完全な非重複証明ではない。Uは同一境界・観測・故障の代替や価値が不明。
- 報告（未検証）: C:153 A — INTENT_UNKNOWNで新Requester、questionId、選択肢。C:239は送信先と呼出しを観測するがquestionId/choicesは確認しない。
- 報告（未検証）: C:162 A — SPECIFICATION_CHANGEでGateなし、元RequesterとTask見直し要求。C:265とC:512はeffect呼出しを見るが決定結果のgate不在を同じ形では検証しない。
- 報告（未検証）: C:174 A + D — 独立競合でHUMAN_GATE_REQUIRED、候補が非nullなら担当・judgmentTarget・Human Gate変換を確認。ただしgate===nullでも早期returnするため候補必須という題名の主張は未検証。DB代替tests/integration/awop-09-21-c5/specification-conflict-gate.test.ts:352-385は手製candidateの保存でありdecision生成のnull故障を検出しない。
- 報告（未検証）: C:193 A — Task-impact根拠なしでAdmin escalationとMISSING_COMPARISON_BASIS。C:201はresolverの曖昧性を観測するがdecisionの理由は検証しない。
- 報告（未検証）: C:201 A — fake Prisma taskImpactから対象Taskを同定し、一致2件はnull。C:512は単一一致だけで曖昧性を観測しない。DB照会の実行や実データ整合性は証明しない。
- 報告（未検証）: C:239 A — 保存Reviewの模擬値から質問portに新Requesterを1回渡しquestionSentを観測。Gate不作成は明示的なspy/assertionなし、repositoryも未提供。C:153はdecisionのみ。
- 報告（未検証）: C:265 A — 変更時にreapprovalとtaskReviewの各portが1回呼ばれeffectが真。C:512はproduction compositionを通した類似の観測だがtaskReview portそのものの1回や両effectを同一観測していない。
- 報告（未検証）: C:291 A — 独立競合でgateRepository fakeへ元Requesterが渡り返却値にも反映。C:174はcandidate判定、実DBのC5 integration:352は手製candidate保存でcontrolからの引渡しを検証しない。
- 報告（未検証）: C:329 A — priority conflictをAdminへ振り、fake transactionで既存OPEN Gateを更新・再利用、version 5、approver null、createなし。実DB integration:388-415はAdmin Gate初回作成から同一Admin decision再送であり、既存の仕様競合Gateからの移譲とは異なる。実DBの原子性は未検証。
- 報告（未検証）: C:387 A — fake transactionのPrisma P2002を競合エラーに変換。C:819のP2034は異なる故障で代替ではない。実際のDB競合再現ではない。
- 報告（未検証）: C:426 A — 別projectとcurrentRequestVersion=8をdecisionで拒否し異なるmessageを観測。認証/HTTPや実transactionの競合は対象外。
- 報告（未検証）: C:441 A — requesterAvailable=falseとoriginalRequesterAvailable=falseの各Admin escalationと理由。両者は異なる主体でありC:456の別Requester Task変更とも異なる。
- 報告（未検証）: C:456 A — modifiesOtherRequesterTask=trueでAdmin escalation、理由を観測。C:441とは別の権限境界。
- 報告（未検証）: C:465 A — 質問port欠落とTask review port欠落を拒否し、後者で先行reapproval呼出し0を観測。fake portの呼出し順の検査でDB rollbackを実証しない。
- 報告（未検証）: C:512 A — production request compositionから3分岐: unknownのsender 1、changeの再承認requestId/previousContractVersionIdとreview sender 1、priority conflictのAdmin Gate createデータを観測。Prisma、transaction、API、sender、authはfakeで、HTTP認可・DB commit・外部配送を検証しない。C:239/265/329は個別portまたは既存Gate更新で境界が異なる。
- 報告（未検証）: C:819 A — 1登録内3反復: {code:P2034}→state conflict、偽RepositoryError形状→storage unavailable、private database detail Error→storage unavailable。いずれもwrite 0を観測。C:387の実Prisma P2002とはfaultが異なる。マスクと無書込みのfake観測でありDB rollback検証ではない。
- 報告（未検証）: C:854 A — 1登録内4反復: missing-task→not found/write 0、bad-history→state conflict/write 0、bad-json(Symbol)→invalid/write 0、stale-version→state conflict/updateMany 1回でcount 0。最後は失敗更新の試行を確認するだけでcommit/rollbackの実DB観測ではない。
- 報告（未検証）: E:322 A — 正規化inputにversion、Contract ID、AC、実装結果、execution、content IDを保持。別名不在とfreezeも検査するがfreeze自体は内部表現的で、登録全体をそれだけで分類しない。E:383は不一致拒否で正常系と異なる。
- 報告（未検証）: E:336 A — 1登録内の有効category SCOPE/VALIDATION/BEHAVIOR/ENVIRONMENT/OTHERを各々raw→normalized→再入力で保持、UNKNOWNをrawとnormalized両経路で拒否。Worker/Evaluator間の正規化契約。
- 報告（未検証）: E:351 A — 1登録内のADDED/MODIFIED/DELETED × IMPLEMENTATION/TESTの6組をrawと再入力で保持。無効RENAMED、changeClass OTHERは各raw/normalizedで拒否。再計算digestによりenum以外のdigest不整合ではなく対象の項目を試す。
- 報告（未検証）: E:373 A — normalized resultで空文字、先頭空白を含む絶対パス、Unix絶対パス、Windows絶対パス、src/../secret、src/./file、改行入りpathの7反復を拒否。E:453の有効形式だがscope外のpathとは異なる。
- 報告（未検証）: E:383 A — executionId旧値、top-level contractVersionId旧値、normalized implementationResult.execution.contractVersionId旧値の3不一致をTRACE_MISMATCHで拒否。E:516は複数不正時の先行fieldであり単一faultの同等代替ではない。
- 報告（未検証）: E:418 A — 完全なAC・評価recordからPASS、AC2件・評価4件・execution binding、旧field不在を確認。freezeは付随。E:433はnon-PASSの別条件。
- 報告（未検証）: E:433 A — evaluation全件INCONCLUSIVE→INCONCLUSIVE、NO_UNNECESSARY_CHANGESのみFAIL→FAIL。E:473はPASSを明示した場合の矛盾拒否であり、導出結果は異なる。
- 報告（未検証）: E:453 A — digestを再計算したnormalized implementationResultのdocs/out-of-scope.tsをTRACE_MISMATCHで拒否。E:373の構文的危険pathとは異なる。
- 報告（未検証）: E:473 A — AC欠落→completeness、明示PASSとINCONCLUSIVE→gate、raw log/path summary→privacy、inputVersion=2→version、旧evaluatorInputVersion/evaluatorInput/evaluationResultId/acceptanceResults/statusの各別名→input invalid。旧aliasはTicket:57-61に削除経緯があるが、互換廃止済みという事実は旧形式の拒否testをFにする根拠ではない。
- 報告（未検証）: E:516 U — 複数不正時のfirst error順序、input/result version・input mismatch・completeness・privacyのfieldと例外のplain Error形状を観測。E:383/473は単一不正のcodeを観測するが優先順序/fieldを同じfaultで確認しない。公開境界として優先順序と例外内部形状を維持する要件は今回の正式Ticketから確認できず、登録全体の価値判定保留。
- 報告（未検証）: E:556 A — server-owned acceptanceに有効validation receiptとissued inputを渡し、同一scope内の別pathに変更しdigestを再計算したembedded inputからのPASSをRESULT_MISMATCHで拒否。E:591はvalidation receiptとの不一致で異なる境界。helper receiptとfake evaluatorを使用し実runnerではない。
- 報告（未検証）: E:591 A — accepted validation receiptに対しvalidation summaryを差替えたinput発行を拒否しrunnerCalls=0。tests/unit/awop-04-08-evaluator-validation-contract-binding.test.ts:148-163はContract本文差替えで同じreceipt境界の別fault。
- 報告（未検証）: E:621 A — 呼出者が似たACCEPTED構造を作ったValidation receiptからinput発行を拒否。E:636は別種のEvaluator Input receipt偽造であり同一faultでない。
- 報告（未検証）: E:636 A — 偽Evaluator Input receiptをacceptに渡した場合INPUT_NOT_ACCEPTEDを返しrunner未実行。両receiptが偽物のため、真のValidation receiptと偽Input receiptの組合せを単独で実証するものではない。
- 報告（未検証）: E:649 U — evidence 256件の受理と257件での例外。Array.fromによる256要素生成と1追加は1登録。上限自体が正式な互換契約か別実装重複か未確認、throwsは拒否理由を限定しない。E:660は別集合。
- 報告（未検証）: E:660 U — in-scope changed files 256件の受理と257件での例外。256生成と1追加は1登録。上限の仕様根拠と同faultの代替未確認、throwsは拒否理由を限定しない。
- 報告（未検証）: 分類集計: 登録単位 A=30、U=3（E:516,649,660）、B/C/E/F=0。Dは排他的な価値分類でなくC:174にassertion欠落を1件注記。全登録は無条件test()で、静的にskip/todoは見当たらないが実行成否を推定しない。BやEは同一境界・観測・faultおよび保持する実境界の比較が不足しており推奨しない。Fのための全利用者・永続互換性調査も行っていない。
- 報告（未検証）: CI選択は価値とは別: .github/workflows/ci.yml:18-39のPR/手動checkはnpm run check、package.json:51-53,44-45とscripts/quality/run-compiled-tests.ts:44-60,71-110はビルド済み*.test.jsを発見しDB gate指定分を除外する。対象2 unitは.github内でDB gateに明示指定されていないため、通常ビルド成果物に含まれればregularで選択される設計。実行・生成成果物の存在は未確認。C5 DB代替はRUN_DATABASE_INTEGRATIONが必要（integration C5:18,352-355,388-391）、CI明示gateでの選択は確認できず、regularはRUN_DATABASE_INTEGRATION=0なので実DBの保証には使えない。

## Follow-up

- なし
