# test-audit-cp-scope-schema-followup 実行Summary

- Task: test-audit-cp-scope-schema-followup
- Worker: slot-2
- Attempt: da119405-022f-4423-85b2-3f7862414414
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-20T14:12:08.982Z

## 実行結果

読み取り専用監査。対象は登録28件（scope 15件、clarifying 13件）。ループは独立したtest登録ではなく、各登録内のケースとして扱った。A/B/C/Uは登録全体に対する暫定判断、Dは価値と独立した観測上の欠陥。DB・Protocol実装そのものの検証やテスト実行はしていない。

## 変更Path

- なし

## 検証

- 実行なし（read-only監査）: テスト・build・ネットワーク・変更操作は未実行。ソース、CI設定、正式Ticket、要件および比較対象の静的読取のみ。

## Findings

- 報告（未検証）: 基準と比較: 仕様 requirements/03-request-contract.md:74-78,92,96、正式Ticket implementation-tasks/03-request-contract/tickets/AWOP-03-06.md:29-52 と AWOP-03-03-D0-clarifying-schema-state-guard.md:45-69 を根拠とした。比較先 tests/integration/awop-03-06-task-plan-task-scope.test.ts:348-394,445-512 は実DBの成功・未承認・範囲外・別Projectを扱うが、unitの全フィールド・エラー理由・故障を再現しない。tests/integration/awop-03-03-R2-clarifying-ingress-serialization.test.ts:280-368,372-443,446-519 は実DBでSupervisor経由の結果、staleおよび並行競合を扱うが、unitの直接repository境界や全faultとは同一ではない。
- 報告（未検証）: CI選択は価値分類と別: tsconfig.control-plane-tests.json:69 が対象2 unitを含み、package.json:45,51-53 と scripts/quality/run-compiled-tests.ts:44-60,80-122 により、生成済みcompiled testをDB gate除外付きregular checkで発見する構成。.github/workflows/ci.yml:17-39 はPRと手動実行でregular checkを選ぶ。比較した03-06/R2実DBテストは .github/actions/run-foundation-database-gates/action.yml:29,52-54 のfoundation gateで、workflow_dispatch時の .github/workflows/ci.yml:158-199 から選択され、PRのcritical gate一覧:75-105にはない。選択構成からの判断であり、実行成功の証拠ではない。
- 報告（未検証）: 実境界: scope testのcreateMemoryTransactionは $transaction を直接callbackに渡し、rollbackもDB制約もない（tests/unit/awop-03-06-scope-inclusion.test.ts:317-338）。clarifying testの標準memory clientも同様（tests/unit/awop-03-03-D0-clarifying-schema-state-guard.test.ts:279-284）。faultケースの手製rollbackはDBのatomicityを検証しない。
- 報告（未検証）: scope tests/unit/awop-03-06-scope-inclusion.test.ts:55 — C: private error helperのprototype、own key順、descriptor、stack、配列凍結・参照・ブランド・変更可能性。外部契約や安全境界としての必要性は未確認。
- 報告（未検証）: scope :371 — A: Contract→Plan→Taskの許可成功、同一入力の同値と入力非変更。:430は否定例、実DB成功はintegration :348だがpure/determinismは観測しない。凍結のassertは副次的。
- 報告（未検証）: scope :395 — A: 複数行goalとNextのliteral route許可、異なるgoalと制御文字拒否。内側生成9パス src/*、src/?、src/、.、../src、src/.env、[local path omitted] IDの例外。:525の traversalのみでは残りのfaultを検出しない。
- 報告（未検証）: scope :411 — U + D（部分）: memory repositoryで複数行metadataのcreate成功・task数・plan数と危険goal拒否後のplanゼロを観測。名称の『metadata persists』に対し値の保存・読戻しをassertしておらず、metadata欠落/変形を見逃す。:395はpure boundaryなので保存の代替ではない。
- 報告（未検証）: scope :430 — A: 別Project、異なるgoal、禁止path、別repository/Contract外、TaskのPlan外に対する各reason codeとnextOperation非空。:705は保存側の禁止拒否だけで5種の理由を代替しない。
- 報告（未検証）: scope :456 — U: direct contractForbiddenScopeのnull/空/未指定/undefined、contract側のundefined/null/空/欠落、禁止あり、空directよりcontract優先、canonical contract優先を判定。禁止領域保護は重要だが、これらのoverload/入力優先順位が現行の公開互換要件か、同等代替があるかは未確認。
- 報告（未検証）: scope :480 — U: contract・directで数値の禁止scope、空scopeとの複合、getter descriptorを使いinvalid codeとfieldの優先を観測。getterが実行されても例外が同じinvalidに変換されれば検出できない可能性があり、互換性・安定代替は未確認。
- 報告（未検証）: scope :496 — A: PlanとTask双方のContract外constraints/nonGoalsのreason各2件。:617はPlan保存側のみでTask側の2件ずつという観測を代替しない。
- 報告（未検証）: scope :525 — U: repository/pathのsort、traversal例外、4引数overloadで包含成功。:395が別の不正pathを観測するが、このsortとoverload全体の同一代替・必要な互換性は未確認。名称のimmutableはfreezeをassertしていない（D部分）。
- 報告（未検証）: scope :550 — A + D（部分）: memory repositoryでPlan/Task作成、状態、baseCommitShaと3配列の件数を確認。integration :348はDB保存とbranch/versionを観測するが同じcommit SHAをassertしない。タイトルの『atomically』はfault injectionもrollback確認もないため原子性を検出しない。
- 報告（未検証）: scope :581 — A + D（部分）: Plan goal欠落時のINPUT_INVALID/goalと保存なし、Task metadata省略時overview nullを確認。タイトルのconstraints/non-goals必須はそれぞれ欠落させておらず、個別必須性は検出できない。
- 報告（未検証）: scope :617 — A: 生成3ケース goal変更、constraints追加、nonGoals追加ごとにscope violation・該当field・planゼロ。:496はpure判定であり保存入口を代替しない。
- 報告（未検証）: scope :652 — U: 未承認VersionをrepositoryがAPPROVAL_REQUIREDで拒否しmemory planゼロ。実DB integration :445-468は同codeを観測するが、plan件数をassertせずmemoryとはboundaryも異なるため、Bに必要な同一観測の安定代替と断定しない。
- 報告（未検証）: scope :672 — A: latest Versionがversion-b/2のとき旧version-aをstale codeで拒否しplanゼロ。:652の未承認・integration :445のpendingはstale approved再計画と異なる。
- 報告（未検証）: scope :705 — A: 禁止prismaをscope violationとforbidden reasonで拒否し、未ブランドの生Project IDをproject scope violationで拒否。実DB integration :469-479はscope violationだけ、:485-511は外国Versionであり両観測を代替しない。
- 報告（未検証）: clarifying tests/unit/awop-03-03-D0-clarifying-schema-state-guard.test.ts:289 — U: transaction-bound repositoryにsupervisor ingressがなく、第三引数の注入callbackを無視してowned clientのtransactionに到達することを確認。scope/requester認可 :568 やDB競合ではこの所有権/注入faultを検出しない。private API表面の互換価値は未確定。
- 報告（未検証）: clarifying :340 — A + D（部分）: Protocol parserでCLARIFYING_REASONSの各要素のround-trip、SELECT_ONEと凍結、FREE_TEXT kind、unknown理由拒否を観測。生成値は固定リストではなくimport配列そのものなので、配列から理由が欠落しても網羅性を検出しない。固定Protocol実装はread scope外で実際の列挙値は未確認。
- 報告（未検証）: clarifying :369 — A: 8入力、空question、空SELECT_ONE options、空FREE_TEXT instructions、重複options、空resolutionTarget、CONTRADICTORY reason、余分field、NUL optionをvalidateし例外形状を確認。Protocol公開境界の入力拒否で、DB gateは全8変異を観測しない。
- 報告（未検証）: clarifying :404 — A: open数0/1/文字列0のgate、CLARIFYING→CONTRACT_DRAFTのopen 1拒否と0受理。:428はmemory repository経由のgateであり文字列fail-closedを直接再現しない。
- 報告（未検証）: clarifying :428 — A: memory repository経由でOPEN生成、Request version増加、未解決数、遷移拒否、version付きresolve後の遷移成功、他Projectのlist空を観測。実DB R2 :280はSupervisor/Draft経由で類似するが、直接Request transitionや同じproject分離観測ではない。
- 報告（未検証）: clarifying :514 — U: 直接question createでREQUEST_INTAKEとstale request versionをgeneric unavailableで拒否。実DB R2 :372はSupervisor acceptResultでSTALEと件数ゼロを観測する別入口・別エラーで、Bの同一境界ではない。直接createでの拒否後の状態はassertされない。
- 報告（未検証）: clarifying :568 — A: Supervisor resultの別Projectと別requesterをそれぞれPRE_WRITE_REJECTED/SCOPEとし、questionゼロ・request version不変。:628の別requesterは同じ入口の一部のみ、別Projectは代替しない。
- 報告（未検証）: clarifying :628 — A: 生成typed=false/trueそれぞれでRequest欠落→STALE、別requester→SCOPE、旧version→STALE、不正proposal→INVALID、CAS count 0→STALE、最後に正常保存1件/2件とversion増加。:568は別requester部分のみ、R2 DBテストは全fault・typed両形態の等価観測を持たない。
- 報告（未検証）: clarifying :666 — U: repository単独でclock例外がINVALID、transaction回数0・questionゼロ、時計復旧で同resultを保存。:694のclockはSupervisor経由でREJECTED→ACCEPTEDを観測するがtransaction数0とINVALIDを直接assertしない。したがって同一faultでもBとは断定しない。
- 報告（未検証）: clarifying :694 — A: 生成clock/insertで実repository＋Supervisor、ただしmemory DBとmock authorization/sender。clock失敗後は同result再試行ACCEPTED、insert失敗後はREJECTED維持、insert回数とquestion数を確認。:666は直接repositoryかつinsert後の曖昧性を扱わない。
- 報告（未検証）: clarifying :735 — A: 生成typed=false/true、typedは既存結果の同一replay成功、変更済みquestionと2件目欠落をSTALE、legacyはduplicate insertのgeneric例外を手製transaction rollbackとともに確認。Request versionを手動で戻すfixtureであり実DBの自然なreplay/rollbackの証拠ではない。legacy互換の廃止は確認できずF不可。
- 報告（未検証）: clarifying :782 — U + D（部分）: 生成cas/insert/conversion/commitの例外をgeneric unavailableへ変換し、手製のrollbackでversion 1・questionゼロを確認。実DB atomic rollback/commit ambiguityを証明せず、ロールバック自体はfixtureが実装（:794-805）。各fault時のエラー伝播は実repositoryの観測であり、全assertが無効という意味ではない。
- 報告（未検証）: clarifying :819 — U + D（部分）: bound create時のinsert例外を外側へ伝えcommitted=falseを確認。request復元はtest自身のcatchで行うため実transaction rollbackを証明しない。:782はowned transactionにおける異なるfailure経路。
- 報告（未検証）: 集計: 28登録中、主分類 A=18、C=1、U=9、B/E/F=0。Dの部分的な観測不足は :411、:525、:550、:581、clarifying :340、:782、:819 の7登録に重複付与。分類は全登録単位であり、ループ内の値を別登録として数えない。Bは同一境界・観測・faultを備えた安定代替を確認できた場合のみ、Eはコストと実境界保持の比較がある場合のみ、Fは互換性確認後のみとした。

## Follow-up

- 必要ならProtocol固定commit側のCLARIFYING_REASONSの値と契約・互換性を別途許可された範囲で確認する。
- 保存metadataの実値、atomic rollback、各必須field、実DBでのfault/replayは現状のassertでは確認できないため、削減前に必要な観測を別途検討する。
