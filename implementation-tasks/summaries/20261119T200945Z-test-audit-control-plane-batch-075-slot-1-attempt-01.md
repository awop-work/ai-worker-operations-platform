# test-audit-control-plane-batch-075 実行Summary

- Task: test-audit-control-plane-batch-075
- Worker: slot-1
- Attempt: 2ac40f55-8d3d-43c7-a5e6-49dd8f455692
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-19T20:09:45.841Z

## 実行結果

静的監査。宣言18件、登録される実行時テスト18件（D0 9、D1 9）。分類はA 17、U 1、B/C/D/E/F 0。ループは既存テスト内の入力反復であり、テストの追加登録ではない。実行・ファイル変更はしていない。Aは記載した重要境界を維持する判断であり、全リポジトリの重複不存在を証明したものではない。

## 変更Path

- なし

## 検証

- 静的確認: 指定2ファイル、関連Ticket・要件、package.json、CI workflow、テスト収集コード、代替候補を閲覧: 完了。18件のtest()宣言を確認し、ループは登録ではなくテスト本体内の反復と確認。テスト実行は禁止されているため未実施。

## Findings

- 報告（未検証）: 根拠: 仕様のrequirements/04-workflow.md:96-100、正式Ticket implementation-tasks/04-workflow/tickets/AWOP-04-03-D0-supervisor-proposal-schema.md:24-34 および AWOP-04-03-D1-supervisor-routing-validation.md:22-37 は、提案の型・Identity・状態変更分離とProject/Contract/Version検証を要求する。
- 報告（未検証）: CI: .github/workflows/ci.yml:18-39 はPRと手動実行のcheckでnpm run checkを実行。package.json:45,51-53、tsconfig.control-plane-tests.json:69、scripts/quality/run-compiled-tests.ts:44-60,81-85,98-125により両unitファイルをコンパイル・発見して実行する構成。scripts/quality/database-gate-test-paths.ts:11-13,126-152の除外はintegrationパス対象で、これらunitは除外されない。ビルド成功等が前提で、実際のCI結果は未確認。実行状況と価値は別軸で重なり得るが、両ファイルにskip条件はなくDの根拠はない。
- 報告（未検証）: D0 tests/unit/awop-04-03-d0-supervisor-proposal-schema.test.ts:122 A — 7種類すべての正常proposalをparseしてkindを確認し、freezeとstatus/state不在も確認。7種類はCLARIFYING、CONTRACT_DRAFT、EXPLORE_DECISION、TASK_PLAN、EVIDENCE_INTEGRATION、REPLAN、CONFLICT_REVIEW。mapとforは単一テスト内。
- 報告（未検証）: D0 :146 A — requestId/evidenceRefs欠落、TASK_PLANのcontractVersionId欠落、REPLANのtaskId欠落、別Project evidenceを拒否し、共通の安全なエラーを確認する。
- 報告（未検証）: D0 :180 A — Taskの余分なstatus、別ProjectのContract、重複Evidenceを拒否。異なる3境界が1件に同居する。
- 報告（未検証）: D0 :218 U — parse済みの値をtype guardでtrue、空objectと余分なpropertyをfalseと確認。既存パーサーの拒否に重なるが、isSupervisorProposal固有の呼び出し契約を代替する同等テストを特定できず、BやCと断定しない。
- 報告（未検証）: D0 :225 A — TASK_PLAN payload内のtransitionを拒否。proposal自体が状態遷移でないという境界を直接確認する。
- 報告（未検証）: D0 :238 A — goalの通常の改行・タブを保持し、kindとContract Version identityを維持。反復パラメータはLF、CRLF、TABの3つで単一登録。
- 報告（未検証）: D0 :250 A — goal内のNUL、垂直タブ、ESC、DELの4種類を拒否し、requestIdとcontractVersionIdに改行を含む2種類も拒否。計6反復で単一登録。
- 報告（未検証）: D0 :261 A — hostile ProxyのownKeysが投げた詳細を固定エラーに正規化し、詳細漏出を防ぐ。
- 報告（未検証）: D0 :266 A — nested Contractの正常round-trip、空goal拒否、nested hostile Proxyの固定エラー化を確認。複数の結果を一つのテストで検出する。
- 報告（未検証）: D1 tests/unit/awop-04-03-d1-supervisor-routing-validation.test.ts:38 A — current Request versionを受理し、古いRequest versionをSTALE、foreign proposal projectをPROJECT_SCOPEとして拒否。
- 報告（未検証）: D1 :71 A — serverのallowedRepositoryIds外のContract DraftをCONTRACT_SCOPEとして拒否。名前にstale versionとあるが、実際にはversionを一致させておりstaleはこのテストでは検証しない。
- 報告（未検証）: D1 :159 A — strict modeで正常受理、古いRequest counter、古いContract counter、異なるContract Version IDをそれぞれSTALE拒否。tests/unit/awop-04-03-r8-server-owned-proposal-boundary.test.ts:91 は前の3挙動に重なるが、異なるContract IDの検査は同テストにないため全体をBにしない。
- 報告（未検証）: D1 :202 A — Evidenceの選択Contract所属を確認。単一テスト内の4パラメータは一致→受理、contractVersionId欠落→CONTRACT_SCOPE、別ID→CONTRACT_SCOPE、null→INPUT_INVALID。
- 報告（未検証）: D1 :226 A — current Project initial-analysis Evidenceとcurrent Mapを受理し、16変種を拒否。変種はforeign evidence project、ownership TASK、taskIdあり、contractVersionIdあり、RETIRED evidence、旧generation、map null、foreign map project、map ID不一致、foreign repository、異なるmapKind、RETIRED map、旧map generation、version 0、version安全整数超過、不正commit SHA。拒否結果のみで、拒否理由の正確性までは確認しない。ループは単一登録。
- 報告（未検証）: D1 :285 A — Task自体にContract IDがなくても、それを所有するTask PlanのapprovedContractVersionIdを通じてstrict validationが受理する永続モデル形状を確認。
- 報告（未検証）: D1 :308 A — strict snapshotからcurrentContractVersion、currentTask、currentExecution、evidence、currentRestoreGenerationを順に欠落させ、REJECTEDかつNOT_FOUNDまたはINPUT_INVALIDを確認。5反復は単一登録であり、各項目に固有の正確なエラーコードは検証しない。
- 報告（未検証）: D1 :333 A — async server-owned readerでContract、Task、Execution、Evidenceを解決して受理し、foreign Task reader結果をPROJECT_SCOPE拒否。reader引数と呼出順もassertするが、順序部分は実装詳細であり重要なscope拒否と混同しない。
- 報告（未検証）: D1 :433 A — Task Planの主Taskと依存Taskをreader経由で取得して受理し、空readerをINPUT_INVALID拒否。呼出順assertも含む。tests/unit/awop-04-03-r8-server-owned-proposal-boundary.test.ts:142 は正常な両Task解決を類似検査するが、空reader拒否まで同一とは確認できないためテスト全体をBにしない。
- 報告（未検証）: 基準commit 926772ffe2e8b13644de942190671860012db6c7 は依頼提供値。HEADの独立照合は未実施で、後続変更を示す証拠は見つけていないが不在は保証できない。過去のaudit分類は使用していない。

## Follow-up

- D0 :218のisSupervisorProposal利用者と同じ正常・不正入力をカバーする安定した代替テストを追加調査し、Uを確定する。
- A判定の重複削減を検討する場合、複数assertionを含む各テストを丸ごと削除せず、特にD1 :159と:433の固有境界を維持する。
