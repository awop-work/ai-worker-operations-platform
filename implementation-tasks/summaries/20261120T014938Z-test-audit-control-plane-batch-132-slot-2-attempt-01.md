# test-audit-control-plane-batch-132 実行Summary

- Task: test-audit-control-plane-batch-132
- Worker: slot-2
- Attempt: f628ab45-09a3-4833-84b5-54a8210ba3b9
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-20T01:49:38.209Z

## 実行結果

静的監査: 対象ファイルには test 宣言8件、実行時に登録されるテスト8件。主分類は A=7、U=1、B/C/D/E/F=0。ループはテスト登録ではなく各テスト内の反復。実行状態と検出価値は別軸であり、重複し得る。テスト実行・外部接続・ファイル変更は行っていない。基準 926772ffe2e8b13644de942190671860012db6c7 は依頼の提示値であり、実際の HEAD は独立確認していない。

## 変更Path

- なし

## 検証

- 静的読取: 対象テスト、package.json、CI workflow、tsconfig、compiled-test runner、database gate filter、対象正式Ticket・要件・関連テスト: 完了。実行条件は静的推論のみ。テストやコマンド実行は禁止されているため未実施。

## Findings

- 報告（未検証）: CI: .github/workflows/ci.yml:33-39 の PR／手動 check は npm run check、package.json:43-45,51-53 はテストをビルドして regular runner を起動する。tsconfig.control-plane-tests.json:69 は対象を含み、scripts/quality/run-compiled-tests.ts:44-60,81-86,98-122 はコンパイル済みテストを探索・実行する。scripts/quality/database-gate-test-paths.ts:11-13,126-151 の除外対象は integration のみであり、この unit ファイルは対象外。ビルド・先行チェック成功が前提で、実CIでの実行や成功は未確認。条件未成立を根拠とする D はない。
- 報告（未検証）: tests/unit/awop-09-04-c0-i1-request-contract-read.test.ts:40 — A: approved Evidence の参照・project境界、不正値拒否と安全な投影を1登録テストで検出。12反復は (fields, refs, visible): (contractVersionId=null, [], true), ({}, [], true), (other-version, [], false), (other-version, [evidence-read], true), (contractVersionId='', [evidence-read], true), (other-version, [other-evidence], false), (projectId=other-project, [evidence-read], false), (taskId='', [evidence-read], false), (evidenceKind='', [], false), (sourceKind='x'×8193, [], false), (contentDigestにNUL, [], false), (contractVersionId=other-version と artifactId='', [evidence-read], false)。可視時は配列・要素のfreeze、safeSummaryとcreatedAtの複製も検査。プロパティ取得順のProxyアサーションは私的実装詳細の C 的側面を持つが、主分類は公開境界の A。
- 報告（未検証）: tests/unit/awop-09-04-c0-i1-request-contract-read.test.ts:108 — A: 会話メッセージsequenceを文字列として返す正常境界と不正値拒否を1登録テストで検出。受理反復は 0, -0, 1, Number.MAX_SAFE_INTEGER, 0n, 1n, 999999999999999999999n；拒否反復は -1, -1n, 0.5, NaN, Infinity, Number.MAX_SAFE_INTEGER+1, null, undefined, '1', true, {}。bigint は safe integer に限定されず、テスト名だけでは判別できない。
- 報告（未検証）: tests/unit/awop-09-04-c0-i1-request-contract-read.test.ts:269 — A: Requester GET の contractVersion 投影、project/request/requester/version/contract/repositories 結合、ストア読取引数と secret 不在を検査。status は CONTRACT_DRAFT と AWAITING_REQUESTER_APPROVAL の2反復であり各々別登録ではない。受入根拠は spec:implementation-tasks/09-interface-and-artifacts/tickets/AWOP-09-04-C0-I1-requester-contract-version-read-projection.md:50-57。
- 報告（未検証）: tests/unit/awop-09-04-c0-i1-request-contract-read.test.ts:309 — A: pending 不在でも200と requestId を保ち contractVersion を出さない、承認誤認防止の公開契約。spec の同 Ticket:55 に対応。tests/integration/awop-09-04-c0-i1-request-contract-read.test.ts:226-245 も同じHTTP結果を確認するが、実DB環境に依存するため、この確認のみでは安定した代替 B と断定しない。
- 報告（未検証）: tests/unit/awop-09-04-c0-i1-request-contract-read.test.ts:324 — A: 非Requesterに404を返し Version read を呼ばないことを検出。Request APIの所有者判定自体はハーネスで模擬しており、実認可の全体証明ではない。spec:requirements/03-request-contract.md:130 と Ticket:54 が根拠。
- 報告（未検証）: tests/unit/awop-09-04-c0-i1-request-contract-read.test.ts:339 — A: 不一致requestId、foreign repository scope、不完全contract、無効digest の4入力を個別に与え、それぞれHTTP 503を検査する1登録テスト。公開前のfail-closed契約を検出するが、本文中の全機密値が欠落すること自体は直接検査しない。spec の Ticket:53 に対応。
- 報告（未検証）: tests/unit/awop-09-04-c0-i1-request-contract-read.test.ts:388 — U: Request API がversion storeへ projectContext/requestIdを渡し、返されたversion IDを返すことを検査。repository.read は引数を検証せず常に所有Requestを返すため、テスト名の private Request への requester binding は単独では証明しない。公開認可境界の独自検出か、内部委譲確認かは追加比較が必要。
- 報告（未検証）: tests/unit/awop-09-04-c0-i1-request-contract-read.test.ts:454 — A: 不正な ALLOWED 認可結果をHTTP 503で拒否し Request/Contract readを0回にする。7反復: projectId=other-project、userId=other-read、projectContext=other-project、operationKey=TASK_EXECUTE、permissionVersion=-1、0.5、Number.MAX_SAFE_INTEGER+1。1登録テストであり認可境界の防御を検出。
- 報告（未検証）: A は確認した振る舞いの重要性と調査した範囲で特定できた独自の否定・正常入力に基づく暫定維持判断であり、全リポジトリの全テストについて形式的に一意と証明したものではない。B/Eに必要な同一境界・結果・障害の安定した代替は確認できず、Fに必要な互換性・動的参照の廃止証拠も確認できない。

## Follow-up

- なし
