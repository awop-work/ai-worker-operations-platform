# test-audit-runner-batch-004 実行Summary

- Task: test-audit-runner-batch-004
- Worker: slot-3
- Attempt: e85f1072-e67d-492b-af00-2360fc6c8e73
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-11-19T14:37:43.211Z

## 実行結果

静的監査。対象は宣言11件：通常登録6件、明示ゲート付き5件。主分類はA 7、C 3、U 1、B/D/E/F 0。通常は6件、AWOP_RUN_APPROVED_REAL_GATES=1なら11件を登録する。実行状態とテストの価値は別軸であり、ゲート未登録でも価値のあるテストはある。テスト実行・リポジトリ変更はしていない。

## 変更Path

- なし

## 検証

- 静的読取：対象テスト、fixture定数、package.json、CI/release workflow、対象正式Ticket: 完了。実テスト、CI環境変数、現在HEADは未検証。

## Findings

- 報告（未検証）: 根拠と実行条件：spec の implementation-tasks/05-local-runner/tickets/AWOP-05-10-F9-c1-macos-credential-boundary-probe.md:16-18, 28-34, 43-49 は4つの実Credential境界、継承、fail-closed、cleanup、証拠の安全性を要求する。runner の package.json:15-16,21-23 と .github/workflows/ci.yml:72-87 によりCIはintegration suiteを実行するが、同workflowはAWOP_RUN_APPROVED_REAL_GATESを明示設定しない。対象:21-35では値が1以外なら5件をskipではなく未登録とするため、CIのskipped_count=0は実境界テストの実行を証明しない。self-hosted環境からの変数継承は静的資料だけでは排除できず、常に未実行と断定できない。対象の5呼出しはすべて関数形式で、未登録となるtimeout形式の分岐は使用していない。
- 報告（未検証）: runner/tests/integration/awop-05-10-c1-macos-credential-host.test.ts:38 — A：test-only activation欠落、任意command、任意path、不正な署名identity 2値の拒否を検証。危険な任意入力を受けないfixture境界で、ticket:28-30に対応。5種類の入力は1登録内のassertionであり5件のテスト登録ではない。
- 報告（未検証）: runner/tests/integration/awop-05-10-c1-macos-credential-host.test.ts:74 — U：明示ゲート時のみ登録。UNSIGNEDシナリオで制約されたDeveloper ID文字列を受理し、値を結果に投影せずNOT_MEASURED／RELEASE_BLOCKERとする。実署名のidentity一致は実証しないため、独自性・他テストとの重複は未確定。
- 報告（未検証）: runner/tests/integration/awop-05-10-c1-macos-credential-host.test.ts:91 — C：コンパイル済fixture sourceを正規表現照合し、activationからsigningとverificationへのidentityの受け渡し、対象実行ファイルの検証呼出しを検出。署名という重要な性質を狙うが実動作ではなく内部の構文・呼出し順に依存する。
- 報告（未検証）: runner/tests/integration/awop-05-10-c1-macos-credential-host.test.ts:118 — C：固定実行環境とcodesign環境の分離、spawnSyncやstdio、killSignal等をsource textの構造で照合。セキュリティ上の意図は重要だが、挙動ではなく関数名・配置・実装形に依存し、低回帰検出価値の構造検査が中心。
- 報告（未検証）: runner/tests/integration/awop-05-10-c1-macos-credential-host.test.ts:152 — C：setup/cleanup、Keychain API、socket helper、entitlement、禁止文字列等を多数のsource regexで一括確認。重要な分離・cleanup意図はあるが、文字列の存在・不在から実行順序や実際の安全性は保証できない。各assertionを独立登録と数えない。
- 報告（未検証）: runner/tests/integration/awop-05-10-c1-macos-credential-host.test.ts:225 — A：合成Host結果のprojectionについて優先順位・reason、実OS測定、acceptance、release gate、安全値、凍結を検査。1登録内で11入力を反復：accepted before override、setup before both cleanups、missing child is not ready、host cleanup before override、override before outer cleanup fallback、outer cleanup fallback、override before signing fallback、measured boundary needs Developer ID、signature is separate from native boundary、override alone keeps not measured status、boundary fallback。異常時のfail-closedと理由の保持はticket:43-48に対応。
- 報告（未検証）: runner/tests/integration/awop-05-10-c1-macos-credential-host.test.ts:280 — A：Codable省略optionalのparse、setup失敗reasonの保持と全境界への投影、正常時のnullおよび失敗理由欠落時のfallbackを検査。ループ内9入力は runner/tests/fixtures/awop-05-10-c1-macos-credential-host/index.ts:25-35 の HOST_SANDBOX_NOT_MEASURED、TEST_MODE_NOT_MEASURED、TEMPORARY_ROOT_NOT_MEASURED、KEYCHAIN_SENTINEL_NOT_MEASURED、GIT_FIXTURE_NOT_MEASURED、SSH_FIXTURE_NOT_MEASURED、CHILD_LAUNCH_NOT_MEASURED、FIXTURE_SETUP_NOT_MEASURED、HOST_SETUP_NOT_MEASURED。別途successとmissingFailureReasonの2入力を検証するが全体で1登録。
- 報告（未検証）: runner/tests/integration/awop-05-10-c1-macos-credential-host.test.ts:376 — A：明示ゲート時のみ登録。ad-hoc署名Host/childの4境界、3継承状態、sentinel成功時のDENIEDとcleanup、未成功時のNOT_MEASURED、非公開Evidenceを実probeで検査。実OS境界はunitの合成結果で代替できない。ただしDeveloper ID acceptanceの成功を検証するテストではなく、sentinel失敗でもfail-closedなら通る。
- 報告（未検証）: runner/tests/integration/awop-05-10-c1-macos-credential-host.test.ts:430 — A：明示ゲート時のみ登録。UNSIGNEDとENTITLEMENT_MISMATCHの2シナリオを1登録で実行し、release blocker、production無効、境界・継承の未測定と安全なEvidenceを確認。UNSIGNEDのみsetup helperとoutcomeも確認。署名・entitlement不一致の実probe否定系はticket:47,56に対応。
- 報告（未検証）: runner/tests/integration/awop-05-10-c1-macos-credential-host.test.ts:455 — A：明示ゲート時のみ登録。BOUNDARY_NOT_MEASUREDでrelease blockerと境界未測定、CLEANUP_FAILUREで特定reason、cleanup失敗およびproduction無効を確認する2シナリオを1登録内で実行。実fixtureの失敗伝播は合成projectionだけでは同一境界と確認できない。
- 報告（未検証）: runner/tests/integration/awop-05-10-c1-macos-credential-host.test.ts:487 — A：明示ゲート時のみ登録。SETUP_HELPER_FAILUREでhelper自体はPASS、sentinel setup failure、release blocker、全境界NOT_MEASUREDと安全なEvidenceを検査。外部setup境界の失敗を実fixture経由で確認。
- 報告（未検証）: 登録数は静的宣言11、環境変数無効で6、有効で11。for文のパラメータは個別のnode:test登録ではなく1テスト内反復であり、途中失敗時は後続入力が実行されない。Aは重要な検出対象に基づく分類であり、リポジトリ全体に同等テストが存在しないことを厳密に証明したものではない。B/Eは同一境界・結果・故障を満たす具体的代替が確認できず、Fは互換性と動的参照を含め不要と断定できないため付与しない。
- 報告（未検証）: 提示された会話開始時git statusは基準commit ceec19caf5a86c11c8bd5c9709473338aa5586aeの短縮形ceec19cと一致するが、現在のHEADやその後の変更は独立に検証していない。

## Follow-up

- なし
