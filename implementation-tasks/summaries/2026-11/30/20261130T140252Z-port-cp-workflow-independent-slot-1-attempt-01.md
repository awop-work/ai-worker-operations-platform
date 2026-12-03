# port-cp-workflow-independent 実行Summary

- Task: port-cp-workflow-independent
- Worker: slot-1
- Attempt: c235683a-83f4-4976-9035-6935574d34c6
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-30T14:02:52.563Z

## 実行結果

旧版4群の利用箇所と主要な状態変更を調査した。Human Gate再提出の通常入口はRust側の対応処理まで確認できたが、残る3群について同一入力に対するRust側の挙動を特定できていないため、全数照合の判定は未完了。

## 変更Path

- なし

## 検証

- git rev-parse 26d9455 81a55d6: 両コミットを確認した。調査は指定されたsrc、tests、crates/awop-control-planeのGitオブジェクトに限った。テストは実行していない。
- git grep による旧モジュール名・公開関数とRust側の関連語の検索、および git show による該当箇所の閲覧: 下記の参照と処理を確認した。Rust側の同等経路を網羅できていないため、不在や互換性の断定には使用できない。

## Findings

- 報告（未検証）: 観測・blocker-recovery: 旧26d9455の src と tests では evaluateBlockerRecovery の呼び出しを検索で確認できなかった。旧 src/control-server/workflow/blocker-recovery.ts:587 はRunner接続、依存完了、承認反映と最新versionを確認し、成功時もTaskをWAITINGとしたまま計画を返す。旧同ファイル:448、:650では通常Queueの日時を維持し、Queue投入前または手動保留では末尾へ再投入する計画を返す。DB変更やExecution作成は行わない。Rust 81a55d6の crates/awop-control-plane/src/runner_workflow_recovery.rs:95 は未処理Resultの回復であり、この入力に対するBlocker回復と同一とは確認できない。旧通常入口・直接テストとも、指定範囲の名前検索では見つかっていない。
- 報告（未検証）: 観測・scope-expansion-resume: 旧 src/control-server/workflow/scope-expansion-resume.ts:778 は承認者・契約・Map・競合version、Reservation、Runner bindingを確認し、成功時にWAITINGを維持して新ExecutionのCHECKPOINT再開計画を返す（同:815、:829、:862）。旧src・testsで evaluateScopeExpansionResume の呼び出しは検索で確認できなかった。Rust crates/awop-control-plane/src/runner_workflow_scope_gate.rs:8、:146 はSTOP_PROPOSALからScope Gateを開き、証跡とGateを保存する入口であり、承認後の同一入力による再開処理の判定には至っていない。
- 報告（未検証）: 観測・human-gate-resubmission: 旧純粋関数 src/control-server/gate/human-gate-resubmission.ts:170 はOPEN・返却要件・現承認者・必要証跡を検証し、証跡を追加、returnRequirementsをnullにし、RESUBMIT履歴を返す。直接利用は tests/integration/awop-08-09-c0-map-change-approval-version.test.ts:417、tests/integration/awop-08-09-c1-map-domain-e2e.test.ts:537、tests/unit/awop-09-19-c4-gate-decision-contract.test.ts:100 で確認した。通常Browser入口は別実装の src/app/api/projects/[projectId]/human-gates/[humanGateId]/route-implementation.ts:282 から永続化Repositoryを呼ぶ。旧 src/control-server/persistence/human-gate-resubmission-repository.ts:510、:618 は承認者・証跡・認可を確認し、Gate versionを増やし、DecisionとAuditを同一Transactionで追加する。
- 報告（未検証）: 観測・human-gate-resubmissionのRust側: crates/awop-control-plane/src/human_gate_write.rs:65、:92 は認可を確認して再提出をTransaction内で呼ぶ。crates/awop-control-plane/src/human_gate_resubmit.rs:81、:163 は必要証跡と現承認者・versionを検証し、証跡をIDで統合、返却要件を消去しOPENを維持、Gate versionを増やしてDecisionとAuditを記録する。旧の通常永続化入口の主要な状態変更に対応するが、旧純粋関数は証跡を単純追加するため、既存IDと再提出IDが重複する入力ではRustのID統合と結果が異なる（旧 src/control-server/gate/human-gate-resubmission.ts:199、Rust同:110）。この差の仕様上の評価は未完了。
- 報告（未検証）: 観測・timeout-retry-policy: 旧 src/control-server/workflow/timeout-retry-policy.ts:9 の既定値は30分・再試行3回。同:24、:129、:253 は有限の失敗コードを分類し、attemptNumberから残回数とExecution作成可否を返す純粋判定で、タイマーやDB行は作成しない。旧 src・tests で createTimeoutRetryPolicy の呼び出しは検索で確認できず、tests/integration/awop-04-12/stale-duplicate-workflow-faults.test.ts:16 はFailureCode型のみをimportする。Rust側で同一入力を受ける対応判定は特定できていない。

## Follow-up

- Rust側のBlocker解除、Scope承認後の再開、Execution timeout・retryの入口からDB変更までを追い、旧関数の具体的な入力ケースごとに結果を照合する。
- 旧Human Gate再提出の既存試験とRust試験を全数確認し、重複証跡を含む通常入口と直接関数の差を要件に照らして評価する。
