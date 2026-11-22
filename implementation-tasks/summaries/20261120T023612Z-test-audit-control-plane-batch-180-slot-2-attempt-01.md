# test-audit-control-plane-batch-180 実行Summary

- Task: test-audit-control-plane-batch-180
- Worker: slot-2
- Attempt: 84d10101-cdbd-43a1-93cf-64243f4155da
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-20T02:36:12.106Z

## 実行結果

静的監査: 2ファイルの16宣言・16登録テストを分類。A=4、U=12、B/C/D/E/F=0。ループはテスト登録ではなく各テスト内の複数入力検証。実行・ファイル変更なし。実行可能性とテスト価値は別軸として評価した。

## 変更Path

- なし

## 検証

- 静的読取: 対象2ファイル、package.json、.github/workflows/ci.yml、tsconfigとrunner実装、関連テスト: 完了。テストやコマンドの実行は契約により行っていない。

## Findings

- 報告（未検証）: CI入口: .github/workflows/ci.yml:18-39 のcheckはPRとworkflow_dispatchで npm run check を実行。package.json:22,45,51-53 は3 build targetのコンパイル後、regular runnerを起動する。tsconfig.repository-maintenance.json:28-35 はrun-compiled-testsを含む。tsconfig.control-plane-tests.json:49 はrunner-availability.test.tsを含み、その tests/unit/runner-availability.test.ts:1 が対象module-boundaryファイルを副作用importする。scripts/quality/run-compiled-tests.ts:13-19,44-60,81-86,98-122 は3 targetの.test.jsを発見しDB Gateだけを除外するため、正常なビルドと先行step成功を前提に両ファイルはregular CIで実行対象。Dとする根拠はない。対象ファイルは直接includeされなくてもimport経由でコンパイル・登録される。
- 報告（未検証）: tests/unit/run-compiled-tests.test.ts:63 U — source/compiled gateパスが正規化後に重複した場合、対象パス付きで例外になることを検査。CI gateの欠落防止に関係するが、Aの製品契約・重要ユーザーフローへの該当と唯一性は未確認。
- 報告（未検証）: tests/unit/run-compiled-tests.test.ts:78 U — sourceとcompiled形式およびworkflow由来のgateをsource suffixへ正規化し、ソートすることをdeepEqualで検査。分類に必要な独自の製品上の境界は未確定。
- 報告（未検証）: tests/unit/run-compiled-tests.test.ts:94 U — 異なるdist targetのgate 2件を除外し、unitと非gate integrationをソートして残すことを検査。162行のrunner経由テストは同一入力・結果をすべて覆わないためBとは断定しない。
- 報告（未検証）: tests/unit/run-compiled-tests.test.ts:128 U — 1登録内でaction欠落、unitパス指定、dist/../経路の3ケースがそれぞれ例外となることを検査。gate設定のfail-closed性は確認するが、製品契約としてのA該当は未確定。
- 報告（未検証）: tests/unit/run-compiled-tests.test.ts:162 U — 仮のaction定義と実ファイルを使いregular modeがgateのみ除外し、残るintegrationとunitをspawn引数に渡すことと終了コード0を検査。CI実行品質に関係するがA該当は未確定。
- 報告（未検証）: tests/unit/run-compiled-tests.test.ts:202 U — 3つの正規dist targetを実行し、2つのlocal delivery evidence配下のstale testを選ばないことを検査。CI runnerの選択仕様でありA該当は未確定。
- 報告（未検証）: tests/unit/run-compiled-tests.test.ts:223 U — gate除外で対象ゼロなら終了コード1、spawn未呼出しを検査。空の成功を防ぐCI安全策だが製品上のA該当は未確定。
- 報告（未検証）: tests/unit/run-compiled-tests.test.ts:253 U — 1登録でworkflow欠落、無関係なenv、空のリスト、安全でない../、actionとの重複の5入力を逐次検査し、いずれもdatabase gate例外を要求。A該当は未確定。
- 報告（未検証）: tests/unit/run-compiled-tests.test.ts:270 U — 実CI定義の専用intake job、4パス、runner setup、bootstrapを文字列検査し、コピーした設定を使ってregularの除外と通常モードの保持を検査。CI定義変更に敏感だが、独立した保証や重複の程度が未確定。workflow_dispatch専用gateの存在を検査するので、PRでそのgateが実行されることまでは保証しない（.github/workflows/ci.yml:112-151）。
- 報告（未検証）: tests/unit/runner-availability-module-boundary.test.ts:15 A — 別ロードしたweb routeに偽装された403/404/409のErrorを依存先から投げさせ、3入力ともHTTP 503と固定error bodyを確認。信頼できない例外を認可結果に偽装させない境界。tests/unit/runner-availability.test.ts:235-245 はdevice側での類似検査だがweb routeという入力境界とJSON検査が異なる。
- 報告（未検証）: tests/unit/runner-availability-module-boundary.test.ts:28 A — 独立ロードされた実authentication・availability・device HTTP routeでcredential行なしの場合に401、savepoint rollback/releaseを検査。認証拒否がモジュール境界を越えることを確認するが、DBはmockで実DB atomicityの証拠ではない。
- 報告（未検証）: tests/unit/runner-availability-module-boundary.test.ts:46 A — 別ロードされたcompiled module間でmismatch/revoked/expiredは401、database/clock/hmac障害は503を返し、各credential読取が1回であることを検査。認証拒否とインフラ障害の区別を検出する。6ケースは1テスト内ループ、実DBではない。
- 報告（未検証）: tests/unit/runner-availability-module-boundary.test.ts:77 A — 別compiled moduleのdevice routeで所有者不一致時403、fence 1回、模擬commit stateが元に戻ること、savepoint操作順を検査。認可拒否時の状態復元を検出するが、実PostgreSQLのトランザクション保証を単独で証明しない。
- 報告（未検証）: tests/unit/runner-availability-module-boundary.test.ts:105 U — 不正なFinalizer設定と利用不可adapterのcommit/push/draftPrについて、固定されたnative error・cause無しを検査し、送信回数0を確認。安全停止に関係する一方、3操作は別adapter上であり最後のsends=0はそれらの送信抑止を単独では実証しない。重要契約と他テストとの重複は未確定。
- 報告（未検証）: tests/unit/runner-availability-module-boundary.test.ts:134 U — fresh error、native prototype、偽造と継承によるbrand不成立、own keys、code/nameの属性、message属性、非freeze、diagnosticの保持と省略を検査。偽造拒否は安全境界に関係し得る一方、属性やkey順は実装詳細の可能性がある。tests/unit/awop-05-11-c1-task-transport.test.ts:241-286 は偽装errorを経由した処理を検査するが同一の全assertionを代替しないためBとは断定しない。
- 報告（未検証）: tests/unit/runner-availability-module-boundary.test.ts:160 U — 3つの既知codeの正確なmessageと、引数なし・undefined・null・UNKNOWN・0・toString禁止object・Symbolに対するfallback message/codeを検査。公開契約か内部実装詳細か、代替検査の有無は未確定。
- 報告（未検証）: 登録数の補足: 両ファイルともトップレベルtest宣言はそれぞれ9件と7件、合計16件。動的にtest()を呼ぶループはなく、実行時の登録ケースも合計16件（上記CIの正常ビルド前提）。ループ内検証はrun-compiled-tests.test.ts:253 の5入力、:270 の4パス、runner-availability-module-boundary.test.ts:15 の3 status、:46 の6 scenario、:105 の3操作、:134 の2 property、:160 の3既知codeと7 fallback引数。途中でassertが失敗した場合は同一テスト内の後続パラメータは実行されない。
- 報告（未検証）: baseline 926772ffe2e8b13644de942190671860012db6c7 は依頼者側の指定値。独立したHEAD比較手段を使用しておらず、対象がそのコミットと一致することは未検証。後続変更を示す証拠も確認していない。

## Follow-up

- なし
