# test-audit-control-plane-batch-140 実行Summary

- Task: test-audit-control-plane-batch-140
- Worker: slot-2
- Attempt: 9172e8ff-bb46-451a-be5a-2a13e813e50c
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-20T01:58:14.313Z

## 実行結果

静的監査。トップレベル16宣言と動的な子test宣言1箇所から22子ケース、計38登録ケース（親を含む）。主分類はA 30、U 8、B/C/D/E/F 0。Aは当該契約・境界への検出価値に基づく判定であり、全リポジトリ中での絶対的な唯一性を証明したものではない。テスト実行・ファイル変更なし。基準は提示された926772ffe2e8b13644de942190671860012db6c7で、実HEADとの一致は未検証。

## 変更Path

- なし

## 検証

- 静的確認: 対象4ファイル、package.json、tsconfig.control-plane-tests.json、CI workflow、compiled-test runner、関連Ticket: 実施。テスト実行は禁止のため未実施。

## Findings

- 報告（未検証）: 実行条件と価値は別軸で重なり得る。tsconfig.control-plane-tests.json:69が4ファイルをcompile対象に含め、package.json:43-45,51-53と.github/workflows/ci.yml:18-39によりregular CIのnpm run check→test:run:regularへ接続される。scripts/quality/run-compiled-tests.ts:44-60,71-125はcompiled .test.jsを収集し、scripts/quality/database-gate-test-paths.ts:11-13,126-153の除外はintegrationパスに限る。実行結果ではなく構成上の判定であり、実際の成功・失敗は不明。Dと認定できる条件は確認されない。
- 報告（未検証）: 仕様の根拠: spec側implementation-tasks/09-interface-and-artifacts/tickets/AWOP-09-19-C13-I1-requester-private-request-list-api.md:29-47（本人・Project・公開範囲）、AWOP-09-19-C27-initial-analysis-control-delivery.md:34-51（認証済みRunner配送）、AWOP-09-19-C32-D0-control-finalizer-browser-contract.md:22-40（担当者・CSRF・段階・再開）、AWOP-09-19-C33-D0-initial-analysis-binding-control.md:28-43（Bindingと情報非公開）。
- 報告（未検証）: tests/unit/awop-09-19-c13-requester-private-request-list.test.ts:138 A — Collection GET: クエリで他人IDを指定してもsession本人を使い、公開一覧との結合・preview・会話/contract/body非露出を検査。
- 報告（未検証）: tests/unit/awop-09-19-c13-requester-private-request-list.test.ts:188 A — Project認可DENIED時404でprivate list呼出しなし。
- 報告（未検証）: tests/unit/awop-09-19-c13-requester-private-request-list.test.ts:219 A — APIがtrusted ProjectContextとrequesterをrepositoryへ渡し、空user IDをinvalidとして拒否。
- 報告（未検証）: tests/unit/awop-09-19-c13-requester-private-request-list.test.ts:253 A — Prisma queryにProject/user/承認前status/未撤回、順序、本人の最初の会話の絞り込みを要求し、Unicode previewと偽ProjectContext拒否も検証。mockはquery内容に基づいて行をフィルタしないため実DBの絞り込み自体は証明しない。
- 報告（未検証）: tests/unit/awop-09-19-c27-initial-analysis-route.test.ts:74 A — claimとmessageが認証principalを同じtransportに渡し、それぞれ200 EMPTYと204を返す。
- 報告（未検証）: tests/unit/awop-09-19-c27-initial-analysis-route.test.ts:97 A — 1登録内でclaim/message/progressを反復し、認証null時の401・空body・transport副作用なしを検証。
- 報告（未検証）: tests/unit/awop-09-19-c27-initial-analysis-route.test.ts:116 A — claimのcredential欠落401、認証例外時claim 503・message 409を検証。
- 報告（未検証）: tests/unit/awop-09-19-c32-task-finalizer-browser-contract.test.ts:147 A — GETのflat viewとprincipal/context転送、POST DRAFT_PULL_REQUEST→DRAFT_PR変換と期待version、client operationId拒否および呼出し抑止を検証。
- 報告（未検証）: tests/unit/awop-09-19-c32-task-finalizer-browser-contract.test.ts:211 A — CSRF欠落と非担当者を403で拒みstartしない。
- 報告（未検証）: tests/unit/awop-09-19-c32-task-finalizer-browser-contract.test.ts:240 A — 完了済みCOMMIT後のPUSH再開を認め、DRAFT_PRへの段階飛越を拒否。
- 報告（未検証）: tests/unit/awop-09-19-c32-task-finalizer-browser-contract.test.ts:256 A — 単一登録内の6組: INPUT_INVALID→400/request invalid、VERSION_CONFLICT→409/version conflict、PRECONDITION_UNMETとOPERATION_IN_PROGRESS→409/precondition、SAFE_STOP→409/safe stop、UNAVAILABLE→503/unavailable。偽装例外も409 safe stop。
- 報告（未検証）: tests/unit/awop-09-19-c32-task-finalizer-browser-contract.test.ts:276 A — 不正入力・古いversion・操作不可の優先順位と、RUNNING操作の競合およびSAFE_STOPPEDの判定を検査。優先順位自体は内部詳細の側面もあるが古いversionと安全停止が主。
- 報告（未検証）: tests/unit/awop-09-19-c33-d0-repository-runner-binding-route.test.ts:67 A — AUTHORIZE/GET/REVOKE、versionなしと0/MAX_SAFE_INTEGERの転送、状態の応答、localPath/credential非露出を検査。versionループは別testを登録しない。
- 報告（未検証）: tests/unit/awop-09-19-c33-d0-repository-runner-binding-route.test.ts:156 A — 親test: 22子testを順次実行し、さらにREVOKEでversion欠落が400になり認証・portに到達しないことを検査。以下の子と親はそれぞれ登録ケースとして計数。
- 報告（未検証）: tests/unit/awop-09-19-c33-d0-repository-runner-binding-route.test.ts:182 A — AUTHORIZE: null version、string version、boolean version、negative version、fractional version、unsafe version、extra key の7ケース。各々400/request invalid、認証・認可・repository呼出し0。
- 報告（未検証）: tests/unit/awop-09-19-c33-d0-repository-runner-binding-route.test.ts:182 A — REVOKE: null version、string version、boolean version、negative version、fractional version、unsafe version、extra key の7ケース。同じ400/errorと呼出し0を検査。
- 報告（未検証）: tests/unit/awop-09-19-c33-d0-repository-runner-binding-route.test.ts:182 U — AUTHORIZE: own undefined version、NaN version、infinite version、own undefined extra key の4ケース。request.jsonを差し替えJSONでは通常表現できない値を直接返し400と呼出し0を検査。実HTTP到達可能性・直接呼出し互換性の判断に証拠不足。
- 報告（未検証）: tests/unit/awop-09-19-c33-d0-repository-runner-binding-route.test.ts:182 U — REVOKE: own undefined version、NaN version、infinite version、own undefined extra key の4ケース。同じ人工的json fixtureであり削除可能または無価値とは未判定。
- 報告（未検証）: 動的登録の全パラメータはtests/unit/awop-09-19-c33-d0-repository-runner-binding-route.test.ts:168-182のaction=[AUTHORIZE, REVOKE]×patch=[own undefined version, null version, string version, boolean version, negative version, fractional version, unsafe version, NaN version, infinite version, extra key, own undefined extra key]。子名は`${action}: ${name}`。
- 報告（未検証）: tests/unit/awop-09-19-c33-d0-repository-runner-binding-route.test.ts:202 A — localPath追加の不正bodyとCSRF欠落をそれぞれ400/403で拒否しmutationなし。
- 報告（未検証）: tests/unit/awop-09-19-c33-d0-repository-runner-binding-route.test.ts:252 A — 単一登録内でALLOWED認可結果のprojectId/userId/projectContext/operationKey/roleKeyを各々改変し、GETとPOSTが503でrepositoryを呼ばないことを検査。
- 報告（未検証）: B/Eは具体的な同一入力境界・観測結果・故障を満たす代替を確認できず未使用。たとえばtests/integration/awop-09-19-c13-requester-private-request-list.test.ts:78-80,135-150,204-214は実DBの本人・他Project等を検査するが、unit :253のpreview整形・query形状・偽context拒否を一括代替するとは確認できない。DB integrationはRUN_DATABASE_INTEGRATION等に依存するためunitのCI到達性と混同しない。

## Follow-up

- Uの8ケースについて、Request.jsonのモックが返す非JSON値を直接route契約として保護する必要があるか、動的呼出し・互換性の追加根拠を確認する。
- 提示基準commitと実際の監査対象HEADの一致は別途読み取り専用で確認する。
