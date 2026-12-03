# review-parity-finalizer-dec03az 実行Summary

- Task: review-parity-finalizer-dec03az
- Worker: slot-1
- Attempt: f55eff12-9e63-4bd1-9372-a96598e73144
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-03T10:39:06.976Z

## 実行結果

既存結果から、取消後の保存済み証拠の再照合と、Push結果を使うDraft PR開始時の提示値検査は判定できる。後者の提示値に差がある場合、公開経路でDB照合を経て命令が発行されるかは未判定。

## 変更Path

- なし

## 検証

- git rev-parse --verify 26d9455; git rev-parse --verify 81a55d6: 両コミットをローカルGitで確認した。試験は実行していない。

## Findings

- 報告（未検証）: 観測・取消後証拠入力: 旧26d9455のsrc/control-server/persistence/cancel-revert-binding-repository.ts:1200,1350はassertCancelRevertPostRevertEvidenceを呼び、src/control-server/workflow/finalizer/cancel-revert-evidence.ts:273-305はcancel-revert-evidence-input.ts:1085-1123のSnapshot・Evidence取得を使う。通常の再確認入力の組立てはsrc/control-server/persistence/integrated-cancel-revert-readiness.ts:365にある。Rust 81a55d6はcrates/awop-control-plane/src/runner_remote_cancel_post_revert.rs:117-120で要求と確認証拠を解析し、同:203-211で保存済みBindingとSnapshotを照合する。
- 報告（未検証）: 観測・実行済み識別子: docs/migrations/rust/2026-11-30-parity/post-revert-stored-fields.tsvの「同じ」「再検査の記録なし」「別の状態」および9列それぞれの「未記録」「別の値」の計21行は、旧保存層の再受理とRustの保存行照合の一致を示す。cancel-revert-http.tsvの公開HTTP・保存結果とcancel-recovery.mdには、基準コミット不一致時に両版503、旧は証拠1件・Rustは0件という差も記録されている。これらは入力形式全体の一致を証明しない。
- 報告（未検証）: 観測・Push→Draft PR: 旧26d9455のsrc/control-server/workflow/finalizer/finalizer-settings-execution.ts:310-316がPushとDraft PRの各命令を構築し、finalizer-production-composition.ts:627が境界を組み立てる。旧finalizer-push-pr-sequencing-contract.ts:635-705は提示されたPush結果を検査する。Rust 81a55d6のcrates/awop-control-plane/src/browser_finalizer_legacy_start.rs:71-121は提示値を検査し、browser_finalizer_start.rs:212-259,375-401は保存済み前段結果の照合と命令投入を行う。
- 報告（未検証）: 観測・実行済み識別子: docs/migrations/rust/2026-11-30-parity/draft-pr-supplied-push-result.tsvの31行のうち「branch/different」「branch/missing」「expectedContentIdentifier/missing」「commandKind/different」「resultKind/different」「resultVersion/different」「additional-note」は旧が拒否しRustの提示値検査は受理した。finalizer-delivery-replay-and-audit.tsvのPUSH「同じ結果を再送」行は、正常結果後に両版でDRAFT_PRがPENDINGになることを示すが、上記7条件の公開開始と発行を示していない。
- 報告（未検証）: 提案・不足分を判定する入力は1件: 有効な保存済み成功Pushと一致する通常の手動Draft PR開始要求を基準に、提示するPush結果のbranchだけを別の有効なブランチに変更する。旧とRustの公開開始応答、および命令行の有無を比較する。既存のbranch/different行は入力検査までであり、Rustの後続DB照合・発行成立は未実測である。

## Follow-up

- なし
