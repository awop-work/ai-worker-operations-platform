# parity-http-runner-finalizer 実行Summary

- Task: parity-http-runner-finalizer
- Worker: slot-2
- Attempt: ae97e497-497d-44cd-be0e-b7a6156a65d6
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-30T10:56:52.054Z

## 実行結果

81a55d6 の6操作を静的に比較した。以下は観察結果であり、入力条件の網羅的な検証ではない。

## 変更Path

- なし

## 検証

- git show / git grep 81a55d6: 指定コミットのルート、TS owner、Rust handler と関連する永続化処理を読み取り専用で確認した。実行テストや外部接続は行っていない。

## Findings

- 報告（未検証）: runAcceptedVerificationFinalizer — TS は受理済み Snapshot を読み、設定とガードに従って commit・push・draft PR を進め、stage 情報を返す。Rust も Snapshot と設定を読み、無効時は DISABLED、有効時はキューを進めるが、有効時は既存の TASK_WORKFLOW_FINALIZER_PENDING evidence などを要求し、見つからなければ 503 FINALIZER_UNAVAILABLE を返す。根拠: src/app/api/runner/v1/finalizer/route.ts:298、src/control-server/workflow/finalizer/finalizer-automatic-trigger.ts:265、crates/awop-control-plane/src/runner_finalizer_automatic.rs:315、crates/awop-control-plane/src/runner_workflow_finalizer_recovery.rs:299。
- 報告（未検証）: claimRunnerFinalizer — 両実装はコマンドを CLAIMED に更新して期限と command を返し、候補がなければ EMPTY または PAUSED を返す。TS は同一 generation の候補を検索する一方、Rust は execution の runner・session 一致と current execution・Snapshot を追加条件とするため、TS が候補にできる行を Rust は除外し得る。根拠: src/app/api/runner/v1/finalizer/claim/route.ts、src/control-server/persistence/runner-finalizer-command-queue.ts:569、crates/awop-control-plane/src/runner_finalizer_queue.rs:290。
- 報告（未検証）: deliverRunnerFinalizer — 両実装は結果を runner_finalizer_commands に保存し、ACCEPTED・DUPLICATE・REJECTED と識別子を返し、成功時に後続処理を試みる。Rust は新規受理に current execution を追加要求する。網羅的な拒否理由の一致は未検証。根拠: src/app/api/runner/v1/finalizer/delivery/route.ts、src/control-server/persistence/runner-finalizer-command-queue.ts:642、crates/awop-control-plane/src/runner_finalizer_queue.rs:365。
- 報告（未検証）: claimRunnerRemoteCancel — 両実装は handoff を SENT に更新し、対象操作を含む CLAIMED と期限、または EMPTY／PROJECT_SCOPE_DENIED の PAUSED を返す。CLOSE_PULL_REQUEST、DELETE_REMOTE_BRANCH、CREATE_REVERT_REQUEST の各 command 分岐が Rust にある。claim 候補選択の全条件は未比較。根拠: src/app/api/runner/v1/remote-cancel/claim/route.ts、src/control-server/runner-transport/remote-cancel-transport.ts:181、crates/awop-control-plane/src/runner_remote_cancel_claim.rs:149。
- 報告（未検証）: acceptRunnerRemoteCancelResult — 両実装は handoff の結果と成功時の evidence を保存し、状態に応じて RESULT_RECEIVED・FAILED・RECONCILIATION_REQUIRED に進め、成功時 204、stale 時 409 を返す。Rust は成功した CREATE_REVERT_REQUEST の後に別 transaction で revert 準備を行う。TS は REVERT_INTEGRATED の場合に後続 callback を呼ぶが、他の成功 observation の契約上の可否は対象範囲で未確認。根拠: src/app/api/runner/v1/remote-cancel/results/route.ts、src/control-server/persistence/remote-cancel-handoff-repository.ts:624、crates/awop-control-plane/src/runner_remote_cancel_result.rs:296、crates/awop-control-plane/src/runner_remote_cancel_revert.rs:16。
- 報告（未検証）: confirmRunnerRemoteRevertIntegration — TS は確認を評価して integratedRevertReadiness.accept に渡し、Rust は integration evidence を保存して cancel_revert_bindings を POST_REVERT_READY に更新し、terminal 処理を試みる。両ルートの成功応答は 204、確認入力の拒否は 400。terminal 処理の全分岐の同等性は未検証。根拠: src/app/api/runner/v1/remote-cancel/post-revert-confirmations/route.ts、src/control-server/runner-transport/remote-cancel-transport.ts:232、crates/awop-control-plane/src/runner_remote_cancel_post_revert.rs:99。

## Follow-up

- なし
