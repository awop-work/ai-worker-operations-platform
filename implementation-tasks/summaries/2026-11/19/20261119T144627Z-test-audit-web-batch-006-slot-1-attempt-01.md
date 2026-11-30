# test-audit-web-batch-006 実行Summary

- Task: test-audit-web-batch-006
- Worker: slot-1
- Attempt: 3ba68f15-32f8-4c69-964e-4e17d15c1f2b
- Outcome: completed
- Execution Repository: web
- Updated At: 2026-11-19T14:46:27.640Z

## 実行結果

静的調査による分類: 17宣言、19ランタイムケース。A=17、U=2、B/C/D/E/F=0。テストは実行していない。分類は対象範囲で確認した証拠に基づき、重複や不要性を証明できないものはUとした。基準コミット5583733c9cd364f7ea29028c2b09e6de6e3f7992と現作業ツリーの一致は検証していない。

## 変更Path

- なし

## 検証

- 静的確認: package.json、tsconfig.test.json、tsconfig.test-render.json、.github/workflows/ci.yml、対象テスト、関連要件および代替候補テスト: 読取のみ。テストやCIは実行していない。コミット同一性は未検証。

## Findings

- 報告（未検証）: 実行経路: package.json:16-17 の npm test は dist-test/tests/*.test.js の直下のみを実行するため、対象2ファイルはこれ単独では実行されない。一方、.github/workflows/ci.yml:59-71 は npm run check の後、dist-test/tests 配下の深さ2以上の *.test.js を find して node --test に渡す。tsconfig.test.json:10-14 は対象をコンパイル対象に含む。CIの先行手順成功とRunner等が前提だが、条件が決して成立しない証拠はなく、Dには分類しない。実行経路とテスト価値は独立・重複し得る。実際のCI実行結果は未確認。
- 報告（未検証）: tests/human-gates/api.test.ts:80 — A: project-scoped一覧・dashboard取得・操作先とCSRF token、actor、RESUBMITの選択肢除外と履歴保持を検証。操作bodyの正確な内容はパスに連結されるものの正規表現で検証されていない。
- 報告（未検証）: tests/human-gates/api.test.ts:118 — A: 別ProjectのGate一覧をINVALID_RESPONSEとして拒否し、Project境界の取り違えを検出する。
- 報告（未検証）: tests/human-gates/api.test.ts:126 — U: 異なるGate IDの操作応答をINVALID_RESPONSEとする有用な境界検査と、resultプロパティを読む前に拒否する内部順序検査が一体。後者はC相当の可能性があるが、ケース全体をCと断定できない。
- 報告（未検証）: tests/human-gates/api.test.ts:150 — A: 実際のResponseとBrowser API Clientを通し、GET/POSTの不正JSON・非record成功と失敗HTTPの優先順位をHuman Gateの結果まで検証。1登録ケース内の8反復であり8ケースではない。値は(200,'{',INVALID_RESPONSE)、(200,'[]',INVALID_RESPONSE)、(401,'{',ACCESS_DENIED)、(403,'{',ACCESS_DENIED)、(409,'{',CONFLICT)、(400,'{',REQUEST_INVALID)、(422,'{',REQUEST_INVALID)、(503,'{',UNAVAILABLE)。tests/api-client.test.ts:130,151,163 は共通クライアントを検査するがHuman Gateへの結果変換まで同じ境界を検出せず、B/Eの根拠にしない。
- 報告（未検証）: tests/human-gates/api.test.ts:183 — A: 固定actor contextのない一覧をINVALID_RESPONSEとして拒否し、操作主体を欠く応答の境界を検証する。
- 報告（未検証）: tests/human-gates/api.test.ts:191 — A: currentApproverIdと履歴targetApproverIdのnull、空returnRequirementsの受理を検証。未割当・差戻しの契約との関係はspecのrequirements/07-conflict-and-gates.md:297-303にある。
- 報告（未検証）: tests/human-gates/api.test.ts:213 — A: 仕様競合の保存済みjudgmentTargetを推薦・根拠・影響・役割を含めて保持する。requirements/07-conflict-and-gates.md:166-168は判断材料の提示を要求する。
- 報告（未検証）: tests/human-gates/api.test.ts:233 — A: CSRF cookie不在時にCSRF_TOKEN_MISSINGを返し、POSTクライアントに到達しないことを確認する。これはBrowser側の防御でありサーバ認可の証明ではない。
- 報告（未検証）: tests/human-gates/api.test.ts:260 — A、生成ケース『mutation rejects a duplicate CSRF cookie before it reaches the client』: 同名cookieが2つの場合、CSRF_TOKEN_MISSINGかつPOSTなし。展開パラメータはlabel=duplicate、cookie=有効形式の同名値2個。
- 報告（未検証）: tests/human-gates/api.test.ts:260 — A、生成ケース『mutation rejects a invalid format CSRF cookie before it reaches the client』: 不正形式の値を拒否しPOSTしない。展開パラメータはlabel=invalid format、cookie=__awop_csrf=not-a-csrf-token。
- 報告（未検証）: tests/human-gates/api.test.ts:260 — A、生成ケース『mutation rejects a malformed CSRF cookie before it reaches the client』: 値の区切りがないcookieを拒否しPOSTしない。展開パラメータはlabel=malformed、cookie=__awop_csrf。
- 報告（未検証）: tests/human-gates/api.test.ts:284 — A: 同Project dashboardからTask名と人名を付与し承認者IDを維持、dashboard取得例外では空表示情報へフォールバックし、別Project dashboardの表示情報を混入させない。認可自体を証明するテストではない。
- 報告（未検証）: tests/human-gates/api.test.ts:313 — U: 想定外例外がHuman Gate固有エラーに偽装されずUNAVAILABLEとなることを検証するが、投げるProxyのプロパティ記述子アクセスに依存する特殊ケースの必須性・他テストとの重複は確認できない。
- 報告（未検証）: tests/human-gates/logic.test.ts:44 — A: actor未取得/null、別人、終了Gate、現承認者について編集と操作の可否を検証。UIのfail-closed動作であってサーバ側認可の保証ではない。
- 報告（未検証）: tests/human-gates/logic.test.ts:56 — A: サーバ提供choicesにないAPPROVEを不可、含まれるRETURNを可とする。requirements/07-conflict-and-gates.md:297の操作に対応する。
- 報告（未検証）: tests/human-gates/logic.test.ts:61 — A: RETURNで必須コメントのみ、および任意の追加詳細ありの両方を受け入れ、派生詳細を一律必須にしない。requirements/07-conflict-and-gates.md:303に対応。
- 報告（未検証）: tests/human-gates/logic.test.ts:76 — A: RESUBMITをBrowserの操作選択肢と認識しない。requirements/07-conflict-and-gates.md:307ではSupervisorが再提出する。api.test.ts:80も一覧の選択肢除外を確認するが、直接のchoice判定と一覧変換は同一入力境界ではない。
- 報告（未検証）: tests/human-gates/logic.test.ts:80 — A: ESCALATEの未割当、指定先あり、指定先なしCUSTOMのそれぞれについて送信可否を検証。requirements/07-conflict-and-gates.md:301に対応。
- 報告（未検証）: tests/human-gates/logic.test.ts:98 — A: 未割当Gateは現actorでも編集不可。requirements/07-conflict-and-gates.md:301の未割当中は判断不可という画面側の保護に対応する。
- 報告（未検証）: 集計: api.test.ts は11宣言から13ケース、logic.test.ts は6宣言から6ケース。api.test.ts:255-280 の3パラメータが唯一の登録時展開。api.test.ts:153-177の8反復はテスト内アサーションであり登録ケース数に加算しない。Aはapi 11・logic 6、Uはapi 2。B/Eは同一入力境界・観測結果・故障を検出する代替を確認できず、Fは互換性と動的参照を含む不要性を証明できないため付与していない。

## Follow-up

- なし
