# review-proposal-calls-dec03af 実行Summary

- Task: review-proposal-calls-dec03af
- Worker: slot-1
- Attempt: e30ca809-1bf5-48c8-b664-c983eb4bb8a8
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-03T08:42:26.439Z

## 実行結果

通常の依頼受付から汎用Supervisor提案検証に直接渡されることを確認できた種類はCONTRACT_DRAFTです。7種を区別しましたが、各種類の同一入力による既存実行結果とRust側の対応検証をすべて特定するには至っていません。

## 変更Path

- なし

## 検証

- git rev-parse --verify 26d9455^{commit}; git rev-parse --verify 81a55d6^{commit}: 両revisionをローカルで確認。実行テストは行わず、既存記録を参照。

## Findings

- 報告（未検証）: CLARIFYING｜旧通常受付: request-intake-result-ingress.ts:303–330は会話decisionを処理するが、汎用提案検証を呼ばない。別の旧Supervisor結果入口requester-runner-supervisor-result-ingress.ts:240–280では型付き提案を検証する。Rust: runner_conversation_decisions.rs:48–70で状態と質問を検査。既存結果: request-intake-oracle-results.tsvの通常会話ケース1604は旧・Rustとも期待値を満たす。ただし型付きCLARIFYING提案の同一入力比較結果は未特定。
- 報告（未検証）: CONTRACT_DRAFT｜旧通常受付: request-intake-result-ingress.ts:391–403でstrict検証を直接呼び、保存版・許可Repository・Evidenceを渡す。Rust: runner_conversation_contract_draft.rs:57–74、146–164で契約の解析とEvidenceを検査。既存結果: request-intake-oracle-results.tsvのケース193、401は旧・Rustとも期待値を満たし、stale-mapは両者409 RESULT_MISMATCH。旧の検証単体とRustを同じRepository範囲外・古い版・Evidence入力で比較した結果は未特定。
- 報告（未検証）: EXPLORE_DECISION｜旧通常受付: request-intake-result-ingress.ts:393–399はCONTRACT_DRAFTを明示的に構築するため、この呼出しからは渡されない。Rust側の対応検証行と同一入力の既存実行結果は未特定。必要な入力: EXPLORE_DECISION提案と現在のRequest・Contract・参照Snapshot。
- 報告（未検証）: TASK_PLAN｜旧通常受付: 汎用検証への直接呼出しは確認できず、承認後の計画処理request-plan-control.ts:654–703が提案とRequest・Contract版を照合する。Rust: request_initial_plan_graph.rs:95–120、request_initial_plan_proof.rs:19–35、108–121。既存結果: request-intake-oracle-results.tsvのケース1674は計画レビュー権限追加時に旧・RustともACCEPTED、旧設定では旧ACCEPTEDに対しRust 409 SESSION_STALE。汎用検証全条件の同一入力比較は未特定。
- 報告（未検証）: EVIDENCE_INTEGRATION｜旧通常受付: request-intake-result-ingress.ts:393–399からは渡されない。Rust側の対応検証行と同一入力の既存実行結果は未特定。必要な入力: EVIDENCE_INTEGRATION提案、対象Task・Execution・ContractとEvidence参照。
- 報告（未検証）: REPLAN｜旧通常受付: request-intake-result-ingress.ts:393–399からは渡されない。別のWorkflow経路task-workflow-production-continuation.ts:311–335でstrict検証される。Rust: runner_workflow_evaluation.rs:189が関連するとの記録がsource-wire-locations.tsv:479にあるが、検証内容の対応は未確定。同一入力の既存実行結果も未特定。必要な入力: REPLAN提案と現在のTask・Execution・Plan・Contract・Evidence。
- 報告（未検証）: CONFLICT_REVIEW｜旧通常受付: request-intake-result-ingress.ts:393–399からは渡されない。Rust側の対応検証行と同一入力の既存実行結果は未特定。必要な入力: CONFLICT_REVIEW提案、対象Task・Execution・Contractと競合参照。
- 報告（未検証）: 旧Supervisor結果入口の汎用検証呼出しはrequester-runner-supervisor-result-ingress.ts:240–290で確認できるが、その入口を通常会話経路と同一視する根拠は確認できなかった。supervisor-conversation-contracts.tsvは旧SupervisorのCLARIFYING_PROPOSALとDRAFT_PROPOSALをRust通常会話パーサーが拒否したと記録している。
- 報告（未検証）: 旧テストの成功はRustの同一条件での成功を意味しない。legacy-suite-results.tsv:234は旧Supervisor routing validation単体9件成功、同:445は旧request-intake-result-ingress単体9件成功を記録している。

## Follow-up

- 未特定の種類について、対象提案とサーバー所有Snapshotを用いた旧・Rustの同一入力実行結果を確認する。CONTRACT_DRAFTとTASK_PLANは、既存HTTP結果に加えて各検証条件の対応を確認する。
