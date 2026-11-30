# test-audit-control-plane-batch-108 実行Summary

- Task: test-audit-control-plane-batch-108
- Worker: slot-2
- Attempt: 0bd9c182-3254-498c-8454-223a12c4b687
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-20T01:23:30.051Z

## 実行結果

静的調査: 3ファイルに18宣言・通常登録時18ランタイムテスト。内訳はA 18、B/C/D/E/F/U 0。テストは実行していない。Aは指定された競合判定の重要境界としての判定であり、リポジトリ全体に同等テストが存在しないことの形式的証明ではない。

## 変更Path

- なし

## 検証

- 静的なファイル閲覧のみ: 対象3ファイル、CI経路、テスト探索・DB除外、関連Ticketおよび関連unit testを確認。テスト・ビルド・Gitコマンドは未実行。

## Findings

- 報告（未検証）: 実行経路: .github/workflows/ci.yml:18-39 のcheckはPRと手動起動でnpm run checkを実行。package.json:51-53、tsconfig.control-plane-tests.json:69、scripts/quality/run-compiled-tests.ts:44-60,71-125により対象3ファイルはコンパイル後に通常テストとして探索される。DB gate除外は integration パスだけを対象とする（scripts/quality/database-gate-test-paths.ts:11-13,126-151）。実行は前段のビルド等の成功を前提とする。対象にskip条件は見当たらないが、実際のCI実行結果は未確認。実行状態と価値分類は独立し、重なり得る。
- 報告（未検証）: 判定根拠: spec側 implementation-tasks/07-conflict-and-gates/tickets/AWOP-07-02-C0-physical-overlap-rules.md:19-33 はREAD/WRITE排他、File/Nodeおよび決定性を要求。AWOP-07-02-C1-semantic-cross-repository-impact.md:19-34 と AWOP-07-02-R3-pr77-semantic-contract-transition.md:27-47 は意味判定、対象Task、操作と状態遷移、未知の安全な扱いを要求。
- 報告（未検証）: tests/unit/awop-07-02-physical-overlap-review.test.ts:116 A — related taskのWRITE Nodeと別TaskのREAD Nodeを照合し、競合判定とTask ID、対象、アクセス、操作の完全な競合レコードを検証する。
- 報告（未検証）: tests/unit/awop-07-02-physical-overlap-review.test.ts:156 A — 無関係なWRITE Nodeが同一FileのREAD/READをWRITE扱いにしないことを、NO_CONFLICT、unknown=false、空conflictsで検証。
- 報告（未検証）: tests/unit/awop-07-02-physical-overlap-review.test.ts:177 A — 複数Repositoryのうちimpactのないscopeをreviewに送り、該当Task/Repository/pathとNO_IMPACT_FOR_SCOPE evidenceを検証。
- 報告（未検証）: tests/unit/awop-07-02-physical-overlap-review.test.ts:204 A — File access不明のpathをreviewに送りunknownとFILE_ACCESS_MODE_UNKNOWN evidenceを検証。
- 報告（未検証）: tests/unit/awop-07-02-physical-overlap-review.test.ts:228 A — 親pathが部分File impactしか持たない場合、競合なしと誤確定せずreview・unknown・空conflicts・親pathのFILE_ACCESS_MODE_UNKNOWNを検証。
- 報告（未検証）: tests/unit/awop-07-02-physical-overlap-review.test.ts:253 A — canonical targetを特定できないimpactでreview・unknownとCANONICAL_TARGET_UNKNOWN evidenceを検証。
- 報告（未検証）: tests/unit/awop-07-02-physical-overlap-review.test.ts:284 A — repository、impact、scopeの順序を同時反転しても競合判定と結果全体が同じであることを検証。単一の順序変換であり全順列の証明ではない。
- 報告（未検証）: tests/unit/awop-07-02-physical-overlap.test.ts:70 A — 同一File targetのREAD/READでNO_CONFLICTと空conflictsを検証。名前はNodeだがfixtureはnodeKind FILE。
- 報告（未検証）: tests/unit/awop-07-02-physical-overlap.test.ts:80 A — 同一File targetでREAD/WRITE、WRITE/READ、ADD/DELETE、MODIFY/DELETEの各decisionがCONFLICTとなる4 assertion。名前のNodeに対しfixtureはFILE。
- 報告（未検証）: tests/unit/awop-07-02-physical-overlap.test.ts:92 A — 正規化対象path src/./a.tsとsrc/a.tsの重複は競合、src/a.tsとsrc/b.tsは非競合となる2 assertion。
- 報告（未検証）: tests/unit/awop-07-02-physical-overlap.test.ts:110 A — 同一pathとNode IDでも異なるrepositoryなら物理NO_CONFLICTとなる境界を検証。
- 報告（未検証）: tests/unit/awop-07-02-semantic-impact-review.test.ts:102 A — 同一repositoryの異なる物理targetへの互換API WRITE/WRITEで物理NO_CONFLICT、意味review、unknown=false、空conflicts、完全な互換evidenceと入力左右の対称性を検証。別repositoryの類例 tests/unit/awop-07-02-semantic-impact.test.ts:76 は同一repository境界をカバーしない。
- 報告（未検証）: tests/unit/awop-07-02-semantic-impact-review.test.ts:131 A — 異なるrepositoryで同一意味契約READ/READがNO_CONFLICT、unknown=false、互換evidenceとなることを検証。
- 報告（未検証）: tests/unit/awop-07-02-semantic-impact-review.test.ts:147 A — related taskの異なる意味状態を混ぜず、契約Taskのみのevidence 1件でreview・競合0となることを検証。
- 報告（未検証）: tests/unit/awop-07-02-semantic-impact-review.test.ts:172 A — 一つの登録済みテスト内部で DELETE×MODIFY と ADD×MODIFY を反復し、それぞれ CONFLICT、競合1件、INCOMPATIBLE_CONTRACTを検証。parametersは左DELETE/before=stable/after={}、左ADD/before={}/after=stable、右はいずれもMODIFY/before=after=stable。ループはtestを登録しないためランタイム1件であり、途中失敗時は後続iterationが実行されない。
- 報告（未検証）: tests/unit/awop-07-02-semantic-impact-review.test.ts:227 A — 両方のafterがstableでもbefore v1対v2ならCONFLICTかつ競合1件となり、afterだけで互換判定する回帰を検出。
- 報告（未検証）: tests/unit/awop-07-02-semantic-impact-review.test.ts:242 A — 不完全なMODIFY遷移と未知のRENAMEを各々review・unknown=trueとする2入力を同一テストで検証。tests/unit/awop-07-02-determinism-unknown.test.ts:85 は不完全遷移を別途検証するが、RENAMEまではカバーしないためテスト全体をBにはしない。
- 報告（未検証）: tests/unit/awop-07-02-semantic-impact-review.test.ts:263 A — shared-nodeの物理競合をsemantic NO_CONFLICTに戻さず、physicalDecisionとdecisionがCONFLICTとなることを検証。
- 報告（未検証）: 登録集計: physical-overlap-review 7宣言/7件、physical-overlap 4宣言/4件、semantic-impact-review 7宣言/7件。動的登録なし。semantic-impact-review:195 のケース配列反復は登録ではなく同一テスト内の2入力。その他の複数assertionも個別のランタイムケースに数えない。
- 報告（未検証）: 基準commit 926772ffe2e8b13644de942190671860012db6c7 はCoordinator提供値。現在のHEADや差分を独立に照合する手段を使用しておらず、基準以降の変更有無は未確認。B/Eは同一境界・結果・故障を満たす代替を確認できた場合に限るため採用していない。

## Follow-up

- なし
