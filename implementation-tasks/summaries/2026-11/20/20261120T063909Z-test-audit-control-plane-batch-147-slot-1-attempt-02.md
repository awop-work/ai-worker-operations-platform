# test-audit-control-plane-batch-147 実行Summary

- Task: test-audit-control-plane-batch-147
- Worker: slot-1
- Attempt: 7b47c7f2-c686-471c-8c81-fba6114d39a1
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-20T06:39:09.477Z

## 実行結果

静的な独立監査。対象は tests/unit/awop-09-21-c2-request-plan-control.test.ts。32のトップレベル test 宣言と5の t.test 宣言から、条件なく53トップレベル登録と55子登録、計108登録が生じる見込み。子を持つ6親を除いた102リーフの分類は A=97、U=5、B/C/D/E/F=0。Aは重要な境界を検出する保持候補であり、他の全テストとの厳密な唯一性までは未証明。登録数は実行結果ではなく静的計算。

## 変更Path

- なし

## 検証

- read-only inspection: target file, package.json, tsconfig.control-plane-tests.json, .github/workflows/ci.yml, compiled-test runner and database-gate filter: 静的確認のみ。テストやCIは実行していない。
- read-only inspection: spec/requirements/03-request-contract.md: Requester権限、Web/CLI、会話復旧の関連要件を確認。

## Findings

