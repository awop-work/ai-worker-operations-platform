# test-audit-control-plane-batch-145 実行Summary

- Task: test-audit-control-plane-batch-145
- Worker: slot-1
- Attempt: 5d38ac54-ae0b-4aef-9637-0c9a597a2163
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-20T02:02:02.688Z

## 実行結果

静的監査: test宣言14件、実行時登録14件。主分類はA 10件、U 4件、B/C/D/E/F各0件。ループはテスト登録ではなく各テスト内の反復。実行状態と価値は別軸であり、CIで実行対象となることはAを意味しない。テスト実行・ファイル変更なし。基準commit 926772ffe2e8b13644de942190671860012db6c7からの変更有無は独立に検証していない。

## 変更Path

- なし

## 検証

- 静的調査のみ（テスト実行禁止）: 対象2ファイルの全test宣言・内部反復、CI workflow、コンパイル対象、テスト発見と除外条件、関連要件・正式Ticketを確認。実行結果やCI成功は未検証。

## Findings

- 報告（未検証）: CI静的経路: tsconfig.control-plane-tests.json:69 が両ファイルを含み、package.json:43-45,51-53 と .github/workflows/ci.yml:18-39 により通常checkでコンパイル・実行対象。scripts/quality/run-compiled-tests.ts:44-61,71-125 はcompiled testを発見し、scripts/quality/database-gate-test-paths.ts:11-13,126-153 の除外はintegrationに限定。skipや条件付き登録は両対象ファイルにない。ただし実際のCI実行結果は未確認。
- 報告（未検証）: C14 tests/unit/awop-09-21-c14-conversation-transport.test.ts:82 — U: store失敗5種類のtransport code変換を検証。反復値は INPUT_INVALID→INPUT_INVALID、BINDING_CONFLICT→SESSION_STALE、NOT_FOUND→SESSION_STALE、IDENTITY_CONFLICT→OPERATION_CONFLICT、unexpected→UNAVAILABLE。外部契約上の各コードの必須性と代替検出の同一性は未確認。
- 報告（未検証）: C14 :103 — U: 同一messageでもorigin付きError、無関係Error、origin付きで別codeのErrorを区別し、それぞれINPUT_INVALID、UNAVAILABLE、SESSION_STALEとする。障害分類の誤判定を検出するが、同じ故障を検出する代替や公開契約上の独自性は未確認。
- 報告（未検証）: C14 :126 — A: 同一Resultをキー順逆転したreadbackと比較し、ACCEPTED→DUPLICATEかつhandler一回を確認。JSONB再整列下の冪等性を守る。C14正式Ticket:38,48-50が重複の安全な処理を要求。
- 報告（未検証）: C14 :225 — A: failingStep=save、complete、handlerの3反復で障害時releaseを1回確認し、handler失敗は例外、save/complete失敗はUNAVAILABLEを確認。handler呼出数も1を確認するが、実DB rollbackや再送成功そのものはこのmockテストでは検証しない。
- 報告（未検証）: C14 :297 — A: projectId、requesterUserId、runnerId、runnerOwnerUserId、projectBindingProjectId、projectBindingRunnerId、projectBindingStatus、currentRestoreGeneration、currentSessionIdの9不一致でSESSION_STALEとclaim EMPTY、ALLOWED bindingではCLAIMEDを検証。Proxy読取順・回数の厳密assertionはC的な実装詳細であり、セキュリティ上の拒否・未保存assertionと切り分けて最適化可能。
- 報告（未検証）: C14 :369 — A: mode=memory/persistent × projectId、requesterUserId、runnerId、runnerOwnerUserId、runnerStatus、projectBindingStatus、currentRestoreGeneration、currentSessionIdの8項目、計16反復。不一致時EMPTYかつ永続claim未呼出を検証。Proxy読取順のassertionはC的実装詳細であり、拒否保証とは区別する。
- 報告（未検証）: C14 :420 — A: persistent commandで新sessionに再接続後、現targetを再検証しCLAIMEDと新session IDを確認。再接続時の継続性・bindingを検出する。requirements/05-local-runner.md:119-121、C14正式Ticket:38参照。
- 報告（未検証）: C15 tests/unit/awop-09-21-c15-additional-role-read.test.ts:68 — U: adminに対する200と二人分のREQUEST_CREATOR一覧の形を検証。現行 requirements/02-project-access.md:83,87 は追加Role廃止を規定する一方、旧C15正式Ticket:29-30は公開GETを定義しており、互換性・移行状態を確認するまでA/Fを断定しない。
- 報告（未検証）: C15 :101 — U: 旧TASK_PLANNER行をlistが返すと503と安全なエラーを返す。旧永続行に対する安全な振る舞いであり、既存データ・移行・互換の調査なしにFとしない。旧Role除去に関する正式Ticket implementation-tasks/02-project-access/tickets/AWOP-02-10-C1-remove-task-planner.md:31-37も参照。
- 報告（未検証）: C15 :122 — A: authorize DENIEDのとき403、固定エラー、list未呼出を確認。実際のMember/Viewerの認可判定はmockで、ロール別実認可をこの単独テストは証明しない。公開済み読取経路が残る間の漏洩防止を検出。
- 報告（未検証）: C15 :141 — A: Prisma mockへのqueryが対象ProjectかつACTIVE・leftAt nullに制限され、選択列・順序と結果を確認。Project越境・脱退後漏洩の境界として重要。ただし実DBのフィルタ実行は未検証、orderBy/select全体の固定は実装詳細に寄る。
- 報告（未検証）: C15 :182 — A: userIdの入力と永続行の両境界を検証。不正12値=null、42、空、513文字、先頭/末尾/内部空白、タブ、NUL、DEL、スラッシュ、バックスラッシュ。正常3値=a、512文字、user-id_é。不正入力時DB未読込、正常時read回数、rowの凍結も確認。凍結assertionは境界の検証とは別の実装寄り要素。
- 報告（未検証）: C15 :217 — A: listのDB例外で503と固定の安全なunavailable応答を検証し、内部エラーの非露出を守る。例外注入はmockであり実DB障害の挙動そのものは未実行。
- 報告（未検証）: C15 :233 — A: 認可ALLOWED結果の不整合9反復=別projectId、別userId、別projectContext、別operationKey、MEMBER roleKey、permissionVersion=-1/0.5/MAX_SAFE_INTEGER+1/文字列。503とlist未呼出を検証し、認可結果の信頼境界を保護。
- 報告（未検証）: 分類の制約: B/Eは同じ入力・観測結果・故障を検出する具体的代替を確認できず採用なし。参考の実DB tests/integration/awop-09-21-c15/additional-role-read.test.ts:26-28,141-197 は有効scopeと実認可を検証するが、各unitの全入力とエラー応答を同一には検証せず、opt-inも必要。Dは実行されない証拠なし。Fは現行要件と旧公開契約の差異だけでは互換性・動的参照を解決できない。
- 報告（未検証）: C15の要件の注意: requirements/02-project-access.md:83,87は追加Roleを設けないとする一方、旧正式Ticket AWOP-09-21-C15:29-41、および過去のAWOP-02-10-C1:31-37はREQUEST_CREATORを維持する契約を記載。現行要件と旧Ticketの差を理由に現存APIの安全性を削除可能とは判定しない。

## Follow-up

- C15の公開API・永続データに関する現行移行方針と利用側の動的参照を確認し、:68と:101のUを再判定する。
- C14のstoreエラー分類が公開契約または固有の障害検出か、同一境界の代替テストを確認して:82と:103のUを再判定する。
- 基準commitからの現HEAD・対象ファイル差分を別途確認する。
