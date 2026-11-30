# test-audit-control-plane-batch-144 実行Summary

- Task: test-audit-control-plane-batch-144
- Worker: slot-3
- Attempt: 5e82622e-95b2-45bd-bbcb-b1081af63559
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-20T02:01:21.017Z

## 実行結果

静的調査。対象はトップレベル宣言11件、ループ内のサブテスト宣言箇所2件。通常登録される実行単位は親11件と子40件の計51件。主分類はD 46件、A 3件、U 2件、B/C/E/F 0件。DはCI実行状態の分類であり、テスト内容の価値が低いことや削除可能性を意味しない。テスト・コマンドは実行していない。基準commit 926772ffe2e8b13644de942190671860012db6c7 からの変更有無は独立検証していない。

## 変更Path

- なし

## 検証

- 静的読取: CI workflow、package.json、tsconfig、compiled-test runner、対象テストと関連実装・正式Ticket: 実施。テスト実行なし。

## Findings

- 報告（未検証）: CI根拠: .github/workflows/ci.yml:18-39 はPRと手動実行のcheckで npm run check を実行し、package.json:22-23,45,51-53 は3つのrepository targetをcompileし通常テストを実行する。scripts/quality/run-compiled-tests.ts:44-60,71-86,98-125 は dist 配下の3 targetから .test.js を収集しDB gateを除外して起動する。tsconfig.control-plane-tests.json:69 の tests/unit/awop-*.test.ts は直下のみで、対象C12のサブディレクトリを含まない。同設定:70-74の個別・再帰includeにも該当せず、tsconfig.repository-remaining.json:33-97 および tsconfig.repository-maintenance.json:28-38 にも含まれない。コード検索でも当該ファイルへのimport/明示実行は見つからなかった。したがって通常のクリーンCI buildではC12の6親・40子がコンパイル対象外でD。残存distや別途の直接実行があればその限りではない。C13ファイルは直下globに含まれ、DB gate除外はintegrationパスのみ（scripts/quality/database-gate-test-paths.ts:11-13,126-153）。個々のテストにskip条件はない。
- 報告（未検証）: 以下 C12 は tests/unit/awop-09-21-c12-d2/cli-availability.test.ts、C13 は tests/unit/awop-09-21-c13-d1-specification-intent-review-ingress.test.ts の略。仕様根拠: implementation-tasks/09-interface-and-artifacts/tickets/AWOP-09-21-C12-D2-control-cli-availability.md:12-14,23-27,35-39 は現行Session、古い状態の抑止と秘密値を規定。対応実装 src/control-server/persistence/runner-cli-availability-repository.ts:227-315。
- 報告（未検証）: C12:56 D — 親1件。正常REPORT entriesと単一テスト内の5反復を検証。反復はclosed session、old session、stale heartbeat、offline runner、old stored generationであり、個別登録ではない。閉鎖、session不一致、30001ms、generation不一致は同ファイル:136の子テストにも同境界・UNKNOWNで現れるが、この親は正常とofflineも併せて検証するため全体をBとしない。
- 報告（未検証）: C12:102 D — 親1件。以下22子を登録し、入力異常時UNKNOWNの同一オブジェクトを検証。子の入力一覧は次の22件。
- 報告（未検証）: C12:104,128 D — missing runner identifier: runnerId=null → UNKNOWN。
- 報告（未検証）: C12:105,128 D — empty runner identifier: runnerId='' → UNKNOWN。
- 報告（未検証）: C12:106,128 D — whitespace runner identifier: runnerId=' runner-d2' → UNKNOWN。
- 報告（未検証）: C12:107,128 D — path-shaped runner identifier: runnerId='runner/d2' → UNKNOWN。
- 報告（未検証）: C12:108,128 D — oversized runner identifier: runnerId='r'.repeat(513) → UNKNOWN。
- 報告（未検証）: C12:109,128 D — missing clock: now=null → UNKNOWN。
- 報告（未検証）: C12:110,128 D — invalid clock: now=Invalid Date → UNKNOWN。
- 報告（未検証）: C12:111,128 D — missing session: session=null → UNKNOWN。
- 報告（未検証）: C12:112,128 D — missing stored report: stored=null → UNKNOWN。
- 報告（未検証）: C12:113,128 D — invalid session identifier: session.runnerSessionId='bad session' → UNKNOWN。
- 報告（未検証）: C12:114,128 D — missing stored session identifier: stored.runnerSessionId=undefined → UNKNOWN。
- 報告（未検証）: C12:115,128 D — invalid stored session identifier: stored.runnerSessionId='bad/session' → UNKNOWN。
- 報告（未検証）: C12:116,128 D — negative session generation: session.restoreGeneration=-1n → UNKNOWN。
- 報告（未検証）: C12:117,128 D — fractional session generation: session.restoreGeneration=3.5 → UNKNOWN。
- 報告（未検証）: C12:118,128 D — missing session generation: session.restoreGeneration=undefined → UNKNOWN。
- 報告（未検証）: C12:119,128 D — negative stored generation: stored.restoreGeneration=-1n → UNKNOWN。
- 報告（未検証）: C12:120,128 D — unsafe stored generation: Number.MAX_SAFE_INTEGER+1 → UNKNOWN。
- 報告（未検証）: C12:121,128 D — missing stored generation: stored.restoreGeneration=null → UNKNOWN。
- 報告（未検証）: C12:122,128 D — missing heartbeat: lastHeartbeatAt=null → UNKNOWN。
- 報告（未検証）: C12:123,128 D — invalid heartbeat: lastHeartbeatAt=Invalid Date → UNKNOWN。
- 報告（未検証）: C12:124,128 D — missing report payload: report=undefined → UNKNOWN。
- 報告（未検証）: C12:125,128 D — malformed report payload: entries=[] → UNKNOWN。
- 報告（未検証）: C12:136 D — 親1件。以下18子を登録。各子は期待REPORTまたはUNKNOWNに加え配列・各要素のfreezeを検証。
- 報告（未検証）: C12:138,158 D — credential omitted: credentialValid省略 → REPORT。
- 報告（未検証）: C12:139,158 D — credential explicitly undefined: credentialValid=undefined → REPORT。
- 報告（未検証）: C12:140,158 D — credential true: credentialValid=true → REPORT。
- 報告（未検証）: C12:141,158 D — credential false: credentialValid=false → UNKNOWN。
- 報告（未検証）: C12:142,158 D — credential null: credentialValid=null → UNKNOWN。
- 報告（未検証）: C12:143,158 D — credential truthy string: credentialValid='true' → UNKNOWN。
- 報告（未検証）: C12:144,158 D — credential truthy number: credentialValid=1 → UNKNOWN。
- 報告（未検証）: C12:145,158 D — normalized numeric generations: session/storedのgeneration=3 → REPORT。
- 報告（未検証）: C12:146,158 D — disconnected session: status=DISCONNECTED → UNKNOWN。
- 報告（未検証）: C12:147,158 D — closed session: closedAt=NOW → UNKNOWN。
- 報告（未検証）: C12:148,158 D — session runner mismatch: session.runnerId='other-runner' → UNKNOWN。
- 報告（未検証）: C12:149,158 D — stored runner mismatch: stored.runnerId='other-runner' → UNKNOWN。
- 報告（未検証）: C12:150,158 D — stored session mismatch: stored.runnerSessionId='other-session' → UNKNOWN。
- 報告（未検証）: C12:151,158 D — stored generation mismatch: stored.restoreGeneration=2n → UNKNOWN。
- 報告（未検証）: C12:152,158 D — future heartbeat: heartbeat=NOW+1ms → UNKNOWN。
- 報告（未検証）: C12:153,158 D — 29999ms heartbeat: heartbeat=NOW-29999ms → REPORT。
- 報告（未検証）: C12:154,158 D — 30000ms heartbeat: heartbeat=NOW-30000ms → UNKNOWN。
- 報告（未検証）: C12:155,158 D — 30001ms heartbeat: heartbeat=NOW-30001ms → UNKNOWN。
- 報告（未検証）: C12:168 D — 親1件。mock transactionのupsert内容・generation変換・version incrementを検証し、rawOutput付きreportはinvalidかつ書込みなし、storage errorは伝播することも検証。mockのため実DBの原子性は証明しない。
- 報告（未検証）: C12:251 D — 親1件。本人Runner responseの安全なCLI projectionを検証し、localPathやRunnerの余剰fieldを拒否する。
- 報告（未検証）: C12:321 D — 親1件。principal付きreportがCLI handlerに1回配送され、handler未設定ならINGRESS_REJECTEDになることを検証。これ自体は認証失効やDB mutationの検証ではない。
- 報告（未検証）: C13:112 A — 成功した仕様意図review結果を公開protocol parserとserializerに通し、commandに対応したdeliveryのresultIdを確認。公開境界における正常な結果形式と相関を検出。
- 報告（未検証）: C13:137 A — 公開result parserがevidence.request.goal内の秘密値らしい入力を拒否することを検証。例外の種類までは限定しない。
- 報告（未検証）: C13:156 A — 外側requestVersionだけを1にしたreview結果を公開parserが拒否することを検証。stale identity fenceの局所的な不一致検出であり、実DBでのstale拒否は証明しない。
- 報告（未検証）: C13:165 U — mock repositoryへの入力引渡しとCREATEDからreviewを返すadapter契約を検証。src/control-server/request/specification-intent-review-ingress.ts:30-37 に対応。利用側・production経由で同じ故障を検出する安定した代替は確認できず、単なる低価値mock詳細とも断定できない。
- 報告（未検証）: C13:189 U — mock repositoryのREJECTEDオブジェクトを同一参照で返すことを検証。同実装:34-36に対応するが、実際のstale判定自体は検査しない。tests/integration/awop-09-21-c13-d1/specification-intent-review.test.ts:617 はrepository結果のstale拒否で、同じingress戻り値境界を確認した証拠ではないためBとしない。
- 報告（未検証）: B/Eは同一入力境界・観測結果・故障を覆う代替が確認できないため採用しない。Fは動的参照や互換性を十分証明できず採用しない。DのC12各ケースはCI外でも個別実行されれば意味ある安全性・契約検出を持ち得る。CI組込みや削除は本報告では実施・決定しない。

## Follow-up

- C12の未実行分をCIに含めるべきか、担当者が価値と既存coverageを照合して判断する。
- C13:165,189の同一ingress境界を通る代替テストの有無を必要に応じて追加調査する。
- 基準commitと実際の調査時HEADの一致を、許可されたread-only git操作で確認する。