- 報告（未検証）: 実行と価値は別軸。CIの .github/workflows/ci.yml:18-39 はPRと手動実行のcheckで npm run check を実行し、package.json:51-53, tsconfig.control-plane-tests.json:69 および scripts/quality/run-compiled-tests.ts:44-60,71-125 により本ファイルをコンパイルして収集する。scripts/quality/database-gate-test-paths.ts:11-13,126-151 の除外対象はintegrationパスなので、このunitファイルは除外されない。実際のCI成功や到達は未確認。未実行というDの根拠はない。
- 報告（未検証）: 要件根拠: spec/requirements/03-request-contract.md:27-29,70-80 はRequester/Assigneeの計画権限、Web/CLIの共通規則、Runner不在時の会話保持と再取得を規定する。以下の行番号はすべて対象ファイル相対。内部ループは独立したNode test登録ではなく、失敗時は後続の反復が実行されない。
- 報告（未検証）: 84 U: 空の認可済み会話をIDLEで読み、permission読取1回・コマンド作成0回。IDLE自体の重複と呼出回数の価値は未確認。
- 報告（未検証）: 91 A: 保存済みメッセージをUNSENTとし、Runner不在時のretryをWAITING/RUNNER_UNAVAILABLEとしてコマンドを作成しない。
- 報告（未検証）: 104 A×8: fence=owner, withdrawn, membership, left, role, generation, permission, message。各登録内でread/retry両方がnullかつ書込み0、permission/message以外は権限読取前に停止。認可・失効・古いメッセージの各境界。
- 報告（未検証）: 114 A: 検証後のコマンド保存例外でretryが失敗し、内部エラー文を隠し、staleと誤分類せず模擬transactionをabortする。実DBのrollbackは検証していない。
- 報告（未検証）: 161 A×4: change=binding-missing, binding-replaced, context-missing, context-version。再確認でnull・書込み0、前2つではcontext読取なし。binding読取回数など内部順序も付随して検査。
- 報告（未検証）: 197 U: C2 controlを欠くlegacy bridgeを本番runtime ownerが拒否する。旧bridgeの互換性と他の本番wiring検出との関係は未確認。
- 報告（未検証）: 207 U: デフォルトroute compositionがcreate/startRequest/appendMessage/approve関数を公開。型の存在のみで動作や本番起動は未検証、306との価値の差も要調査。
- 報告（未検証）: 224 A: 本番compositionの固定role認可でactive MEMBERはreapprovalへ進み、離脱membershipは拒否。
- 報告（未検証）: 306 U: 一時credential fixtureと模擬Prismaで本番runtimeを起動しC2 bridgeの3関数公開を確認。207より広い起動境界だが、機能の実動作は検証しておらず独自価値は未確認。
- 報告（未検証）: 541 A: WebとCLIの双方がRequester本人として送信され、entryPointとrequestVersionを維持。
- 報告（未検証）: 585 A×8: runner状態×初期テキスト有無の積。offline→RUNNER_OFFLINE、paused→RUNNER_PAUSED、unavailable/BUSY→RUNNER_UNAVAILABLE、inactive binding/DISABLED→PROJECT_BINDING_UNAVAILABLE；各々withText=false,true。全てWAITINGかつ送信なし。
- 報告（未検証）: 612 A: 保存済みreplyがstaleならappendはstale error、retryはnull、保存済みメッセージは残る。
- 報告（未検証）: 629 A: 同一メッセージkeyの再送をREPLAY、異payloadをduplicate拒否し、承認再送で送信commandは1つ、承認済みrequestVersionを維持。
- 報告（未検証）: 725 A: 1登録内でexact及びprojectId/requestId/actor/operation/contractVersionId/contractVersionNumber/requestVersion/payload変更を反復。exactはREPLAY、各変更はREJECTED、いずれも再送0。
- 報告（未検証）: 771 A×4: goal='Inspect the request'、'Inspect\tthe request\r\nPreserve authorization'、'Inspect the request\nPreserve authorization'、'Inspect the request\rPreserve authorization'。各ケースはgoalの完全保持と先頭行title、初回作成とreplay、workflowSource引渡し、旧contract stale拒否を併せて確認。
- 報告（未検証）: 883 U: local Plan mismatch時はgraph readerを呼ばずCONFLICT、同一時はgraph failureを伝播。観測可能な例外優先順位と内部読取順が混在し、これが必要な契約か未確認。
- 報告（未検証）: 919 親 A、925 子 A×12: lookup/mismatchは local×{exact replay, explicit task ID, task kind}、repository×{exact replay, explicit task ID, task kind, dependency graph}、create conflict×同4種、storage failure×{exact replay}。canonical task kind、明示/派生ID、scope、依存、replay/conflict、競合後再読込、無関係storage failure伝播を検査。local/repository exactは派生ID衝突拒否、local exactは依存変更拒否も検査。呼出順のアサーションは内部詳細だが、各子には意味ある結果検査もある。親登録は子の集約でリーフ件数には含めない。
- 報告（未検証）: 1027 A: 内容が同じ履歴タスクを依存関係で区別し、ID省略・並び替えをreplay、依存変更をconflictとする。
- 報告（未検証）: 1068 A: 現在proposal外の依存IDをINPUT_INVALIDとして拒否し、Plan作成しない。
- 報告（未検証）: 1124 A: 1登録内で INPUT_INVALID、PROJECT_SCOPE_DENIED、AUTHORIZATION_DENIED、STALE、IDENTITY_CONFLICT、STORE_UNAVAILABLEの6 ingress結果を各対応control errorに変換；成功reviewはresult IDを保持しconflict resolutionを1回呼ぶ。
- 報告（未検証）: 1186 A: 結果を受理して同じresult IDを再受理し、異なる現在sessionでSTALEを拒否。タイトルのduplicate rejectionとは異なり、assertionは同一result ID返却を検査する。
- 報告（未検証）: 1251 A: 1登録内のoutcome=APPLIED, STALE, AUTHORIZATION_DENIED, INVALID_OUTCOME, THROWN。APPLIEDは模擬commit、それ以外は模擬rollbackと分類・private error非露出を検査。実DBのatomicityを証明するものではない。
- 報告（未検証）: 1314 A: Task Plan reviewの契約変更をreapprovalへ送り作成者を維持、別plannerと明示DENIEDを拒否。
- 報告（未検証）: 1404 親 A×2、1426 子 A×22: method=reviewTaskPlan, requestPlanRevision × name=null, array, denied, wrong user, missing user, wrong project, wrong operation, accessor user, descriptor failure, authorization failure, allowed。拒否時のAUTHORIZATION_DENIEDまたは認可例外、Plan副作用なし、allowed時のみPlan読込まで到達を検査。descriptor読取順も検査するが認可と副作用防止が主要価値。
- 報告（未検証）: 1517 親 A、1537 子 A×8: name=null, denied, wrong project, wrong user, wrong operation, descriptor failure, authorization failure, allowed。Plan表示はAVAILABLEのまま、canReviewPlanをallowedの場合のみtrueとする。認可属性の読取順も検査。
- 報告（未検証）: 1578 A: Requesterと他memberのPlan表示、Requesterによるrevision送信、他人および混在assignee時のrevision拒否・送信なしを一連で検査。
- 報告（未検証）: 1755 A: 1登録内で一致するrequesterならbinding欠落をRUNNER_UNAVAILABLE、別ownerならAUTHORIZATION_DENIEDとして区別。
- 報告（未検証）: 1787 A: Runner unavailableはHTTP 503とREQUEST_RUNNER_UNAVAILABLE、authorization deniedは403となる公開HTTP分類。
- 報告（未検証）: 1798 A: 予約済みメッセージ文字列だけでは偽の認可エラーとせず、異なるcodeは404、無印エラーは503に分類。
- 報告（未検証）: 1814 A: 本番Request compositionの認証が模擬sessionを有効なroute sessionに投影しuserIdを保持。
- 報告（未検証）: 1858 親 A、1869 子 A×8: method=requestPlanRevision, reviewTaskPlan × name=unapproved, other Project, other Request, other Contract。各組合せでSTALE、Runner送信・reapproval等の副作用0。読取順も付随して確認。
- 報告（未検証）: 1910 親 A、1918 子 A×5: name=Project, Requester, Runner owner, binding Project, binding Runner。対象identityが不一致ならAUTHORIZATION_DENIED、メッセージ保存・送信0。
- 報告（未検証）: 集計補足: 53トップレベル中、子を持つ6親を除く47リーフはA=42/U=5。55子は全てA。親をNode登録として数える場合はA=103/U=5、計108。登録実現はファイル読込成功と子生成に到達することが前提。
- 報告（未検証）: B/Eは同じ入力境界・観測結果・故障を検出する具体的な代替を確認できず付与しない。C/Fも契約価値または互換性・動的参照の不足により付与しない。Aは関連要件と当該assertionに基づく暫定保持判断で、リポジトリ全体との唯一性保証ではない。ベースライン926772ffe2e8b13644de942190671860012db6c7は依頼時提供情報であり、現在HEADの独立検証は未実施。

## Follow-up

- なし
