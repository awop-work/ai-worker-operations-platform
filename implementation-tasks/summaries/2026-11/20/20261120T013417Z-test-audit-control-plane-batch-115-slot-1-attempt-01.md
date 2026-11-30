# test-audit-control-plane-batch-115 実行Summary

- Task: test-audit-control-plane-batch-115
- Worker: slot-1
- Attempt: 4fad68b7-1fdf-4e62-99ab-a087c81536e9
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-20T01:34:17.055Z

## 実行結果

静的調査による分類: 14件のtest宣言、条件付き登録やループ生成登録なしで実行時14ケース。A=13、U=1、B=C=D=E=F=0。テスト本体内のループは複数の入力・アサーションを実行するが、別のnode:testケースは登録しない。各ケースのAは対象境界での重要な検出価値に基づく判定であり、全リポジトリ中に類似検出が存在しないことの証明ではない。実行状態と価値の分類は重なり得る。実行は行っておらず、CI設定上の到達性のみ確認した。

## 変更Path

- なし

## 検証

- 静的読取: 対象テスト、package.json、CI workflow、compiled test runner、test tsconfig、関連要件・Ticket: 14宣言・14登録ケースを確認。テスト実行、外部接続、ファイル変更なし。

## Findings

- 報告（未検証）: 根拠: requirements/07-conflict-and-gates.md:321-333は未統合のClose→Branch削除、統合済みRevert、Remote確認までのCANCELINGとReservation保持を規定。implementation-tasks/07-conflict-and-gates/tickets/AWOP-07-12-R1-cancel-review-durable-remote-handoff.md:47-59は同一operationの冪等性、payloadやscope不一致、stale拒否を要求する。
- 報告（未検証）: tests/unit/awop-07-12-r1-cancel-review-durable-handoff.test.ts:102 A: 同一intentを受理し、projectId、cancelReviewId、taskId、executionId、snapshotId、bindingId、operationId、remoteAction、sequence、dependsOnOperationId、expectedTaskVersion、expectedReviewVersion、expectedSnapshotVersion、expectedBindingVersion、payloadDigestの15項目を各々変えると同一性を否定する。Proxyの読み順検査は副次的な実装詳細で、A判定の根拠ではない。
- 報告（未検証）: tests/unit/awop-07-12-r1-cancel-review-durable-handoff.test.ts:126 A: 保存rowのcancel_review_id、snapshot_id、binding_id、remote_action、sequence、depends_on_operation_id、expected_task_version、expected_review_version、expected_snapshot_version、expected_binding_versionの10項目を個別に改変するとpersistence error、正常rowは受理。Proxyの読み順は副次的。
- 報告（未検証）: tests/unit/awop-07-12-r1-cancel-review-durable-handoff.test.ts:159 A: deleteの依存先がproject_id、task_id、execution_id、snapshot_id、binding_id、operation_id、remote_action、sequence、depends_on_operation_idの9項目のいずれかで違えばidentity conflict、正しいCloseと依存なしの初回は受理。クエリ引数とProxy読み順も確認するが順序は副次的。
- 報告（未検証）: tests/unit/awop-07-12-r1-cancel-review-durable-handoff.test.ts:201 A: reviewのtask_id/execution_id/status/decision/version、taskのdisplay_state/version、無効化Executionのtask_id/status、snapshotのtask_id/execution_id/status/versionの計13改変についてstateまたはversion conflictと早期停止を確認し、正常5行も受理する。読み取り回数は副次的。
- 報告（未検証）: tests/unit/awop-07-12-r1-cancel-review-durable-handoff.test.ts:238 A: 成功観測に必要なevidenceId欠落、evidenceDigest欠落、FAILEDを拒否し、CLOSE_PULL_REQUEST、SENT、dependsOnOperationIdなしではterminal処理を始めない。それぞれ3入力を単一ケース内で検査。
- 報告（未検証）: tests/unit/awop-07-12-r1-cancel-review-durable-handoff.test.ts:253 A: 同じbindingによるpayload digestとsafeParametersの決定性、対象PR/branch、未統合のClose→Delete操作選択、digest再計算とtoken非含有を検査する。
- 報告（未検証）: tests/unit/awop-07-12-r1-cancel-review-durable-handoff.test.ts:275 A: task識別子にskに似た文字列を含むslash branchがhandoff経由でも正しく受理・保存される。tests/unit/awop-07-12-r2-remote-target-binding.test.ts:181-193は同一文字列をbinding境界で受理するが、handoff生成の境界を検査していないためBとしない。
- 報告（未検証）: tests/unit/awop-07-12-r1-cancel-review-durable-handoff.test.ts:290 A: handoff準備時にtask/../remote-branchを入力しbinding input invalidを確認する。tests/unit/awop-07-12-r2-remote-target-binding.test.ts:174-177の類似検査はbranch helper直接呼出しであり、handoff入口での同一故障を証明しない。
- 報告（未検証）: tests/unit/awop-07-12-r1-cancel-review-durable-handoff.test.ts:302 A: KEEP_CHANGESをstate-machineとhandoffで拒否し、未統合bindingへのCREATE_REVERT_REQUESTをtarget mismatch、偽digestをpayload mismatchとするほか、projectIdを検査する。
- 報告（未検証）: tests/unit/awop-07-12-r1-cancel-review-durable-handoff.test.ts:322 U: mapPureFailureでINPUT_INVALID、PROJECT_SCOPE_DENIED、TARGET_MISMATCH、BINDING_STALE、PAYLOAD_MISMATCHの5入力をそれぞれrepository errorへ写像する。マッピング自体は検査するが、各エラー分類の外部観測契約と代替検査の一致はこの調査では確証できず、A/C/Bを断定しない。
- 報告（未検証）: tests/unit/awop-07-12-r1-cancel-review-durable-handoff.test.ts:334 A: 統合済みbindingからCREATE_REVERT_REQUESTと対応するintegratedCommitShaを生成する。
- 報告（未検証）: tests/unit/awop-07-12-r1-cancel-review-durable-handoff.test.ts:354 A: sequence 1のDeleteで依存なしを拒否し、別project bindingをscope denied、自己依存をinput invalidとする。
- 報告（未検証）: tests/unit/awop-07-12-r1-cancel-review-durable-handoff.test.ts:377 A: 1登録内でCLOSE_PULL_REQUESTとDELETE_REMOTE_BRANCHを反復。Closeは初回保存、2回の同一replay、古いexpectedVersion、異なるevidenceDigest、観測消失を検査。DeleteはClose未確認時の初回・2回のreplay拒否とmock上のrollback状態を検査する。Serializable指定、SQL形状、イベント順も検査するが、mock transactionでは実DBの原子性は証明できず、正確なイベント順は副次的な実装詳細。
- 報告（未検証）: tests/unit/awop-07-12-r1-cancel-review-durable-handoff.test.ts:500 A: assertRemoteCancelTargetBinding入口でfeature/、ghp_synthetic-branch、release-/fixを入力しremoteBranchName input invalidを検査。tests/unit/awop-07-12-remote-cancel-contracts.test.ts:9-22は同じ3入力をtargetBindingBranch helperで拒否するが、binding入口を通らないためBの同一境界条件は未確認。
- 報告（未検証）: CI静的経路: .github/workflows/ci.yml:3-5,17-39のPR・手動checkはRUN_DATABASE_INTEGRATION=0でnpm run checkを実行し、package.json:43-45,51-55はcompiled testsとtest:run:regularへ接続。tsconfig.control-plane-tests.json:69が対象unitを含み、scripts/quality/run-compiled-tests.ts:44-60,71-85,98-122がcompiled .test.jsを発見・実行。scripts/quality/database-gate-test-paths.ts:11-13,126-151の除外はintegrationに限定される。対象ファイルはskip/環境条件を持たないため設定上CIで実行対象だが、実際のCI成功や到達を確認したわけではない。Dを裏付ける条件は確認できなかった。
- 報告（未検証）: 基準commit 926772ffe2e8b13644de942190671860012db6c7はコーディネータ提供値として扱った。今回HEADや作業差分を独立検証する手段は使用しておらず、後続変更の有無は未確認。先行監査の分類は参照していない。

## Follow-up

- なし
