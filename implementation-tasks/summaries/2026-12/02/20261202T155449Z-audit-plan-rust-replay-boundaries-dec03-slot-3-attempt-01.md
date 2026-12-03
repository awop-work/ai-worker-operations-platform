# audit-plan-rust-replay-boundaries-dec03 実行Summary

- Task: audit-plan-rust-replay-boundaries-dec03
- Worker: slot-3
- Attempt: 205e4f06-910d-439f-89bb-17d340c8e4c4
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-02T15:54:49.648Z

## 実行結果

固定版のソースを読み取り、初期計画の会話結果受領と探索結果によるタスク追加を追跡した。旧版の保存競合後の再読とRustの保存前再利用には条件の違いがある。通常入口と探索結果受領の最終HTTP、および旧版の永続化競合からHTTPまでの全経路は確認しきれていない。

## 変更Path

- なし

## 検証

- git rev-parse --verify 81a55d6^{commit} / 26d9455^{commit}、固定コミットの git show / git grep: 両コミットを確認し、指定範囲のソースを読取専用で照合した。テストは実行していない。
- 移行検証記録の読取: initial-plan-task-group-display.md、initial-plan-graph-and-title.md、request-plan-error-routes.tsv の該当箇所を確認した。

## Findings

- 報告（未検証）: 【観測・旧26d9455】src/control-server/request/request-plan-control.ts:1802 の初期計画作成では、workflowSourceがない場合、保存前に同一計画と依存グラフを読んで一致すればREPLAYを返す。保存がVERSION_CONFLICTで失敗した場合も再読し、計画またはグラフが不一致ならCONFLICT、一致してworkflowSourceがなければREPLAY、一致してもworkflowSourceがあれば元の保存エラーを再送出する（同:1880、1910）。会話結果の承認提案はrestoreGenerationを渡すためworkflowSourceがある（同:2643）。
- 報告（未検証）: 【観測・Rust 81a55d6】crates/awop-control-plane/src/runner_conversation_delivery.rs:45,92,329 では、承認成功かつTASK_PLAN提案の結果を認証・検証し、プロジェクトロック下の同一トランザクションで既存グラフの再利用または新規保存、競合判定、受領記録を行う。再利用は保存失敗後のcatchではなく保存前の読取で、READYの同一計画、scope、タスク数・属性・依存、同じgenerationのQueueとImpactを確認する（request_initial_plan_store.rs:79-175）。
- 報告（未検証）: 【観測・再読と実行中Workflow】Rustのreuse_graphには実行中Workflowの存在を直接参照する条件はない。一方、各既存タスクのassignee_user_id IS NULL、計画内のタスク総数、Queue generationなどが一致しなければConflictとなる（request_initial_plan_store.rs:116-173）。新規・再利用のいずれも最後に現在の競合スナップショットを評価する（runner_conversation_delivery.rs:332-337、request_initial_plan_conflict.rs:20-84）。旧版のworkflowSource付き保存競合後に一致しても元エラーを返す条件と、Rustの保存前再利用は同一ではない。ただし、この差が実際に到達可能な入力とDB状態で異なるHTTPを生むことは未検証。
- 報告（未検証）: 【観測・HTTP】Rustの会話結果受領は成功時HTTP 200でACCEPTEDまたはDUPLICATEを返す。Conflict、およびシリアライズ競合・デッドロック等の再試行が尽きた場合は409 REQUEST_CONVERSATION_TRANSPORT_OPERATION_CONFLICT、その他のSQL保存エラーは503 REQUEST_CONVERSATION_TRANSPORT_UNAVAILABLEとなる（runner_conversation_delivery.rs:73-89、runner_conversation_claim.rs:35-75）。
- 報告（未検証）: 【観測・探索結果】Rustの探索後の結果はactive execution、claim、lease、契約と計画を照合し（runner_workflow_explore_continuation.rs:45-108,148-168）、次のアクションがIMPLEMENTATIONまたはEXPLOREなら既存計画に後続タスクを追加する（runner_workflow_explore_done.rs:77-90,247-292）。旧版も探索結果のIMPLEMENTATIONでcreateInitialTaskPlanではなくcreateTaskを呼ぶ（src/control-server/workflow/explore-result-acceptance/explore-result-acceptance.ts:1296-1319）。Rustでは追加後の計画内タスク数が元の提案より増えるため、その元提案がreuse_graphまで到達した場合はタスク総数の照合でConflictとなる。到達可能性と最終HTTPは未確認。
- 報告（未検証）: 【既存検証記録】docs/migrations/rust/2026-11-30-parity/initial-plan-task-group-display.md:10-12 は、通常の初期計画作成で両版とも競合なし判定を1件保存した一方、Rustではグループ表示名の保存行がなかったと記録している。initial-plan-graph-and-title.md:20 は、保存済みグラフへの別の承認がタイトル差だけで失敗するか未確認としている。

## Follow-up

- 通常入口のルーティングから初期計画作成まで、探索結果受領の成功・失敗から最終HTTPまで、および旧版のVERSION_CONFLICT再送出後のHTTP変換を固定版で追跡する。
- 保存競合後に同一計画が存在する状態について、workflowSourceの有無、実行中Workflow、探索後の追加タスクを分けた既存検証記録を確認する。一般的な再送テストは不要。
