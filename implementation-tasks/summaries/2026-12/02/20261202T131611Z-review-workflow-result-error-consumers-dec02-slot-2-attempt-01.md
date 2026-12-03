# review-workflow-result-error-consumers-dec02 実行Summary

- Task: review-workflow-result-error-consumers-dec02
- Worker: slot-2
- Attempt: 47d0b84d-0a20-42d3-bb3f-9caea1840ca6
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-02T13:16:11.476Z

## 実行結果

固定版の通常入口と主なエラー集約先を追跡した。公開比較の記録も区別したが、各エラー条件に対応するRustの既存試験の特定は完了していない。コード変更や試験実行は行っていない。

## 変更Path

- なし

## 検証

- validation-result-acceptance-contract.ts: 固定版の呼出元・比較記録を静的確認: 旧26d9455のsrc/control-server/runner-transport/task-transport.ts:2757,2812では型付き永続化エラーまたはtransaction競合をunavailable、その他のworkflow失敗をingress rejectedへ集約する。公開Runner結果入口。Rust 81a55d6はcrates/awop-control-plane/src/runner_workflow_explore_continuation.rs:110,239,294でvalidation::receipt/normalizeを使い、不正をFailure::Rejectedへ集約する。公開比較はspec/docs/migrations/rust/2026-11-30-parity/workflow-continuation-remaining.tsv:11の失敗結果・再送・Evidence保存。型付き永続化エラーと同条件のRust既存試験は未特定。
- explore-result-acceptance-contract.ts: 固定版の呼出元・比較記録を静的確認: 旧26d9455のsrc/control-server/workflow/explore-result-acceptance/explore-result-acceptance.ts:1613は型付きエラーを再送出し、task-transport.ts:2822,2836でworkflow失敗をingress rejectedに集約する公開経路。Rust 81a55d6のrunner_workflow_explore_continuation.rs:110,294,301は結果を集約し不正をFailure::Rejectedとする。runner_workflow_explore_result.rs:273が検証入口。既存HTTP試験のExplore入力はcrates/awop-control-plane/tests/browser_auth_http.rs:4645。公開比較はspec/docs/migrations/rust/2026-11-30-parity/workflow-continuation-remaining.tsv:7-8の正常継続・旧実行への結果送信等で、各型付き拒否条件の同値性は未実測。
- cancel-terminal-transaction-contract.ts: 固定版の呼出元・比較記録を静的確認: 旧26d9455のsrc/control-server/persistence/remote-cancel-handoff-repository.ts:764は型付き終端エラーをSTATE_CONFLICTとfieldまたはcodeに変換する。公開Runner取消し結果の経路。Rust 81a55d6のcrates/awop-control-plane/src/runner_remote_cancel_result.rs:279,349,367は結果保存・終端適用を集約し、同:374は不正入力をFailure::Unavailableとする。既存HTTP試験はcrates/awop-control-plane/tests/browser_auth_http.rs:5835,5975。公開配送比較はspec/docs/migrations/rust/2026-11-30-parity/cancel-recovery.md:7-8、内部の予約版指定は同:16,21に別記される。
- cancel-revert-evidence-contract.ts: 固定版の呼出元・比較記録を静的確認: 旧26d9455のsrc/control-server/persistence/cancel-revert-binding-repository.ts:944は証拠エラーをscope、source missing/stale、mismatch、input invalidに変換する。同workflow/finalizer/cancel-revert-evidence.ts:419は失敗をPENDINGとreasonCodeに変換し、revert-request-terminal.ts:1269が利用する。公開の再確認経路と単独評価の両方がある。Rust 81a55d6のcrates/awop-control-plane/src/runner_remote_cancel_post_revert.rs:81,100,167,260は確認・証拠保存・終端適用を集約し、不整合等をFailure::Unavailableとする。既存HTTP試験はcrates/awop-control-plane/tests/browser_auth_http.rs:5935,5975。公開比較はspec/docs/migrations/rust/2026-11-30-parity/cancel-recovery.md:9-10の欠落・不一致・再送。単独評価の全条件比較は未確認。

## Findings

- なし

## Follow-up

- validationおよびExploreの型付き拒否条件に対応するRust既存試験を特定し、公開応答との対応を確認する。
- Revertの単独評価結果とRust側の対応について、公開比較とは別に確認する。
