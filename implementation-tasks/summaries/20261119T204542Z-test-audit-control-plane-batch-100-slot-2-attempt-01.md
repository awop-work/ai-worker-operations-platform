# test-audit-control-plane-batch-100 実行Summary

- Task: test-audit-control-plane-batch-100
- Worker: slot-2
- Attempt: fe1243e5-5b70-4e51-a3fb-b2e9ebb81e4b
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-19T20:45:42.640Z

## 実行結果

読み取り専用の静的調査。対象は27宣言、登録されるトップレベルテストも27件で、動的登録はない。一次分類は暫定 A:22、U:5、B/C/D/E/F:0。Aは個別に重要な境界を検出するという判断であり、全テストとの網羅的な重複調査による唯一性の証明ではないため、削除判断には追加確認が必要。実行状態と検出価値は独立して重なり得る。テストは実行していない。

## 変更Path

- なし

## 検証

- 静的読み取りのみ: 対象ファイル全体、package.json、CI workflow、コンパイル対象設定、テスト発見・除外処理、関連要件を確認。テスト・コマンド実行なし。

## Findings

- 報告（未検証）: 共通パス P = tests/unit/awop-05-11-c1-task-transport.test.ts。以下の P:行 は各テスト宣言。各行が1件の実行時登録であり、本文中のforは別テストを登録しない。
- 報告（未検証）: P:241 U — typed transport failures: 発行済みエラーの同一性、production authorizationのdiagnostic wrapper、偽造lookalikeの503相当分類を同一ケースで検査。内部同一性とエラー境界が混在し、全体の優先分類・代替は未確定。
- 報告（未検証）: P:289 A — stale session: session不一致を拒否しoutbox呼出しゼロ。復元前Session等の失効要件は requirements/13-decisions.md:34。
- 報告（未検証）: P:318 A — stale identity: runnerId不一致とrestoreGeneration不一致それぞれを拒否しoutboxを読まない。本文内2入力であり2登録ではない。
- 報告（未検証）: P:334 U — server-selected response: CLAIMEDとoutboxへのrunner/session/generation/timeの引渡しを検査。内部引数検査と有用な選択境界が混在し、代替の一致は未確認。
- 報告（未検証）: P:365 A — outbox recordからprotocol commandへの変換: 実際のrecordの識別子、payload、digest等を公開レスポンス全体と比較。
- 報告（未検証）: P:440 A — JSONB由来のキー順変更: producer順のdigestで並べ替えpayloadをclaimでき、内容とdigestが保持される。PostgreSQL自体はmock。
- 報告（未検証）: P:506 A — 不正な実行コマンドpayload: recordのpayloadが必要な実行形式を欠くとunavailableにする。
- 報告（未検証）: P:562 U — invalid identity: commandId、operationId、projectId、taskId、executionIdのnull拒否と後続フィールドの読取順を同時に検査。拒否自体は安全境界だがProxy読取順は実装詳細で、代替を確認できていない。
- 報告（未検証）: P:589 U — UNKNOWN taskKindとgeneration -1、MAX_SAFE_INTEGER+1、2の拒否、およびcommand/schemaフィールドの読取順。安全上の拒否とprivate orderが混在し、代替未確定。
- 報告（未検証）: P:619 A — result、event、artifact、git-operation-report、heartbeatを対応ingressへdispatchする。5種類を1登録で順次検査。
- 報告（未検証）: P:644 A — credential status/revokedAt、session status/closedAtの4独立失効条件でheartbeatを拒否し更新しない。read orderのassertionは実装詳細だが認可拒否も検出する。
- 報告（未検証）: P:678 A — 未対応eventKind TASK_PROGRESSを拒否しevent ingressを呼ばない。
- 報告（未検証）: P:727 A — claim/messagesの不完全bodyと不正JSONをそれぞれ400固定エラーにし、認証処理前に拒否する。
- 報告（未検証）: P:755 U — CLI availability parser例外をmessages routeが503に変換し認証しない。例外自体が現行契約で意図された振る舞いか、より適切な代替があるか未確認。
- 報告（未検証）: P:768 A — claim/messagesで不正Bearer文字列を401とし認証サービスを呼ばない。
- 報告（未検証）: P:787 A — finalizer claim/deliveryのprotocol unavailableを固定503に変換する。
- 報告（未検証）: P:813 A — finalizer claim/deliveryのqueueエラーを503と安全なcodeに変換する。queueはstubで内部例外を直接発生させる試験ではない。
- 報告（未検証）: P:849 A — messages認証で別module instance相当の既知codeを401、未知例外を503としmessage transportに進まない。
- 報告（未検証）: P:880 A — claim認証の既知codeを401、transportのstale codeを409、未知transport例外を503に変換。
- 報告（未検証）: P:924 A — claim/messagesの認証結果nullを401にしてtransport呼出しを防ぐ。
- 報告（未検証）: P:939 A — 認証成功後のclaim EMPTY/200とheartbeat 204、および認証・transportに渡すprincipal/requestを検査。
- 報告（未検証）: P:978 A — 有効なresult messageを204で受け、principalとmessageをtransportへ渡す。P:939のheartbeatとは入力kindが異なる。
- 報告（未検証）: P:992 A — messages transport由来のINPUT_INVALID→400、SESSION_STALE→409、INGRESS_REJECTED→409、未知例外→503を検査。3要素は1登録の本文内ループ。
- 報告（未検証）: P:1035 A — mock transaction下でresult作成とACK、完全重複再送、SENTへの戻りからのACK修復、異なるsummaryおよびsession/generation/digest/project不一致の拒否と追加書込み防止を検査。実DBのatomicityは証明しない。
- 報告（未検証）: P:1215 A — Review integration commandのJSONB並べ替え、snapshot内容保持、snapshot変更/null/path、余分な属性、別commandを拒否。4 payloadは本文内ループ。
- 報告（未検証）: P:1246 A — Web self receiptの固定CLI選択とprovenance検査。actor/source/client/任意command/foreign binding/version/operation/digestの8変更を拒否。前半の複数変更はdigestも不一致のため個別のprovenance検証だけを証明しない。
- 報告（未検証）: P:1283 A — 模擬transactionで不正status/sequence、再認可拒否、evidence/result/safety保存失敗、後段認可拒否、commit失敗、成功・重複・result sequence衝突を検査。state rollbackは手書きmockのため実PostgreSQLの原子性の証明ではない。
- 報告（未検証）: CI静的経路: .github/workflows/ci.yml:18-39 のPRおよび手動checkは RUN_DATABASE_INTEGRATION=0 で npm run check。package.json:51-53 のbuildとregular test、tsconfig.control-plane-tests.json:69 のunit glob、scripts/quality/run-compiled-tests.ts:44-53,71-125 のcompiled test発見・実行を経る。scripts/quality/database-gate-test-paths.ts:11-13,126-153 はintegrationのみを除外対象にするため対象unitは除外されない。対象ファイルにskipや登録条件はない。ただしCIの実行結果や成功は未確認。
- 報告（未検証）: 要求根拠例: requirements/13-decisions.md:34 は旧Session/Credential/Command/Result拒否、requirements/09-interface-and-artifacts.md:115 はRunner経由の正式結果送信を規定する。先行audit分類は参照していない。
- 報告（未検証）: 基準commitは依頼に指定された 926772ffe2e8b13644de942190671860012db6c7。提供された開始時git情報の短縮HEADは926772fだが、現在のHEAD・差分を独立に検証できておらず、後続変更の有無は未確認。

## Follow-up

- A候補の唯一性を、同じ入力境界・観測結果・故障を検出する他テストとの比較で確認する。特に内部順序assertionと安全な拒否を同居させたケースは分離可能性を評価する。
- 現HEADと基準commitの一致、および実DB保証を担うintegration testのCI実行結果を、権限のある担当者が確認する。
