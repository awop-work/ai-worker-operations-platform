# test-audit-control-plane-batch-002 実行Summary

- Task: test-audit-control-plane-batch-002
- Worker: slot-1
- Attempt: e5bc1f7f-c9a3-44b0-b2d3-3ba74fc55ee3
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-19T14:32:25.949Z

## 実行結果

静的に18件のtest宣言を分類: A=13、B=0、C=2、D=0、E=0、F=0、U=3。分類単位は宣言であり、ループ内のケースや個別assertionではない。Aは確認できた固有の重要な検出点に基づく暫定評価で、リポジトリ全体の重複不存在を証明したものではない。実行状況と検出価値は別軸であり、CI対象であっても低価値なassertionはあり得る。テスト実行・ファイル変更・外部接続はしていない。

## 変更Path

- なし

## 検証

- 静的確認: 対象2ファイル、package.json、tsconfig.control-plane-tests.json、.github/workflows/ci.yml、scripts/quality/run-compiled-tests.ts、scripts/quality/database-gate-test-paths.ts、関連routeおよび要件: 18宣言を目視確認。テストは契約により未実行。CIは設定上の対象であり実行履歴は未確認。

## Findings

- 報告（未検証）: CI入口: .github/workflows/ci.yml:18-39 のPR／手動実行checkは RUN_DATABASE_INTEGRATION=0 で npm run check を呼ぶ。package.json:51-53 と tsconfig.control-plane-tests.json:76-78 は両ファイルをビルド対象に含める。scripts/quality/run-compiled-tests.ts:44-60,80-86,98-105,119-125 はコンパイル済み .test.js を発見し実行する。scripts/quality/database-gate-test-paths.ts:11-13,126-151 の除外対象は tests/integration 配下に限られるため、両ファイルは通常チェックの対象となる設計。実際のCI成功や実行結果は未確認。
- 報告（未検証）: tests/baseline-analysis-api/production-dependencies.test.ts:33「production analysis rejects invalid authorization, operation and origin dependencies」— U。7種の不正依存を実POST入口で503、正常依存を403と確認。Production構成のfail-closedに価値はあるが、同じ入力・結果・故障を検出する他テストとの重複や固有性は未確定。
- 報告（未検証）: tests/baseline-analysis-api/production-dependencies.test.ts:46「production analysis refuses accessors without executing them」— A。不正なauthenticate accessorを実行せず503を返すこととgetter呼出し0を実POST入口で確認。意図せぬ副作用を伴う依存注入の拒否を検出する。
- 報告（未検証）: tests/baseline-analysis-api/production-dependencies.test.ts:55「production draft rejects invalid authorization, operation, origin and clock dependencies」— U。5種の不正構成でnull、正常構成で非nullを確認。Production draft依存の検証だが直接の依存読取境界であり、他の同一境界の代替の有無や固有性は未確定。
- 報告（未検証）: tests/baseline-analysis-api/production-dependencies.test.ts:67「production draft preserves repository priority and repeated property reads」— C。repositoryオブジェクト選択に加え、6プロパティを2回読む厳密な順序と、不正authenticate時には読まないことをassert。少なくとも2回の読取回数・順序はprivate実装詳細で、テスト全体を単純削除する前に選択優先の必要性を分離して判断する。
- 報告（未検証）: tests/baseline-analysis-api/route.test.ts:300「initial-analysis POST is Admin-only, read-only, and redacts source metadata」— A。正常POSTの202、readOnly、binding ID、source digest・commit・taskId非露出、1回のstartを確認し、入力へのtaskId追加を400で拒否する。名前だけではAdmin拒否を証明せず、その拒否は同ファイル:422で別途確認。
- 報告（未検証）: tests/baseline-analysis-api/route.test.ts:363「initial-analysis POST exposes a claimed Draft for safe resumption」— A。RESUMABLE結果を200と完全な公開レスポンスに変換し、draft ID/status、readOnly、resumableおよび1回の委譲を確認する回復フロー。
- 報告（未検証）: tests/baseline-analysis-api/route.test.ts:422「initial-analysis POST rejects missing CSRF and a non-Admin membership」— A。CSRF欠落とMEMBERによる開始をそれぞれ403にする認可境界。下位操作の未呼出し自体はassertしていない。
- 報告（未検証）: tests/baseline-analysis-api/route.test.ts:487「both initial-analysis outcomes reject malformed shared bindings through POST」— A。STARTED／RESUMABLEそれぞれに19種の不正patch、version欠落およびgetterを投入。patchごとに503、公開エラーとno-storeを確認し、欠落・getterでは503を確認する。getterは実行されればassert.fail。
- 報告（未検証）: tests/baseline-analysis-api/route.test.ts:518「both initial-analysis outcomes preserve optional Task and Map version boundaries and allowlists」— A。両outcome×task有無の4ケースで200／202と完全な許可リストを比較し、非公開source等の除外、optional taskとmap versionの端点値を検出。
- 報告（未検証）: tests/baseline-analysis-api/route.test.ts:544「initial-analysis expiry and Draft validation remain outcome-specific」— A。STARTEDでは4種の不正expiry拒否と上書きされたtoISOStringを持つDateの受理、RESUMABLEでは3つの有効statusと4種の不正draft拒否を確認。コピーによるシリアライズのassertは実装依存の側面がある。
- 報告（未検証）: tests/baseline-analysis-api/route.test.ts:564「initial-analysis refuses early before capability effects and preserves exception priority」— C。両outcomeで不正フィールド優先の503、改変したArray.someの例外伝播、およびDENIED／UNKNOWNのoutcome descriptor読取回数をassert。主に内部評価順序・読取回数と例外優先を固定する。503自体は:487にもあるが同一の副作用付き入力ではないためBとはしていない。
- 報告（未検証）: tests/baseline-analysis-api/route.test.ts:591「Draft read/edit/submit/confirm uses Project scope, actor audit, and stale-state guards」— A。GETとtaskless content、PATCH時のprojectContext・actor・auditEvent、提出、MEMBER確定拒否、ADMIN確定、重複要求409を一連で確認。repositoryはインメモリ模擬であり、実DBの原子性や監査永続化は証明しない。最後の409は古いversionと確定済み状態が同時に存在し、どちら単独を検出したかは区別できない。
- 報告（未検証）: tests/baseline-analysis-api/route.test.ts:692「Draft route maps issued repository conflicts and rejects forged errors」— A。正規発行のversion／state／analyst conflictを409／409／403へ、同じcodeを持つ偽Error・偽オブジェクト4例を503へ変換し、エラーコードと元draft不変を確認する。
- 報告（未検証）: tests/baseline-analysis-api/route.test.ts:723「Draft detail accepts bracketed repository-relative code graph paths」— U。角括弧を含むdirectory／file／edge／scopeをパースし、GETでcodeGraph.analyzedPathsを保持、mutationなしを確認。ユーザー向け経路回帰として有益だが、同一GET境界での代替や固有性の証拠が不十分。
- 報告（未検証）: tests/baseline-analysis-api/route.test.ts:760「Draft route rejects unauthenticated reads and Viewer confirmation」— A。cookieなしGETの403とVIEWER確定の403・専用コード・mutationなしを確認。authenticate mock自体は常にsessionを返すため、cookieがない入口の拒否であり、authenticateがnullを返す失効セッションのテストではない（route-shared.ts:259-274）。
- 報告（未検証）: tests/baseline-analysis-api/route.test.ts:790「Draft route fails closed for cross-project and malformed taskful/taskless content references」— A。異なるproject paramsで503、task有無や絶対パス・機微値の5種の不正contentのGETで503、不正PATCHで400およびmutationなしを確認。cross-project caseは固定の認可mockとの不一致であり、実DB間の分離を実証するものではない。
- 報告（未検証）: tests/baseline-analysis-api/route.test.ts:834「initial analysis keeps non-Admin priority and rejects malformed ALLOWED envelopes before I/O」— A。9種のproject/user/context/operation/version/role不整合に対して403または503、readinessとstartの未実行を確認。descriptorの検査順序は付随する実装詳細で、認可不整合時のI/O遮断が主な価値。
- 報告（未検証）: tests/baseline-analysis-api/route.test.ts:877「Draft ALLOWED validation preserves version-before-subject reads and stops repository I/O」— A。9種の不正ALLOWED envelopeに503、read/history・mutationなしを確認。versionやsubjectのproperty読取順序のassertは付随する実装詳細で、認可検証失敗時のリポジトリI/O遮断が主な価値。
- 報告（未検証）: 要件根拠: spec側 requirements/08-maps.md:130-146 は初期解析のAdmin開始、読み取り専用解析、Draft提出、Admin確定、失敗・競合時の後続停止と監査を規定する。A判定はこの重要性と各assertの境界を踏まえた判断で、全Aに別テスト不存在の網羅的証明があるという意味ではない。
- 報告（未検証）: 基準コミット 926772ffe2e8b13644de942190671860012db6c7 は依頼者提示。提供された開始時git状態の先頭コミット短縮IDは926772fだが、独立したHEAD／差分の検証手段は使用しておらず、後続変更の有無は確定できない。

## Follow-up

- Uの3宣言は、同一の入力境界・観測結果・故障を検出する具体的な代替テストを確認してから保持／統合を判断する。
- C判定の宣言は、重要なfail-closedやrepository選択の振る舞いまで削除しないよう、property読取回数・評価順序に関するassertionと分けて検討する。
