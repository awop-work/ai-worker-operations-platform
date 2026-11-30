# test-case-audit2-web-settings-api-reanalysis 実行Summary

- Task: test-case-audit2-web-settings-api-reanalysis
- Worker: slot-3
- Attempt: 9605878c-d873-45f6-b24e-8261b469c7e4
- Outcome: completed
- Execution Repository: web
- Updated At: 2026-11-18T17:08:16.590Z

## 実行結果

固定コミット bf75211f7c29143edc6ad84e885b56c76a5d126a の指定30宣言を判定した。残す23件、削除可5件、統合後削除可2件。製品・テストへの変更やテスト実行は行っていない。

## 変更Path

- なし

## 検証

- CASE|tests/project-settings/api.test.ts|85|残す|設定応答の取得不能状態と値が矛盾すると、不明な設定を有効値や空一覧として扱うおそれがある。自動設定、Repository、配布情報の各分岐を検証している|src/app/project-settings/project-settings-api.ts:395,533,764,796; src/app/project-settings/project-settings.tsx:1027: 確認済み
- CASE|tests/project-settings/api.test.ts|223|残す|DashboardのRepository取得で管理者向け追加読取が発生すると、不要な拒否や待機で一覧が使えなくなり得る。全設定側の並行読取と取得対象も確認する|src/app/project-dashboard/project-dashboard.tsx:939; src/app/project-settings/project-settings-api.ts:1335,1366: 確認済み
- CASE|tests/project-settings/api.test.ts|276|残す|設定本体またはPROJECT_VIEWが403の場合に設定読取を拒否できないと、アクセス拒否を通常の取得失敗と取り違える|src/app/project-settings/project-settings-api.ts:1094,1143,1335; src/app/project-settings/project-settings.tsx:1186: 確認済み
- CASE|tests/project-settings/api.test.ts|298|残す|片方の管理操作だけ403となる場合、他の操作まで無効化すると利用可能な管理操作が失われる|src/app/project-settings/project-settings-api.ts:1109; tests/project-settings/api.test.ts:317: 確認済み
- CASE|tests/project-settings/api.test.ts|317|残す|管理権限の取得障害や不正応答を403と誤認すると、権限なしと表示して障害を隠す|src/app/project-settings/project-settings-api.ts:1052,1109,1143; tests/project-settings/api.test.ts:298: 確認済み
- CASE|tests/project-settings/api.test.ts|338|残す|既定clientが実際のfetchで403・成功・503を正しく伝えないと設定画面やDashboardの読取が壊れる。注入clientだけのテストでは既定接続を通らない|src/app/project-settings/project-settings-api.ts:1324,1366; src/browser/api-client.ts:27,30; tests/project-settings/api.test.ts:276: 確認済み
- CASE|tests/project-settings/api.test.ts|368|残す|参加者と招待の読取が成功、空、拒否、障害に分かれる場合、混同すると空一覧や全画面障害として誤表示される|src/app/project-settings/project-settings-api.ts:1060,1077,1359; src/app/project-settings/project-settings.tsx:272,912; requirements/09-interface-and-artifacts.md:160: 確認済み
- CASE|tests/project-settings/api.test.ts|416|削除可|追加Role一覧parserは製品の読取経路から呼ばれず、現行要件も作成・計画用追加Roleを設けない。画面の参加者表示や権限判定に影響しない|src/app/project-settings/project-settings-api.ts:705,1335; requirements/02-project-access.md:83,87; requirements/09-interface-and-artifacts.md:71: 確認済み
- CASE|tests/project-settings/api.test.ts|440|残す|作成者マーカーが欠落またはboolean以外の場合、作成者の管理Roleを変更できる表示になる故障を防ぐ|src/app/project-settings/project-settings-api.ts:589,650; src/app/project-settings/project-settings.tsx:706,923; requirements/02-project-access.md:77: 確認済み
- CASE|tests/project-settings/api.test.ts|466|削除可|廃止済み追加Roleの更新メソッドは現行UIから呼ばれない。送信前拒否が壊れても現在の利用者操作には到達しない|src/app/project-settings/project-settings-api.ts:1413; src/app/project-settings/project-settings.tsx:709; requirements/02-project-access.md:83,87: 確認済み
- CASE|tests/project-settings/api.test.ts|496|残す|自動設定変更で対象Project、設定値、確認version、CSRFが正しく送られないと変更が失敗するか古い設定を更新する|src/app/project-settings/project-settings-api.ts:1376; src/app/project-settings/project-settings.tsx:1269; tests/project-settings/render.integration.test.ts:1316: 確認済み
- CASE|tests/project-settings/api.test.ts|531|残す|Repository登録時にURL、対象ProjectまたはCSRFが欠落すると登録できず、初期解析の予約にも進めない|src/app/project-settings/project-settings-api.ts:1383; src/app/project-settings/project-settings.tsx:333; requirements/09-interface-and-artifacts.md:87: 確認済み
- CASE|tests/project-settings/api.test.ts|572|残す|既登録Repositoryの409が専用の競合として扱われないと、利用者に登録競合を案内できない。専用コード化は他Project情報を表示へ渡さない境界にもなる|src/app/project-settings/project-settings-api.ts:1171,1383; requirements/02-project-access.md:42: 確認済み
- CASE|tests/project-settings/api.test.ts|593|残す|自動設定変更の409がversion競合として伝わらないと、画面の再取得・再試行経路に進めない|src/app/project-settings/project-settings-api.ts:1153,1376; tests/project-settings/render.integration.test.ts:1316: 確認済み
- CASE|tests/project-settings/api.test.ts|613|削除可|追加Role更新に対する409・403は現行UIから到達しない。管理用Roleの実操作は別メソッドであり、この宣言はその経路を検証しない|src/app/project-settings/project-settings-api.ts:1406,1413; src/app/project-settings/project-settings.tsx:709; requirements/02-project-access.md:83: 確認済み
- CASE|tests/project-settings/api.test.ts|639|残す|管理用Role変更と招待発行の対象、本文、CSRFが誤ると利用者操作が失敗する。追加Roleと招待取消の部分は現行画面経路ではないが、宣言全体を削除すると実経路の契約検証も失う|src/app/project-settings/project-settings-api.ts:1406,1432; src/app/project-settings/project-settings.tsx:709,728; requirements/02-project-access.md:53,81: 確認済み
- CASE|tests/project-settings/api.test.ts|765|削除可|招待取消メソッドは現行UIから呼ばれない。共通のINVITE_CONFLICT変換は別テストでも観測されるが、そのテストも取消経由であり招待発行の実経路の代替とは扱わない|src/app/project-settings/project-settings-api.ts:1193,1432,1439; src/app/project-settings/project-settings.tsx:728; tests/project-settings/api.test.ts:1132: 確認済み
- CASE|tests/project-settings/api.test.ts|789|残す|参加者削除の確認snapshot、対象ID・表示名・両version・CSRFの送信が壊れると、確認した対象の削除や安全な競合検出ができない|src/app/project-settings/project-settings-api.ts:1473,1480; src/app/project-settings/project-settings.tsx:796,855; requirements/02-project-access.md:133: 確認済み
- CASE|tests/project-settings/api.test.ts|857|残す|最後の管理者の削除がServerで拒否された際に成功扱いすると、画面が実際の状態と食い違う|src/app/project-settings/project-settings-api.ts:1480; src/app/project-settings/project-settings.tsx:855; requirements/02-project-access.md:133: 確認済み
- CASE|tests/project-settings/api.test.ts|892|統合後削除可|削除確認snapshotを再取得せず送る検査は988と重なる。ただし成功結果、GET・DELETEのpathとCSRFは988にないため、それらを988へ追加してから削除する|tests/project-settings/api.test.ts:926,988; src/app/project-settings/project-settings-api.ts:1446,1453: 確認済み
- CASE|tests/project-settings/api.test.ts|949|残す|Serverが処理中の安全拒否または削除未完了を返した際、成功表示すると実データが残ったまま削除済みと誤認する|src/app/project-settings/project-settings-api.ts:1453; src/app/project-settings/project-removal.tsx:121,266; requirements/02-project-access.md:129,131: 確認済み
- CASE|tests/project-settings/api.test.ts|988|残す|確認後にProject versionが変わった場合、確認時のversionを送りServerの競合を画面へ伝える必要がある。892の成功経路とは異なる|src/app/project-settings/project-settings-api.ts:1453; src/app/project-settings/project-removal.tsx:220,266; tests/project-settings/render.integration.test.ts:733: 確認済み
- CASE|tests/project-settings/api.test.ts|1035|残す|招待発行の実HTTP 403でCSRF拒否と権限拒否を混同すると、再読み込みと権限確認の案内が逆になる|src/browser/api-client.ts:52,67,96; src/app/project-settings/project-settings-api.ts:1193,1432; src/app/project-settings/project-settings.tsx:164: 確認済み
- CASE|tests/project-settings/api.test.ts|1050|残す|Repository連携解除時の対象・CSRFや応答のProject、Repository、状態を誤認すると、解除されていない対象を成功扱いし得る|src/app/project-settings/project-settings-api.ts:1390; src/app/project-settings/repository-disconnection.tsx:69; tests/project-settings/render.integration.test.ts:1596: 確認済み
- CASE|tests/project-settings/api.test.ts|1070|残す|解除操作の安全拒否、権限拒否、障害を誤分類すると失敗理由や再試行が不適切になる|src/app/project-settings/project-settings-api.ts:1187,1390; src/app/project-settings/repository-disconnection.tsx:75; tests/project-settings/render.integration.test.ts:1636: 確認済み
- CASE|tests/project-settings/api.test.ts|1077|残す|登録時の基準Branch不存在、remote到達不能、検証障害を実HTTP本文から失うと、利用者は修正や再試行の適切な案内を受けられない|src/browser/api-client.ts:67; src/app/project-settings/project-settings-api.ts:1171,1383; tests/project-settings/render.integration.test.ts:1765: 確認済み
- CASE|tests/project-settings/api.test.ts|1090|残す|設定本体が403でも別読取が応答しない場合、全読取を待つ実装では拒否画面が出ず読み込みが終わらない|src/app/project-settings/project-settings-api.ts:1056,1335; tests/project-settings/api.test.ts:276: 確認済み
- CASE|tests/project-settings/api.test.ts|1108|残す|管理権限の一方が障害、他方が無応答の場合、全権限の完了を待つと設定画面が障害を表示できない|src/app/project-settings/project-settings-api.ts:1094,1121,1335; tests/project-settings/api.test.ts:317: 確認済み
- CASE|tests/project-settings/api.test.ts|1132|統合後削除可|取消メソッド自体はUIから呼ばれないが、既定clientにDELETE・PATCHがないため共通fallbackはRepository解除や自動設定変更で実際に使われる。取消経由で検証しているmethod、cookie、CSRF、不正JSONと失敗分類を1050または496の実製品経路へ移してから削除する|src/browser/api-client.ts:86; src/app/project-settings/project-settings-api.ts:966,1376,1390,1439; tests/project-settings/api.test.ts:496,1050: 確認済み
- CASE|tests/project-settings/logic.test.ts|52|削除可|Repository引数を省いたview生成の既定値を検査するが、製品の唯一の生成経路は取得したrepositoriesを必ず渡す。取得不能の実経路はAPIと画面のテストで扱う|src/app/project-settings/project-settings-api.ts:1359; src/app/project-settings/project-settings-logic.ts:380; tests/project-settings/api.test.ts:223; tests/project-settings/render.integration.test.ts:1084: 確認済み

## Findings

- 報告（未検証）: 観測: 現行UIには追加Role更新と招待取消の呼出しがない一方、共通mutation fallbackは自動設定変更とRepository連携解除で使われる。
- 報告（未検証）: 提案: 892と1132は、各CASEに記した検証を具体的な代替先へ移してから削除する。639は実経路の検証を含むため宣言全体を残す。
- 報告（未検証）: 未解決事項: なし。判定は指定された固定コミットと読み取り範囲に限定した。

## Follow-up

- なし
