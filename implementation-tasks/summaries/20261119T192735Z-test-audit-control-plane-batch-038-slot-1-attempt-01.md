# test-audit-control-plane-batch-038 実行Summary

- Task: test-audit-control-plane-batch-038
- Worker: slot-1
- Attempt: 7b833aa5-ef78-4354-ac9d-1f316e1969a5
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-19T19:27:35.790Z

## 実行結果

静的に17宣言・17登録ケースを確認。暫定分類A 14、U 3、B/C/D/E/F 0。全リポジトリにおける一意性とbaselineの現在HEAD一致は未検証のためpartial。テスト実行・変更なし。実行状態と価値は重なるため、条件付きのCI未実行を別記し、ローカルで実行可能なケースを一律Dとはしない。

## 変更Path

- なし

## 検証

- 静的読取: 対象6ファイル、package.json、CI workflow、3 database gate actions、compiled test runnerとgate path discovery、関連要件: 実施。テスト・コマンド実行なし。17宣言／17登録ケースを確認。

## Findings

- 報告（未検証）: 要件根拠: spec/requirements/09-interface-and-artifacts.md:69 はコメントの時系列表示、永続化、Project境界、本文検証、Task状態不変を要求し、spec/requirements/02-project-access.md:75 はViewerのコメントを認める。以下のAは重要な境界に基づく暫定判断で、他テスト全体との一意性を確定したものではない。
- 報告（未検証）: CI: package.json:43-45,52 と scripts/quality/run-compiled-tests.ts:44-60,98-125 はコンパイル済みテスト発見とDB gate除外を規定。.github/workflows/ci.yml:33-39 の通常checkはRUN_DATABASE_INTEGRATION=0、同:41-83 のPR critical gateはコメントC0/C1を実行し、.github/actions/run-database-gate/action.yml:34 はopt-in=1。dispatchのfoundation/workflow/product gateの登録にもaudit event store、browser I2、current-userは見当たらず、それらDB本体は通常CIでskip。ingress/searchはDB opt-inなしで通常実行対象。対象が実際にコンパイルされることや過去CI結果は未確認。
- 報告（未検証）: tests/integration/awop-09-10-audit-event-store.test.ts:128 — U: loopback awop_test opt-in guard。opt-in時のみURL妥当性を検査し、通常CIではskip。独立した安全検査の価値と代替境界の同等性を未確定。
- 報告（未検証）: tests/integration/awop-09-10-audit-event-store.test.ts:136 — A: appendのProject ID、初期sequence、digestとsafe metadataのDB永続化。通常CIではskip、ローカル専用DBでは実行可能。
- 報告（未検証）: tests/integration/awop-09-10-audit-event-store.test.ts:159 — A: 外側transaction失敗時にaudit rowが残らない原子性。通常CIではskip。
- 報告（未検証）: tests/integration/awop-09-10-audit-event-store.test.ts:185 — A: 同一Projectへの並行appendが連番1・2を返すDB競合保証。先行appendのsequence 0に依存し、通常CIではskip。
- 報告（未検証）: tests/integration/awop-09-10-audit-event-store.test.ts:213 — A: DBのappend-only guardがupdateとdeleteを拒否しoutcomeを保持。先行fixtureに依存し、通常CIではskip。
- 報告（未検証）: tests/integration/awop-09-10-audit-ingress-search.test.ts:290 — A: Route→query→in-memory storeのProject・event・subject filter、削除済Artifact metadata、no-storeとraw payload等の非公開。実DBの検索動作や実際のbody削除は検証しない。
- 報告（未検証）: tests/integration/awop-09-10-audit-ingress-search.test.ts:358 — A: 別Project・非所属ユーザー403時にitem queryへ到達せず、許可済みmissingは404。認可fixtureはmock。
- 報告（未検証）: tests/integration/awop-09-10-audit-ingress-search.test.ts:399 — A: Request/Contractの非公開・承認済みと通常Projectイベントについて、requester、別member、admin、viewerへの検索結果を検査。可視性resolverはmockで実lifecycleの判定そのものは検証しない。
- 報告（未検証）: tests/integration/awop-09-10-audit-ingress-search.test.ts:564 — A: 非公開行の有無で可視結果・limit・filter・sequence非露出が変わらないこととrequesterへの表示。resolverはmock。
- 報告（未検証）: tests/integration/awop-09-10-audit-ingress-search.test.ts:720 — A: private Request/Contract itemはrequesterに200、非requesterにmissingと同一の404 body、通常・承認済みitemは200。resolverはmock。
- 報告（未検証）: tests/integration/awop-09-10-audit-ingress-search.test.ts:831 — A: cookieなし検索が403でquery未到達。テスト名にinvalidも含むが実際に検査するのはcookieなしのみ。
- 報告（未検証）: tests/integration/awop-09-10-audit-ingress-search.test.ts:850 — A: 不正なALLOWED結果に503を返しsearch/visibilityを呼ばない。projectId、userId、projectContext不一致時は後続属性の読み取り順も検査し、その一部は実装詳細。
- 報告（未検証）: tests/integration/awop-09-14-C0/task-comment-repository.test.ts:231 — U: opt-in時のloopback awop_test URL guard。通常checkでskipし、PR DB gateでは有効。別の安全guardとの完全な代替性は未確認。
- 報告（未検証）: tests/integration/awop-09-14-C0/task-comment-repository.test.ts:241 — A: 実DBで並行append、本文trim、表示名fallback・更新、sequence順、Task状態不変、missing/cross-project、invalid本文の非保存、duplicate ID失敗時の件数不変をまとめて検査。PR critical gate対象。
- 報告（未検証）: tests/integration/awop-09-14-C1/task-comment-api.test.ts:68 — A: 実DBを用いたGET→POST→GET、認可・cross-project/missing、CSRF拒否時の非保存、Task状態不変。PR critical gate対象。
- 報告（未検証）: tests/integration/awop-09-14-I2/task-comment-browser-integration.test.ts:13 — U: browser操作はなく、opt-inなら専用DB URLを確認するのみ。通常CIではRUN_DATABASE_INTEGRATION=0によりassertionなしで成功するため、その実行についてはD相当だが、opt-in時には意味ある安全assertionがある。実際のbrowser integration evidenceではない。
- 報告（未検証）: tests/integration/awop-09-15-C0/current-user-api.test.ts:132 — A: 実DB sessionから現在ユーザーを返し、空白表示名はGitHub名へfallback、期限切れは401。通常CIではskip、専用DBを設定したローカル実行は可能。
- 報告（未検証）: 動的登録はなし。ingress-search:399 のループは1登録ケース内でviewer=[member requester, member-2, admin, viewer]×検索=[REQUEST, REQUEST+private ID, CONTRACT, CONTRACT+private ID]に加え各viewerの無指定・PROJECT検索を実行。:564 は非requester 3種類×limit [1,2]×検索5種類（無指定、REQUEST、REQUEST private、CONTRACT、CONTRACT private）でhiddenあり／なし比較しrequesterも検査。:720 はprivate ID 2種類×非requester 3種類等を検査。:850 はpatch=[別projectId, 別userId, 別projectContext, TASK_EXECUTE, permissionVersion -1, 0.5, MAX_SAFE_INTEGER+1]。これらは追加登録ケースではない。
- 報告（未検証）: B/Eを付けるには同一入力境界・観測結果・故障を検出する具体的代替を確認する必要があるが、本調査では確認できず、削減候補とは断定しない。Fの互換性・動的参照についても確認不十分。指定baseline 926772ffe2e8b13644de942190671860012db6c7 に対し提供された冒頭statusは短縮926772fを示すが、現在HEADやその後の変更は独立確認できない。

## Follow-up

- 全リポジトリの同境界テストと比較し、Aの一意性およびUの代替可能性を確定する。
- 現在HEADとbaselineの一致、コンパイル対象およびCIでの実際の実行結果を確認する。
