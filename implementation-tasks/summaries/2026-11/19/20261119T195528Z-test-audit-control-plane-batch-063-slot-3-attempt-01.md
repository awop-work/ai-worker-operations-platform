# test-audit-control-plane-batch-063 実行Summary

- Task: test-audit-control-plane-batch-063
- Worker: slot-3
- Attempt: 8dc4d0b9-ecc3-469b-9001-7da5c0862284
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-19T19:55:28.881Z

## 実行結果

静的調査のみ。18宣言・実行時18テスト（automatic 7、production runtime 11）。主分類は A 14、C 1、U 3、B/D/E/F 0。ループはすべてテスト本体内の反復であり、追加のテスト登録はない。分類は削除指示ではなく、Aは確認できた重要境界に基づく評価で、全リポジトリにおける完全な一意性を証明したものではない。実行状態と価値は重なり得るため別に扱う。

## 変更Path

- なし

## 検証

- 静的閲覧のみ（テスト実行なし）: 対象2ファイル、CIワークフロー、package scripts、コンパイル対象、テスト収集・除外ロジック、関連要件と比較対象を確認。実際のCI実行結果と現在HEADは未検証。

## Findings

- 報告（未検証）: 実行経路: .github/workflows/ci.yml:3-5,33-39 のPR・手動checkは npm run check、package.json:43-45,51-53 はコンパイル後 regular test を実行。tsconfig.control-plane-tests.json:43,69 は両ファイルを対象に含め、scripts/quality/run-compiled-tests.ts:44-60,80-85,98-122 はコンパイル済み .test.js を収集する。scripts/quality/database-gate-test-paths.ts:11-13,126-153 により除外は integration のみ。両対象にskip条件は見当たらず、ビルド・先行チェック成功なら通常CIの実行対象。ただし実際の実行・成功は未確認。Dの根拠なし。
- 報告（未検証）: 基準 926772ffe2e8b13644de942190671860012db6c7 は依頼で提示されたもの。現在のHEADの独立検証は未実施、後続変更の証拠も未観測。仕様上 requirements/09-interface-and-artifacts.md:85-87 は登録後の自動予約、現在権限・Runner条件、重複と不確定委譲の再実行防止を規定。一方 requirements/08-maps.md:134-136 には明示開始・登録のみでは実行しない記述があり、文書間の整合は未解決。
- 報告（未検証）: tests/unit/automatic-initial-analysis.test.ts:65 A — registration starts once when an explicitly permitted Runner becomes ready: 候補なし・未準備でdispatchなし、準備後1回実行・pending解除、再pollで重複しない。重要フローと冪等性。
- 報告（未検証）: tests/unit/automatic-initial-analysis.test.ts:83 A — offline Runner and revoked requester authority retain the pending request without starting: connected/authorized/available の3状態を同一テストで順にfalseにし、dispatchなし・pending維持。認可・回復待ちの境界。
- 報告（未検証）: tests/unit/automatic-initial-analysis.test.ts:92 A — overlapping polling shares one dispatch and initialized maps never run again: 重複pollの同じPromiseと1 dispatch、CURRENTの場合dispatchなし・pending解除。重要な重複防止でありPromise同一性の実装詳細だけではない。
- 報告（未検証）: tests/unit/automatic-initial-analysis.test.ts:104 A — uncertain delegation is not replayed or sent to an alternative Runner: UNKNOWN、候補2つ、unknown記録・再poll時に再dispatchせずpendingを解除。再実行による重複防止。
- 報告（未検証）: tests/unit/automatic-initial-analysis.test.ts:116 A — an unauthorized or unavailable first Runner does not starve an eligible candidate: deniedRunners/unavailableRunners の2反復で最初の候補を拒否し、次候補のissue・dispatch・pending解除を確認。認可を維持した回復フロー。
- 報告（未検証）: tests/unit/automatic-initial-analysis.test.ts:128 A — forged failure and completion failure retain the persistent claim: forged/completeFails の2反復で IN_FLIGHT・unknown記録・再dispatchなし。失敗偽装と完了記録失敗による二重実行防止。
- 報告（未検証）: tests/unit/automatic-initial-analysis.test.ts:140 A — a definite safe stop invalidates the persistent claim: SAFE_STOPでFAILED、unknown記録なし。不確実な障害と区別する回復状態遷移。
- 報告（未検証）: tests/unit/awop-02-01-auth-server-production-runtime.test.ts:18 C — production dependency guards preserve getter order and eager Baseline checks: 3種類の不完全依存がTypeErrorになることも確認するが、主眼はgetterアクセスの厳密な順番・回数という内部詳細。削除するなら入力拒否自体の検出を残す必要がある。
- 報告（未検証）: tests/unit/awop-02-01-auth-server-production-runtime.test.ts:62 U — allows development startup without optional GitHub OAuth credentials: 開発環境で資格情報がないとprovider未生成。重要な開発起動互換性の可能性はあるが、必須性と他の同一境界テストの十分性を確認できない。
- 報告（未検証）: tests/unit/awop-02-01-auth-server-production-runtime.test.ts:75 A — requires GitHub OAuth credentials in production: 本番で欠落client IDが設定エラーになることを確認。認証機能のfail-closed構成。
- 報告（未検証）: tests/unit/awop-02-01-auth-server-production-runtime.test.ts:89 A — rejects a partially configured GitHub OAuth credential pair: 開発環境でも片方のファイルだけ存在する場合、残りの資格情報の設定エラーを返す。部分設定を拒否する認証境界。
- 報告（未検証）: tests/unit/awop-02-01-auth-server-production-runtime.test.ts:111 A — builds the GitHub OAuth callback from the local public origin: 一時ファイルからproviderを作り、認可URLのorigin/path、client ID、redirect URI、stateを検査。OAuthの公開認証フロー。
- 報告（未検証）: tests/unit/awop-02-01-auth-server-production-runtime.test.ts:149 U — requires every deployment-owned Safety Worker value in production: 7キーそれぞれの欠落・空文字を1テスト内で検査。運用上重要だが、このfail-fast検査をAの必須契約とするか、他の同一境界による代替があるか未確定。
- 報告（未検証）: tests/unit/awop-02-01-auth-server-production-runtime.test.ts:197 U — disables Runner transport only for HTTP loopback development origins: 4種類の開発loopbackをUNAVAILABLE、本番・開発のHTTPSをENABLEDと検査。構成互換性に意義はあるが、この正例群の必須性と同等代替の有無は未確定。
- 報告（未検証）: tests/unit/awop-02-01-auth-server-production-runtime.test.ts:241 A — rejects HTTP origins outside loopback development: 開発非loopback、本番loopback、test loopback の3条件でAPP_BASE_URLエラー。安全なtransport設定の入力境界。
- 報告（未検証）: tests/unit/awop-02-01-auth-server-production-runtime.test.ts:254 A — rejects credentials in APP_BASE_URL before selecting Runner transport: userinfo付きURLをruntime ownerの入口で拒否。秘密情報を含み得る設定の拒否境界。
- 報告（未検証）: tests/unit/awop-02-01-auth-server-production-runtime.test.ts:267 A — repository verification uses the server credential and reloads token rotation without exposing it: 一時credentialの未設定・作成・ローテーション・削除に応じたAuthorizationヘッダと4回の検証結果を確認。実ネットワークではなくfetchスタブで、ログなど全露出経路の非漏洩までは証明しない。
- 報告（未検証）: tests/unit/awop-02-01-auth-server-production-runtime.test.ts:294 A — explicit repository credentials fail closed for unsafe names, missing files and invalid contents: 相対親参照・絶対path・空名を拒否し、存在しないファイル・不正な複数行内容でreject、fetch 0回を確認。資格情報安全境界。
- 報告（未検証）: 本体内の反復一覧: automatic:83 connected/authorized/available、:116 deniedRunners/unavailableRunners、:128 forged/completeFails。production:149 7キー（AWOP_LIVENESS_CONCURRENCY、AWOP_LIVENESS_BATCH_SIZE、AWOP_CANCEL_CONCURRENCY、AWOP_CANCEL_BATCH_SIZE、AWOP_RESULT_CONCURRENCY、AWOP_RESULT_BATCH_SIZE、AWOP_SAFETY_POLL_INTERVAL_MS）×欠落/空、:241 開発非loopback・本番loopback・test loopback、:294 不安全な相対名・絶対名・空名。いずれも個別のnode:test登録ではない。
- 報告（未検証）: 重複検討: tests/integration/automatic-initial-analysis.test.ts:135-177 は実DBを介した待機・許可変更・重複防止、:184-190 は再起動後IN_FLIGHTの再送防止を確認するが、unitの全入力・結果・障害条件との同一性を確認できずBにはしない。また実DB保証をmockで代替可能と断定できずEにも分類しない。

## Follow-up

- Uの3件は、同じ入力境界・観測結果・障害を検出する別テスト、および設定互換性の必要性を確認する。
- 仕様書の初期解析開始条件に関する不一致の正本・適用順を確認する。
