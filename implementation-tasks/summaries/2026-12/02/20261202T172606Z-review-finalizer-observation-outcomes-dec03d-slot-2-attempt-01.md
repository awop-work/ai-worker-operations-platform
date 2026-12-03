# review-finalizer-observation-outcomes-dec03d 実行Summary

- Task: review-finalizer-observation-outcomes-dec03d
- Worker: slot-2
- Attempt: 0b3e1ff9-356f-406c-861d-df8d099882a4
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-02T17:26:06.369Z

## 実行結果

固定版の結果受理、Rustの配送・復旧・後続命令を照合した。残る比較対象は、旧OperationResultのUNKNOWN行を再観測後に更新できる条件と、その結果が後続命令へ届く製品経路である。指定範囲内の証拠だけでは、この差を最終確定できない。

## 変更Path

- なし

## 検証

- git show / git grep（旧26d9455、Rust 81a55d6）および指定資料の読み取り: 実装と既存実測を確認。新たなテストや外部接続は行っていない。

## Findings

- 報告（未検証）: 観測事実: 旧Commit結果の分類は、操作・Snapshot等の一致を検査し、UNKNOWNを再照合が必要なWAITINGとする。requestFinalizerCommitReconciliationは再Commit禁止のRECONCILE_COMMIT_STATE要求を構築するが、この関数自体はGit操作や保存を行わない。成功にはCommit SHAと検証済み内容の一致が必要。src/control-server/workflow/finalizer/finalizer-commit-result-reconcile.ts:460,509
- 報告（未検証）: 観測事実: 旧CommitとPush／Draft PRのacceptは、Snapshot不一致なら保存せず、それ以外の分類結果をOperationResultに順序検査付きで保存する。同一保存内容はDUPLICATE、保存内容の不一致は競合となる。UNKNOWNから別の成功結果への更新可否は、この呼出先のRepository実装を見なければ確定できない。src/control-server/workflow/finalizer/finalizer-commit-result-reconcile.ts:633、finalizer-push-pr-result-reconcile.ts:785
- 報告（未検証）: 観測事実: Rustの結果配送はrunner_finalizer_commandsの対象operation行をロックし、認可、世代、命令、RunnerとSessionを検査する。結果が既存なら同一ID・digestだけDUPLICATEとし、異なる結果はOPERATION_RESULT_MISMATCHで拒否する。初回はCLAIMEDかつ現在の実行に限ってresult_id、result_payload、result_digestを保存する。crates/awop-control-plane/src/runner_finalizer_queue.rs:366
- 報告（未検証）: 観測事実: Rustの即時復旧と保存済み継続の走査は、DELIVEREDかつ結果SUCCEEDEDの行を対象とする。自動継続は保存結果の整合性と成功を確認してからCommit→Push→Draft PRに進む。Browserの個別開始も先行結果の成功とdigestを要求する。INTEGRATION_CONFIRMATIONの発行は成功後の別処理で、同Snapshotに未処理命令やREMOTE_STATE_UNKNOWNがあれば抑止される。crates/awop-control-plane/src/runner_workflow_finalizer_recovery.rs:23,121,535、runner_workflow_finalizer_queue.rs:317,432、browser_finalizer_start.rs:212、runner_workflow_finalizer_observation.rs:55
- 報告（未検証）: 既存実測: 旧テストはCommitのUNKNOWNでWAITINGとなり、Push、Draft PR、Audit appendを呼ばないことを確認しているが、後続の再観測や保存更新は検証していない。tests/unit/awop-04-13-finalizer-audit-continuation.test.ts:252
- 報告（未検証）: 既存実測: 同一Finalizer結果の並行配送と再送、成功後の段階継続はRustの専用DB試験で確認済み。旧・Rustの公開自動開始比較では固定操作IDの再送が旧409／Rust 200となった。これらはUNKNOWN保存後に異なる成功結果を配送する比較ではない。docs/migrations/rust/2026-11-30-parity/finalizer-and-restore-tests.md:3,24
- 報告（未検証）: 既存実測の範囲: Runner側の別固定版比較では、同一操作IDの再観測で成功を返しても元のUNKNOWN記録が残る条件がある。これはRunnerの操作記録の観測であり、Control PlaneのOperationResultまたはrunner_finalizer_commands行の更新を証明しない。docs/migrations/rust/2026-11-30-parity/runner-finalizer-results.md:3

## Follow-up

- 旧CommandResultRepositoryのcreateWithOutcomeとUNKNOWN更新に関係する実装・呼出元、および対応する既存実測資料を読取範囲に追加する。具体的には、同一operationでUNKNOWN保存後、異なるresult ID・sequenceの成功を受けた際のOperationResult行と、後続Push／Draft PR命令の有無を確認する。
