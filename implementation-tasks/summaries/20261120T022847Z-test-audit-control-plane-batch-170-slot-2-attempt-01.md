# test-audit-control-plane-batch-170 実行Summary

- Task: test-audit-control-plane-batch-170
- Worker: slot-2
- Attempt: be0796af-e6a2-4e53-a0e6-02e24f17b83c
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-20T02:28:47.605Z

## 実行結果

静的調査の結果、宣言15件、通常の登録実行ケース15件（invite 9件、map 6件）。ループはすべてテスト本体内の反復であり、追加のテスト登録はない。主分類は A 11、U 4、B/C/D/E/F 各0。実行状況と検出価値は別軸であり、CIで実行対象であることは価値や成功を保証しない。テストは実行していない。先行監査の分類は使用していない。

## 変更Path

- なし

## 検証

- 静的読取: 対象2ファイル、CI、package.json、tsconfig、compiled test runner、関連要件: 15宣言・15登録を確認。テスト実行、CI実績、実DBの挙動は未検証。

## Findings

- 報告（未検証）: 実行経路: .github/workflows/ci.yml:18-39 はPRと手動実行のcheckで RUN_DATABASE_INTEGRATION=0 の npm run check を呼ぶ。package.json:43-45,51-53、tsconfig.control-plane-tests.json:79,144 が両ファイルのコンパイルと通常テスト実行を指定し、scripts/quality/run-compiled-tests.ts:44-61,71-85,98-125 が .test.js を発見してNodeに渡す。DBゲート除外は scripts/quality/database-gate-test-paths.ts:11-13,126-153 の integration パスに限定され、両 unit ファイルは除外対象ではない。実際のCI実行成功は未確認。
- 報告（未検証）: 要件根拠: spec の requirements/02-project-access.md:52-61 は招待の7日期限、一回限り、状態、再発行、平文非保存を規定し、requirements/03-request-contract.md:86-90 は現在世代と所有境界の保持、同一Snapshotの確認済みEvidenceの継承と未確認内容の自動昇格禁止を規定する。以下のAは個々の重要境界の検出に基づく暫定的な保持推奨であり、全リポジトリの全代替テストに対する完全な唯一性証明ではない。
- 報告（未検証）: tests/unit/invite-repository.test.ts:297 — A — issue: 正規化した宛先、project/issuer/role、PENDING/version 0、ハッシュ、TTL、作成入力を確認。保存レコードにtoken属性がないことも確認するが、平文を入力していないため特定文字列の不在だけでは平文非保存の全経路を証明しない。
- 報告（未検証）: tests/unit/invite-repository.test.ts:326 — A — accept: 期限直前の成功とversion増分、ACCEPTED/DECLINED/REVOKED/EXPIRED後の再受諾拒否を検出。EXPIREDケースは時刻も期限切れなので、状態だけによる拒否を独立には証明しない。末尾の3状態のループは1登録内の反復。
- 報告（未検証）: tests/unit/invite-repository.test.ts:409 — A — 期限ちょうどのacceptがnullで、PENDING/version 0を含む保存行を変更しないことを確認。
- 報告（未検証）: tests/unit/invite-repository.test.ts:435 — U — email正規化・拒否フィールド、role/id/issuerの正負値、repositoryの入力拒否とcreateなしを確認。重要な入力境界だが、他の安定テストとの完全一致や個別境界の唯一性は未確認。内部ループのemailは a、a@@b、@example.test、a@、長さ65のlocal部、長さ256のdomain、空白入り、先頭ドットdomain、末尾ドットdomain、連続ドットdomain。issueの不正組は recipientEmail=invalid、issuedByUserId=bad/id、roleKey=INVALID。
- 報告（未検証）: tests/unit/invite-repository.test.ts:457 — U — tokenHash受理 hash/a/b/513文字、拒否 空文字・先頭空白・内部空白・NUL・数値1、version受理 0/2147483647、拒否 -1/1.5/2147483648/文字列0/NaN と各結果形式を確認。入力境界の意義はあるが、この全組合せの唯一性や代替の同等性は未確認。
- 報告（未検証）: tests/unit/invite-repository.test.ts:474 — A — 偽造project context、不正role/hash、余分な平文tokenを拒否してcreateなし、別projectのacceptを拒否して更新なし、不正versionを拒否。version反復値は -1、1.5、MAX_SAFE_INTEGER、文字列0。
- 報告（未検証）: tests/unit/invite-repository.test.ts:530 — U — tokenHashによる内部検索の存在/不在と、破損hashまたは未知roleの読取時のinvariant failureを確認。復旧・安全性に関連するが、内部lookupと破損検出の重複や実運用上の固有価値は調査証拠不足。
- 報告（未検証）: tests/unit/invite-repository.test.ts:562 — A — 更新後の2回目の読取に不正roleを注入し、エラー後にPENDING/version 0へ戻ることを確認。memory transactionのrollbackであり実DBの原子性を証明しない。
- 報告（未検証）: tests/unit/invite-repository.test.ts:585 — A — transaction-bound reissueで旧招待revokeと新招待issueの後、callback失敗またはAudit相当callback失敗の両方で旧招待復元・新hash不在を確認。反復は callback failure と audit failure の2組で、Audit書込みそのものや実DBのrollbackは模擬していない。transaction呼出し数と同一transactionも確認。
- 報告（未検証）: tests/unit/map-snapshot-confirmed-evidence.test.ts:39 — A — unchanged copyの1件作成、再実行時の重複防止、confirmed root検索条件、所有・実行・contract等9属性、target/status、異なるdigest、provenance、元データ不変を確認。属性確認ループは追加登録ではない。
- 報告（未検証）: tests/unit/map-snapshot-confirmed-evidence.test.ts:58 — A — 異なるidentityまたはimmutable snapshotを拒否し作成しない。11反復: projectId、repositoryId、restoreGeneration、mapKind、baseCommitSha、sourceDigest、status、同一mapVersionId、空versionNodes、変更responsibility、追加edge。
- 報告（未検証）: tests/unit/map-snapshot-confirmed-evidence.test.ts:72 — A — rootなしでは0件・作成なし、summary=nullのrootは拒否・作成なし。未確認の証拠を作らない境界と不正summaryのfail-closedを検出。
- 報告（未検証）: tests/unit/map-snapshot-confirmed-evidence.test.ts:81 — A — 適用済みsnapshotのリンクでTASK ownershipとcontract、APPROVED_APPLICATION provenanceを保持。mockは証明条件を検証しないため、承認やintegrationの正当性自体は証明しない。
- 報告（未検証）: tests/unit/map-snapshot-confirmed-evidence.test.ts:93 — U — 検索結果nullのときproof mismatchとなり作成しないことは検出。fixtureのfindFirstは入力evidenceId以外の検索条件を評価しないため、タイトルにある個々のtask・status・generation不一致を実際に検出できるとは言えず、全体としての固有価値は未確定。これは一部の想定故障を検出できないこととテスト自体の実行可能性が重なる例であり、Dと断定しない。
- 報告（未検証）: tests/unit/map-snapshot-confirmed-evidence.test.ts:99 — A — 既存コピーのlineageを変更すると再試行を拒否し追加作成しない。10反復: status、restoreGeneration、ownershipKind、taskId、contractVersionId、executionId、artifactId、sourceKind、evidenceKind、contentDigest。
- 報告（未検証）: B/Eは入力境界・観測結果・故障が一致する具体的な代替の確認が必要なため、推測して割り当てていない。C/Fも十分な根拠なし。各ファイルのテスト本体内ループは初回失敗で残りが実行されない可能性がある。
- 報告（未検証）: 基準は指定された 926772ffe2e8b13644de942190671860012db6c7。提供された開始時git statusは同コミットの短縮形を示すが、独立したHEAD検証は行っていない。後続変更を示す証拠は調査中に観測していない。

## Follow-up

- なし
