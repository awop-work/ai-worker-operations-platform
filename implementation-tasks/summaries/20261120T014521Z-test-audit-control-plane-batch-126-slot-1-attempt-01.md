# test-audit-control-plane-batch-126 実行Summary

- Task: test-audit-control-plane-batch-126
- Worker: slot-1
- Attempt: 616b5cad-3118-40e7-9df6-e66052f63fae
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-20T01:45:21.337Z

## 実行結果

静的監査。実際の登録は2ファイル合計11宣言・11ランタイムテストで、ループはテスト登録ではなく各テスト内の反復。暫定分類は A 8、C 1、U 2、B/D/E/F 0。Aは重要な境界を検出する根拠に基づくが、全テストとの一意性は網羅確認していないため最終削減判断は未完了。テスト実行やファイル変更はしていない。

## 変更Path

- なし

## 検証

- 静的閲覧: 対象2ファイル、package.json、CI workflow、tsconfig、compiled-test runner、関連integration test: 11件を列挙。実行・CI結果・現HEADの独立確認は未実施。

## Findings

- 報告（未検証）: CI: .github/workflows/ci.yml:33-39 はPRと手動実行のcheckで npm run check を呼び、package.json:43-45,51-53、tsconfig.control-plane-tests.json:69、scripts/quality/run-compiled-tests.ts:44-54,71-85,98-125 により両unitファイルはコンパイル・発見対象。scripts/quality/database-gate-test-paths.ts:11-13,126-151 の除外対象はintegrationパスのみ。実行状態は価値と別軸で、CIに到達可能でも低価値のassertionはありうる。実際のCI結果や成功は未確認。
- 報告（未検証）: tests/unit/awop-08-09-map-change-approval-gate-guards.test.ts:39 A — existing Map gate reuse: reused/version、project/gate/status/versionを条件とするCAS、history/returnRequirements維持、version増加とclosedAtを検証。:44-46 のアクセス順・回数は低価値の内部詳細であり、A評価はそれらを支持しない。
- 報告（未検証）: tests/unit/awop-08-09-map-change-approval-gate-guards.test.ts:55 A — each existing gate guard: projectId=project-b、taskId=task-b、gateKind=OTHER_KIND、status=CLOSED、closedAt=Dateの5反復とtarget=change-bを1テスト内で検証。conflict拒否と更新なしはスコープ・状態保護に寄与。exact read order/countは内部詳細。前反復失敗時は後続は実行されない。
- 報告（未検証）: tests/unit/awop-08-09-map-change-approval-gate-guards.test.ts:76 A — badHistory='invalid'でmutationなし、CAS update count=0でconflict。偽transactionのため実DB rollback/atomicityは証明しない。実DB競合とrollbackは tests/integration/awop-08-09-c0-map-change-approval-version.test.ts:471-525 に別途存在するが、同一のinvalid history入力を示さない。
- 報告（未検証）: tests/unit/awop-08-09-map-change-approval-gate-guards.test.ts:85 A — transaction例外P2002/P2034をstate conflict、偽造repository errorをunavailableとして区別。P2002とP2034は1登録内の反復、偽造ケースも同一テスト内。エラー境界の回帰を検出する。
- 報告（未検証）: tests/unit/awop-08-09-map-change-approval-gate-guards.test.ts:97 U — 未存在時にcreateを1回呼びreused=false/version=0を確認。作成データ内容は検証しない。tests/integration/awop-08-09-c0-map-change-approval-version.test.ts:471-472 にversion 0の実DB作成があるが、同一のcreate呼出・戻り値全体を確認しておらず、Bとは断定できない。
- 報告（未検証）: tests/unit/awop-09-02-C0-durable-command-outbox.test.ts:197 A — fake DBを保持してrepositoryを再生成し、PENDINGの値、同一入力再試行、unnotified一覧、operation読出し、create一回を検証。永続DBやプロセス再起動そのものの保証ではない。tests/integration/awop-09-02-C0-durable-command-outbox.test.ts:226-252 は実DB claim後の別reader回復を検証するが、同一create再試行・operation読出し全体は一致しない。
- 報告（未検証）: tests/unit/awop-09-02-C0-durable-command-outbox.test.ts:232 A — 同じcommand IDまたは異なるcommand IDで同じoperation IDに異なるdigestを与えidentity conflict、create 1回を確認。実DB test :254-273 は同じcommandでの変更payloadのみを示し、2経路全体の重複ではない。
- 報告（未検証）: tests/unit/awop-09-02-C0-durable-command-outbox.test.ts:256 A — PENDING/SENTをproject、session、generationで取得しACKNOWLEDGEDと他projectを除外し期待順序を確認。ただし偽DBのsort実装に依存し実DBのorderingは証明しない。
- 報告（未検証）: tests/unit/awop-09-02-C0-durable-command-outbox.test.ts:282 A — 偽造project context拒否とtransaction-bound appendのPENDING/sentAt=nullを確認。transactionCalls不変は実装詳細も含むが、scope拒否と送信前状態は重要。fake DBは実transaction原子性を証明しない。
- 報告（未検証）: tests/unit/awop-09-02-C0-durable-command-outbox.test.ts:302 U — 発行済みrepository errorの同一オブジェクト再送出、およびdelegateのthis束縛を検証。境界でerror identityそのものが必要か、安定した代替テストの有無は未確定。
- 報告（未検証）: tests/unit/awop-09-02-C0-durable-command-outbox.test.ts:322 C — matchesCreateの比較順とProxy getter呼出順を厳密に確認する内部詳細。11反復のパラメータはresultId、projectId、commandId、operationId、executionId、runnerSessionId、restoreGeneration、payloadDigest、resultStatus、resultSequence、safeSummary。最初の10は当該値不一致でfalse、safeSummaryはgetter例外の伝播。個々の不一致検出はidempotency上の価値があり、順序assertionと区別して代替を確認するまでテスト全削除を推奨しない。
- 報告（未検証）: B/Eは一致する別テストと入力・結果・故障の対応を確認できず付与しない。Dは未実行または無効を示す証拠なし。Fは互換性と動的参照を調べ切っておらず付与しない。基準926772ffe2e8b13644de942190671860012db6c7は依頼側提供値で、現在HEADの独立確認はできていない。

## Follow-up

- 全関連テストと正式Ticketを追加照合し、Aの一意性とUの2件、特にmatchesCreateの各不一致を守る代替を確認する。
- 現在HEADが基準コミットと一致するか、読み取り専用のGit検査が可能な環境で確認する。
