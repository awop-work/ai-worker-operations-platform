# test-audit-control-plane-batch-186 実行Summary

- Task: test-audit-control-plane-batch-186
- Worker: slot-2
- Attempt: 341bc3f6-6e88-418b-8a56-65f59749a2b6
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-20T02:41:37.229Z

## 実行結果

静的調査の結果、対象は宣言6件・実行時テスト6件。暫定分類は A:6、B:0、C:0、D:0、E:0、F:0、U:0。ループはテスト登録ではなく各テスト内の反復アサーション。実行状況と価値分類は別軸であり、実行可能なテストでも低価値になり得る。テストは実行していない。

## 変更Path

- なし

## 検証

- 静的確認のみ（テスト実行なし）: 対象ファイル全体、CI設定、テスト収集・除外ロジック、関連実装と要件を確認。ランタイム結果・DB保証は未検証。

## Findings

- 報告（未検証）: 基準: spec の requirements/06-task-assignment.md:29-41 はWeb自己割当と受領、同一Transaction、再送時の二重実行防止、認証済み本人の意思を要求。requirements/09-interface-and-artifacts.md:115 はWebとCLIの共通受領判定を要求する。Aは当該境界における重要な故障検出を根拠とする。全テストとの完全な重複不存在までは証明しておらず、削除判断には追加照合が必要。
- 報告（未検証）: tests/unit/web-self-task-receipt.test.ts:38 — A — 「Web receives actor identity and receipt outcome without supplying Runner or CLI identity」。POSTが認証session、projectContext、本人assigneeを操作に渡し、200・receiptを含むview・no-storeを返す。操作自体はmockのため実DBでの受領や原子性は証明しない。
- 報告（未検証）: tests/unit/web-self-task-receipt.test.ts:50 — A — 「receipt rejection exposes stable reason and retry time」。操作側の受領拒否 PROJECT_HEAVY_EXECUTION_LIMIT と retryAt を HTTP 409 の JSON に正確に投影する公開境界。制限自体の発動はmockであり検証しない。
- 報告（未検証）: tests/unit/web-self-task-receipt.test.ts:59 — A — 「foreign Origin and synthetic Runner or user identity cannot reach mutation」。foreign Originは403、追加フィールド runnerId／sessionId／userId は各400、いずれも mutation 未到達。4入力は1つの登録内で実行され、個別登録ではない。
- 報告（未検証）: tests/unit/web-self-task-receipt.test.ts:69 — A — 「receipt provenance used by WAITING retains actor, immutable version and digest fences」。正規化順序の異なるsafeParametersで正常受理、異なるactorを拒否し、expectedTaskVersion=8、executionId変更、action=RESUME、args追加、誤digestの5変更を拒否。src/control-server/task-assignment/web-receipt-provenance.ts:29-54 の識別・digest境界を直接検証する。5変更は個別テスト登録ではない。
- 報告（未検証）: tests/unit/web-self-task-receipt.test.ts:86 — A — 「Web receipt maps Admission before its Claim base and rejects foreign errors」。6通りの注入例外について公開結果を検証: admission→理由とretryAt付き拒否、version conflict→競合、persistence error→unavailable、ineligible→理由付き拒否、偽装ClaimReservationError→unavailable、P2034→競合。特にadmissionのサブタイプ順序と外来例外の分類を検知する。内部実装の順序自体ではなく外部観測結果を検証。6件は1登録内の反復。
- 報告（未検証）: tests/unit/web-self-task-receipt.test.ts:108 — A — 「Web replay rejects stale receipt state before checking membership」。現行状態はDUPLICATEを返し、世代変更、command invalidated、execution invalidated、task WAITING、task別担当、claim RELEASED、claim別担当、releasedAt設定の8状態はCONFLICT。membershipReads=1は正常ケースのみmembershipを読む順序も検証し、これは実装詳細を含むが stale rejection と冪等性が主な価値。8状態は個別登録ではない。
- 報告（未検証）: 実行経路の静的確認: tsconfig.control-plane-tests.json:61-63 は対象をコンパイル対象に含み、package.json:51-53 の check がビルド後 test:run:regular を呼ぶ。.github/workflows/ci.yml:17-39 はPR・手動実行のcheckで npm run check を実施。scripts/quality/run-compiled-tests.ts:44-60,71-122 は .test.js を収集してnode --testを起動し、scripts/quality/database-gate-test-paths.ts:11-13,126-151 の除外は integration パス限定。対象ファイルにskip条件は見当たらず、CIが先行処理を通れば実行対象。ただし実際のCI成功や実行実績は未確認。
- 報告（未検証）: 基準HEAD: .git/HEAD は develop を指し、.git/refs/heads/develop は指定の 926772ffe2e8b13644de942190671860012db6c7 と一致。作業ツリー差分は今回検証していない。

## Follow-up

- なし
