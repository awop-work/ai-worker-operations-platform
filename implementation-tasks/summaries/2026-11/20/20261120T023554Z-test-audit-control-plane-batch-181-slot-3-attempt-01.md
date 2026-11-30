# test-audit-control-plane-batch-181 実行Summary

- Task: test-audit-control-plane-batch-181
- Worker: slot-3
- Attempt: 29a24dc0-6f52-4933-ba45-032121a0ce6b
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-20T02:35:54.124Z

## 実行結果

静的調査の結果、対象ファイルには11宣言・11登録テストがあり、分類は A 11、B/C/D/E/F/U 各0。ループはテスト登録ではなく、各テスト内の複数入力を検査する。Aは記載した独立した検出価値に基づく暫定的な保持判断であり、全リポジトリに同一の代替が存在しないことを証明するものではない。テストは実行していない。

## 変更Path

- なし

## 検証

- 静的なファイル閲覧のみ: 対象11宣言、内部ループの入力、CI設定と関連統合テストを確認。依頼に従いテスト実行なし。

## Findings

- 報告（未検証）: 対象: tests/unit/runner-availability.test.ts。11件の top-level test()、動的な test() 登録なし。通常の1ファイル実行では11ケースに加え、1行目の import が別ファイル tests/unit/runner-availability-module-boundary.test.ts の7宣言も登録する。後者は今回の分類対象外。CIのcompiled test探索はその別ファイルも独立して発見するため、通常のnode --testファイル単位の分離実行ではその7件はimport経由と直接実行の双方で走る構成。実行結果は未確認。
- 報告（未検証）: tests/unit/runner-availability.test.ts:18 — A — availability read requires a fresh current-generation Session for PAUSED as well as AVAILABLE without changing intent。status=[PAUSED, AVAILABLE, OFFLINE] × intent/reason=[ENABLED/NOT_READY, MANUALLY_PAUSED/MANUAL_PAUSE, UNCONFIGURED/SETUP_REQUIRED] × connected=[false,true] の18反復。30秒以内かつ未来でない現行generationのCONNECTED/closedAt nullを問い合わせること、応答status/intent/reason/versionとRunner不変を検査。tests/integration/runner-availability.test.ts:139 はPAUSEDに限定した実DB検査で、AVAILABLE/OFFLINEを含む18通りと同一ではない。
- 報告（未検証）: tests/unit/runner-availability.test.ts:52 — A — strict bodies reject caller identity, local paths, state, extra keys and invalid versions。有効なWeb/Device 3入力の受理、追加キー ownerUserId/localRoot/status/token/hostname を両parserで拒否、expectedVersion=[-1,0.1,NaN,"0",MAX_SAFE_INTEGER+1]、負generation、COMPLETE_SETUPへのsessionId、未知action、getterを拒否。信頼境界の入力検証を検出。
- 報告（未検証）: tests/unit/runner-availability.test.ts:67 — A — READY is exclusive to confirmed enabled AVAILABLE; revoked and unknown states fail closed。READY、intent=[UNCONFIGURED,MANUALLY_PAUSED] のreasonとPAUSED、未setup、OFFLINE、status=[REVOKED,DISABLED,UNKNOWN] の拒否を検査。表示契約と未知状態でのfail-closedを検出。
- 報告（未検証）: tests/unit/runner-availability.test.ts:84 — A — Owner session and CSRF protect writes; owner comes only from session; GET and failures are no-store。空cookie 401、異origin/不正CSRF 403、偽ownerフィールド400、拒否時の非呼出、session由来ownerを伴う成功、成功のno-store、GET 200、REJECTED status=[403,404,409] のstatus/no-store/errorを検査。GETのno-storeは名前にあるが実際にはassertされていない。
- 報告（未検証）: tests/unit/runner-availability.test.ts:112 — A — Device route requires configured HTTPS and Bearer, rejects extra body keys and hides internal failures。Bearer欠落401、余分なlocalRoot 400と未呼出、成功の200/no-store/body、HTTP設定503、REJECTED status=[403,404,409] の応答、例外503で詳細非露出を検査。
- 報告（未検証）: tests/unit/runner-availability.test.ts:136 — A — device authentication outcomes roll back and dependency errors cannot impersonate denial。verify=[認証失敗, 別runner VERIFIED, 偽装認証例外, 一般例外] に対しHTTP=[401,401,503,503]、模擬transactionのcommit数2/rollback数4を検査。認証拒否と障害の区別とrollback経路の検出であり、実DB rollbackの証明ではない。
- 報告（未検証）: tests/unit/runner-availability.test.ts:159 — A — cleanup read failures abort availability instead of reporting a normal paused state。cleanup対象のtask読取がproject-scope-denied風の例外を投げると、availability readが正規PAUSEDではなく固定store_unavailable errorを返すことを検査。
- 報告（未検証）: tests/unit/runner-availability.test.ts:174 — A — savepoint and commit failures never turn a denial into an HTTP rejection。failAt=[SAVEPOINT,ROLLBACK,RELEASE,COMMIT] で403/409風の例外を注入し、常に503かつSQL呼出があることを検査。障害を認可拒否に偽装させない検出で、SQLやcommitはmock。
- 報告（未検証）: tests/unit/runner-availability.test.ts:193 — A — transaction conflicts retain phase-specific retries and final outcomes。P2034をphase=[starting,savepoint,operation,rollback,release,commit] に注入。starting/operationは409、それ以外503、savepoint/rollback/releaseは1回、その他は3回のattemptを検査。復旧とfail-closedの異なる障害位置を扱う。
- 報告（未検証）: tests/unit/runner-availability.test.ts:219 — A — raw query SQL states retain conflict retry and response behavior。P2010 meta SQL stateと期待値は[(40001,409,3),(40P01,409,3),(23505,503,1)]。serialization/deadlockとその他を区別する公開HTTP結果と再試行を検査。
- 報告（未検証）: tests/unit/runner-availability.test.ts:235 — A — forged availability messages from dependencies remain unavailable。内部依存のSQL例外messageにstatus=[403,404,409] を埋め込み、Device routeが常に503にすることを検査。別の tests/unit/runner-availability-module-boundary.test.ts:15 はWeb GET・異なるmodule境界なので、同一の入力境界と故障を検出するBの代替とは断定しない。
- 報告（未検証）: CI到達性: .github/workflows/ci.yml:3-5,33-39 でPRと手動実行のcheckがnpm run checkを呼ぶ。package.json:45,51-53 のbuildとtest:run:regular、tsconfig.control-plane-tests.json:38-50 の明示include、scripts/quality/run-compiled-tests.ts:44-53,71-85,98-125 のcompiled test探索とnode --test呼出により対象は通常チェックに入る構成。scripts/quality/database-gate-test-paths.ts:11-13,141-153 の除外はintegrationパスのみで、このunitファイルには適用されない。対象の11件にskip条件はない。実行状態と検出価値は別軸で、CI構成上の到達性は実際の成功・実行済みを意味しない。
- 報告（未検証）: 基準コミット926772ffe2e8b13644de942190671860012db6c7は依頼の前提として受領。提示された開始時statusは短縮HEAD 926772fでcleanだが、今回git履歴や現在のワークツリー状態を実測していないため、完全なHEAD一致や後続変更の不存在は未検証。

## Follow-up

- なし
