# test-audit-control-plane-batch-070 実行Summary

- Task: test-audit-control-plane-batch-070
- Worker: slot-1
- Attempt: 02209dae-537e-45d0-b600-03250a01e90c
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-19T20:01:57.549Z

## 実行結果

読み取り専用の静的監査。対象は静的test宣言8件、実行時に登録されるテストも8件。分類はA=7、U=1、B=C=D=E=F=0。ループはテスト内の複数入力を検証するもので、個別のtest登録ではない。

## 変更Path

- なし

## 検証

- 静的調査: 対象test、対象実装、正式Ticket・要件、package.json、tsconfig、CI workflowおよびテスト発見・除外ロジックを読む: 実施。テスト実行・外部接続なし。CIの実行履歴や成功は確認していない。

## Findings

- 報告（未検証）: 実行経路: .github/workflows/ci.yml:3-5,33-39 のPRおよび手動実行のcheckが npm run check を呼ぶ。package.json:51-53、tsconfig.control-plane-tests.json:68-70 により対象がコンパイルされ、package.json:45 と scripts/quality/run-compiled-tests.ts:44-60,81-86,98-123 がコンパイル済みテストを発見して実行する。database-gate-test-paths.ts:11-13,126-151 の除外はintegrationパスのみなので対象unitは除外されない。前段の失敗がなければ実行対象であり、実際のCI実行結果は未確認。テストの実行状態と検出価値は別軸で重なり得るため、実行対象という事実はA等の価値分類とは分離する。
- 報告（未検証）: tests/unit/awop-03-07-approved-public-projection.test.ts:204 — A: 承認前Requestの除外、承認済みVersionとApproval、公開Evidenceのみの結果、PRIVATE Evidence・PRIVATE Artifact・別Project Evidenceの排除、返却キーとreader呼出しを同一テストで検証。模擬DBがフィルタしないためread model自体の防御を検出する。後ろの複数assertは別テストではない。requirements/03-request-contract.md:128-140、implementation-tasks/03-request-contract/tickets/AWOP-03-07.md:31-41,48-53 が公開境界の根拠。ただし公開Evidenceの各除外入力が独立に特定されるかは別途確認が必要。
- 報告（未検証）: tests/unit/awop-03-07-approved-public-projection.test.ts:247 — A: 不整合な承認済みVersionまたはApprovalを INVARIANT_VIOLATION とする安全境界。テスト内の9入力は contractVersion.projectId、contractVersionId、requestId、requesterUserId、contractRootId、approval.projectId、contractVersionId、requesterUserId、decision の各変更。ループ内でtestを登録せず、失敗時は以降の入力が実行されない。src/control-server/persistence/approved-public-projection.ts:291-305,422-425 を照合。
- 報告（未検証）: tests/unit/awop-03-07-approved-public-projection.test.ts:272 — A: 生のprojectIdオブジェクトを発行済みProjectContextとして受け入れず INPUT_INVALID を返す。Project Scope信頼境界の直接テスト。integration/awop-03-07-approved-public-projection.test.ts:240-248 はAPI経由の同種検証だが入力・観測層が異なるためBとはしない。
- 報告（未検証）: tests/unit/awop-03-07-approved-public-projection.test.ts:278 — A: Approval欠落は空結果、不正なInfinityのEvidence summaryは INVARIANT_VIOLATION、偽装された入力エラーcodeを持つDB例外は STORE_UNAVAILABLE とする3つの結果を区別する。正常系・不正永続値・ストア障害を1ケースにまとめており、先行assertの失敗は後続検証を止める。src/control-server/persistence/approved-public-projection.ts:117-129,377-379,422-423,476-480 参照。
- 報告（未検証）: tests/unit/awop-03-07-approved-public-projection.test.ts:295 — A: Request APIのprojection結果マッピングと外部からthrowされた偽装codeを検証する境界。ループ内の3組は INPUT_INVALID→REQUEST_API_INPUT_INVALID、INVARIANT_VIOLATION→REQUEST_API_INVARIANT_VIOLATION、STORE_UNAVAILABLE→REQUEST_API_INVARIANT_VIOLATION。その後に同じcodeを持つ例外がそのまま伝播することも検証。全4入力は1登録であり、途中失敗時は以降未検証。
- 報告（未検証）: tests/unit/awop-03-07-approved-public-projection.test.ts:305 — U: 正常結果が返り、信頼済みProjectContextが同一参照でRead Portに渡されることを確認する。Project境界に関連するが、同一参照のassertが必要な契約検出なのか内部配線詳細にすぎないか、および同一境界・同一故障を検出する安定代替があるかは証拠不足。削除やB/C分類は推奨しない。
- 報告（未検証）: tests/unit/awop-03-07-approved-public-projection.test.ts:327 — A: 認証素材と PROJECT_VIEW の認可要求、200、承認Version ID、トップレベルのconversation/draft不在、projection呼出しを検証。HTTP responseの公開契約と認可接続が対象。privateな値を実際にfixtureへ混入していないため、このテスト単独であらゆる機密漏洩を検出できるとは言えない。integration/awop-03-07-approved-public-projection.test.ts:252以降にも関連ケースがあるが実DB境界であり、同一故障を検出する安定代替と断定しない。
- 報告（未検証）: tests/unit/awop-03-07-approved-public-projection.test.ts:409 — A: Project認可拒否時に404を返し、projectionを読み取らないことを確認する。アクセス拒否と情報露出防止の異常系。内部呼出し回数だけではなくHTTP結果と組み合わせている。
- 報告（未検証）: 基準commit 926772ffe2e8b13644de942190671860012db6c7 はコーディネーターからの提示値。現在のHEADや差分を検証する手段は使用しておらず、一致は未確認。過去の監査分類は参照していない。

## Follow-up

- なし
