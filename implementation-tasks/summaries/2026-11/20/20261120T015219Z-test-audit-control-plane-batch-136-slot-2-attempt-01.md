# test-audit-control-plane-batch-136 実行Summary

- Task: test-audit-control-plane-batch-136
- Worker: slot-2
- Attempt: ce7ff123-1bf1-4977-92da-abe8417c1ee8
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-20T01:52:19.312Z

## 実行結果

静的調査: test宣言10件、登録される実行時テスト10件。主分類はA 9件、U 1件、B/C/D/E/F 0件。Aは確認した範囲で重要な契約・境界を検出するという判断であり、全テスト群における一意性を完全に証明したものではない。ループはテストを追加登録せず、単一テスト内で複数入力を検査する。実行状態と検出価値は重複し得るが、対象にDを裏付ける条件は確認できなかった。

## 変更Path

- なし

## 検証

- 静的読取: 対象2ファイル、package.json、CI workflow、テストコンパイル設定、compiled test runner、DB gate filter、関連要件: 完了。テストやコマンドは実行していない。基準commit 926772ffe2e8b13644de942190671860012db6c7 は提示された前提であり、現在HEADは独立検証していない。

## Findings

- 報告（未検証）: 根拠: requirements/08-maps.md:110 は不一致・同一性不明時のApprovalと通常更新時の非作成を規定し、requirements/09-interface-and-artifacts.md:218 と requirements/13-decisions.md:21 はArtifactの明示共有とRaw出力の境界を定める。
- 報告（未検証）: tests/unit/awop-09-05-c2-i1-dashboard-map-change-approval-read.test.ts:222 — A: normalizes the authoritative approval candidate to a limited scoped projection。変更識別子・表示要約・Evidence・gate version・操作選択肢、およびrawProposal非露出を検査する公開向け投影の重要契約。
- 報告（未検証）: tests/unit/awop-09-05-c2-i1-dashboard-map-change-approval-read.test.ts:236 — A: dashboard evidence hides local paths and credential-like summaries。Unixパス、Windowsパス、token形式、秘密鍵ヘッダーは種別名へ置換、正常要約は維持。approval投影とevidenceMapの2経路で検査。外側5入力×内側の文字列／オブジェクト形式2入力の合計、approval 5回・evidenceMap 10回の検査であり、登録テストは1件。
- 報告（未検証）: tests/unit/awop-09-05-c2-i1-dashboard-map-change-approval-read.test.ts:264 — A: fails closed for cross-project gate targets, incomplete gate versions, and normal matches。異なるProjectのgate target、version欠落、AUTO_APPLYかつ非承認要求の3入力がそれぞれnullとなることを検査。
- 報告（未検証）: tests/unit/awop-09-05-c2-i1-dashboard-map-change-approval-read.test.ts:294 — A: serializes the Dashboard approval contract without proposal or log bodies。実際のタスクserializer出力についてreasonCode保持およびrawProposal/rawLog非露出を検査。:222のprojection単体と異なる境界。
- 報告（未検証）: tests/unit/awop-09-08-artifact-share-ingress.test.ts:153 — A: Server ingress requires confirmation, C0 create, and ARTIFACT_SHARED Audit。未確認時の拒否とrepository/audit非呼出、確認済み時の作成・Audit種別・subject・安全なmetadata・同じtransactionの受渡しを検査。mockなので実DBのatomicity自体は証明しない。
- 報告（未検証）: tests/unit/awop-09-08-artifact-share-ingress.test.ts:182 — A: Server ingress rejects crossing, unsupported, raw, and unscanned input before C0。project-b、VALIDATION、UNSCANNED、rawLog付加の4入力ごとのエラーとrepository/audit非呼出を検査する。ループは登録を増やさず1テスト。
- 報告（未検証）: tests/unit/awop-09-08-artifact-share-ingress.test.ts:203 — A: One-argument ingress compensates a created body when the transaction fails。疑似commit失敗の伝播とcompensation要求のartifact ID、kind、size、digest形式、actorを検査する回復境界。実際のbody削除はこのmockでは未検証。
- 報告（未検証）: tests/unit/awop-09-08-artifact-share-ingress.test.ts:230 — A: C0 quota errors prevent a later Audit append。quota超過エラーのコード伝播とaudit非追加を検査し、失敗操作に対する誤った成功監査を防ぐ。呼出回数のassertもあるが分類は失敗時の観測可能な契約に基づく。
- 報告（未検証）: tests/unit/awop-09-08-artifact-share-ingress.test.ts:264 — U: normalizes all five C0 lifecycle intents to the Audit append contract。PLANNED/PENDING_DELETION、CANCELED/ATTACHED、SUCCEEDED/DELETED、FAILED/DELETE_FAILED、RETRIED/PENDING_DELETIONの5組を単一テストで実行し、各eventKindとsubjectIdのみ検査する。SUCCEEDEDにはkind、size、digest、actor、日時、reasonも入力するが、それらの出力はassertしていない。重要な契約候補だが他テストとの同一境界の重複や固有価値は未確定。
- 報告（未検証）: tests/unit/awop-09-08-artifact-share-ingress.test.ts:300 — A: Lifecycle normalization rejects raw metadata, foreign Projects, and bad states。rawLog入りmetadata、異Project、SUCCEEDEDとPENDING_DELETIONの不整合をそれぞれ拒否するProject分離・監査安全性の検査。
- 報告（未検証）: CI静的経路: .github/workflows/ci.yml:18-39 のregular checkはRUN_DATABASE_INTEGRATION=0でnpm run checkを呼ぶ。package.json:51-53、tsconfig.control-plane-tests.json:69、scripts/quality/run-compiled-tests.ts:44-60,80-85,98-122により対象のawop-*.test.tsはコンパイル後発見される。scripts/quality/database-gate-test-paths.ts:11-13,126-151の除外はintegrationパスだけに作用するため対象unitは除外されない。テスト本体にskip条件はない。実CIの成功や実際の実行履歴は未確認。
- 報告（未検証）: 比較候補 tests/integration/awop-09-08-artifact-share-transaction.test.ts:28-44,127-128 は専用DBとopt-inが条件の別境界であり、同じ入力・観測結果・故障を満たす安定した代替とは確認していない。B/E判定に用いていない。

## Follow-up

- なし
