# portproof-c5-normal-results 実行Summary

- Task: portproof-c5-normal-results
- Worker: slot-1
- Attempt: 9ab1de9f-418a-439a-8b63-f84433a63d4b
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-30T11:28:32.392Z

## 実行結果

81a55d6 の11ケースを列挙し、旧実装と Rust の結果継続・永続化の入口を静的に追跡した。通常の Implementation 経路にはテスト fixture と Rust の受入条件の具体的な差がある。各ケースの全永続状態と実DBでの同等性は未検証。

## 変更Path

- なし

## 検証

- git show / git grep 81a55d6（指定されたローカル読取範囲）: 静的調査のみ。テストやDBは実行していない。

## Findings

- 報告（未検証）: 共通の入口: 旧 task-transport.ts:2840-2845 → task-workflow-production.ts:249-330 は Result、Evidence、継続処理を同一 transaction に置く。Rust runner_task_liveness.rs:157-170,187-200,234 → runner_task_workflow_replay.rs:120-200 → runner_workflow_explore_continuation.rs:258-425 は serializable transaction で処理し、エラーを伝播した後には commit しない。
- 報告（未検証）: 231行: Implementation 成功は旧 task-workflow-production-continuation.ts:417-456、Rust runner_workflow_explore_continuation.rs:331-368 → runner_workflow_implementation.rs:292-356 が Result/Evidence、VERIFYING、VALIDATE を所有する。具体的な差: この TS fixture は既定経路で Claim と Lease を作るが WRITE reservation を作らない（同テスト:143-169）。Rust は HELD WRITE reservation がなければ拒否する（implementation.rs:317-334）。したがって同じ fixture 状態では旧側の期待する Result 1件・VALIDATE 1件・IN_PROGRESS に対し Rust は受入前の状態を維持する。これはテスト fixture の差として確定し、通常の正式 receipt が reservation を確保する場合まで製品欠陥とは断定できない。並行 replay の実DB証拠は未確認。
- 報告（未検証）: 287行: 旧 continuation.ts:460-475 は保存済み Implementation から Evaluator 入力を作り、失敗を production.ts:322-327 で transaction abort する。Rust continuation.rs:331-335,390-394 → runner_workflow_validation.rs:222-265,266-280 は保存 Result/Evidence と trace・execution を照合し、不一致を返す。期待状態は Validation Result/Evidence・次 Command が増えず Task/Execution と既存 Command が不変。改ざんケースの Rust 実DB試験は未確認。
- 報告（未検証）: 327行: 旧 continuation.ts:478-538 と task-workflow-production-persistence.ts の finalizer 処理が Evaluator Result、Impact review、Verified Impact、Snapshot、REVIEW と finalizer evidence を所有する。Rust continuation.rs:369-387 → runner_workflow_verified_snapshot.rs:262-286、runner_workflow_impact_review.rs、runner_workflow_finalizer_recovery.rs が対応する。PLANNED の間は Snapshot なし、検証後 ACTIVE Snapshot と REVIEW、配信成功時の記録が対象。再起動、古い Impact、失敗後再配信までの Rust 同等性は未確認。
- 報告（未検証）: 426行: 旧 continuation.ts:478-488,554-557 は失敗 Result を保存し EVALUATION_REPLAN を発行、提案の gate と WAITING を適用する。Rust continuation.rs:289-290,331-335,398-416 → runner_workflow_replan.rs:140-220,225-256 が同経路を所有する。期待は OPEN gate、WAITING/VERIFYING、Snapshot なし。Finalizer 不起動と全履歴の同等性は未確認。
- 報告（未検証）: 444行: 旧 continuation.ts:479-488 と production.ts:322-327 は分類不能の Evaluator failure を拒否し Result/Evidence・Command の変更を rollback する。Rust continuation.rs:331-335,398-403 は Result/Evidence 保存後に分類を要求し、失敗を transaction 外へ伝播する。静的には rollback 境界があるが、旧 diagnostic の具体的な一致は未確認。
- 報告（未検証）: 473行: 旧 continuation.ts:413-415,560以降 → explore-result-acceptance が Explore Result 後の Supervisor と follow-up を所有する。Rust continuation.rs:258-284,405-416 → runner_workflow_explore_done.rs:20-90,247-318,566-591 が Result/Evidence、親 DONE、子 Task または HumanGate、履歴を所有する。4分岐と replay の永続状態全体の同等性は未確認。
- 報告（未検証）: 508行: 旧 task-workflow-production.ts:267-327 と Explore acceptance、Rust runner_task_workflow_replay.rs:120-200 → runner_workflow_explore_done.rs:20-90,247-318 が Supervisor acceptance と子作成を所有する。Rust は同一 Task ID を拒否し、子 INSERT 後の失敗も呼出元 transaction のエラーになる。旧テストが検査する親・子・Result・Evidence・履歴の不変性は静的な transaction 境界で支持されるが、実DB障害注入は未確認。CLI receipt の3種 digest と immutable issuance の全比較も未確認。
- 報告（未検証）: 578行: 旧 continuation.ts:554-557 と production.ts:322-327 は replan/checkpoint 失敗を abort する。Rust runner_workflow_replan.rs:164-220 は gate または子・依存、WAITING、Execution 更新後に checkpoint を発行し、失敗を伝播する。runner_task_liveness.rs:170,199-200,234 および runner_workflow_recovery.rs:11-12,69-83 では成功時だけ commit するため、静的に後段 checkpoint エラーで部分状態を commit する経路は確認されない。P2034/P2004 の注入と既存 pending Result を保つ回復時の実DB検証は未確認。
- 報告（未検証）: 688行: 旧 production.ts:249-267,296-327 は Contract・content の検証と後続 enqueue を transaction に結ぶ。Rust runner_task_workflow_replay.rs:120-129,187-200、continuation.rs:292-335,367-368 → runner_workflow_implementation.rs:292-356 が対応する。後続失敗時に Result と VALIDATE を残さない transaction 構造は確認したが、指定の Contract/content 不正および人工 abort を Rust で実行していない。
- 報告（未検証）: 704行: 旧 continuation.ts:460-465 は失敗 Validation を保持して VALIDATION_REPLAN を発行する。Rust continuation.rs:294-295,307-314,331-335,390-416 と runner_workflow_validation.rs が対応する。期待は Result/Evidence と Supervisor Command、IN_PROGRESS、Snapshot なし。再起動後の配送と Result の正確な保存内容は未確認。
- 報告（未検証）: 722行: 旧 continuation.ts:417-424 と task-transport.ts の checkpoint ingress が Scope gate、WAITING、CHECKPOINT、受領後の checkpoint metadata と Lease を所有する。Rust continuation.rs:338-355 → runner_workflow_scope_gate.rs、runner_workflow_stop_checkpoint.rs、および runner_task_stop_results.rs / runner_task_checkpoint_store.rs が対応する。旧期待は承認対象を持つ gate 1件、WAITING、VERIFIED checkpoint、RELEASED lease、保持された Claim/reservation。queued/direct、replay、不正 receipt、承認後 scope の全分岐と同等性は未確認。
- 報告（未検証）: テストと機能の区別: TS の11ケースは実DB統合テストであり、Rust production owner の存在や transaction 構造だけでは移植テストの存在・成功を証明しない。今回の調査では名前の比較を機能同等性の根拠にしていない。

## Follow-up

- 対象 Rust 統合テストと専用 DB で、通常 receipt からの Implementation、11ケースの主要永続状態、後段失敗と recovery の rollback を検証する。
- 327行と722行の finalizer・checkpoint・認可失効の分岐について、各 Rust production mutation と対応する実DB assertion を追加で照合する。
