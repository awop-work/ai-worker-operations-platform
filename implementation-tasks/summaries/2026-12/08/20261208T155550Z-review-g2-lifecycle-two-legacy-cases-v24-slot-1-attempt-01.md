# review-g2-lifecycle-two-legacy-cases-v24 実行Summary

- Task: review-g2-lifecycle-two-legacy-cases-v24
- Worker: slot-1
- Attempt: 19f64559-6297-499f-a28d-a329aa2fb159
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-08T15:55:50.666Z

## 実行結果

旧2試験と候補の関連コード、既存の成功記録を静的に照合した。WAITINGからの再開、Exploreの受理、Implementationの統合確認について再利用できる実DB証拠はある。WAITING遷移時のmetadataと履歴の対応には追加assertionを提案する。一方、両DONE拒否条件の完全な対応と候補v24全体の同一性は確定できなかったため、旧ゲート撤去の判断は未完了。

## 変更Path

- なし

## 検証

- 旧試験、候補Rustソース、正式Ticket、要件および関連Summaryの読み取り: 静的照合のみ。テスト再実行、DB接続、外部接続、ファイル変更は行っていない。

## Findings

- 報告（未検証）: 観測: 旧 tests/integration/awop-04-01-R1-task-lifecycle-mutation.test.ts:322 は、WAITING metadataとExecution状態、旧Execution拒否時のTask・状態履歴・工程履歴不変、新Executionでの再開とmetadata消去、stale versionおよびmetadata欠落の拒否を検査する。正式Ticket implementation-tasks/04-workflow/tickets/AWOP-04-01-R1-pr8-task-lifecycle-mutation.md のACもこれらの原子性を要求する。
- 報告（未検証）: 観測: spec/implementation-tasks/summaries/tickets/04-workflow/AWOP-04-01-R1/20261208T115955Z-coordinator-rust-resume-state-history.md は、候補v18の checkpoint_store_db_preserves_exact_replay_and_rejects_conflicts が専用PostgreSQLで1件成功、skip 0と記録する。候補 crates/awop-control-plane/src/runner_task_checkpoint_store.rs:624 以降は、競合未解消・誤った前Executionの拒否時にTaskと両履歴が不変であること、正しい再開でwaiting_infoが消え、新Executionに紐づくWAITING→IN_PROGRESS履歴が1件となることを検査する。ただし、WAITINGはfixtureで用意されている。
- 報告（未検証）: 観測: PR #183のRust必須DBとScope試験の成功行を照合した記録が spec/implementation-tasks/summaries/tickets/04-workflow/AWOP-04-13-C1/20261208T090527Z-coordinator-g2-duplicate-ci-retirement.md にある。候補 crates/awop-control-plane/tests/browser_auth_http.rs:253 の scope_stop_matrix_persists_approval_and_releases_lease は4分岐でWAITINGとExecution状態、rollback、CheckpointとLeaseを検査するが、:616付近ではwaiting_info全体や状態・工程履歴を検査していない。
- 報告（未検証）: 提案: 既存の scope_stop_matrix_persists_approval_and_releases_lease が呼ぶ check_scope_stops の同じ試験内で、受理前後のTask状態・工程履歴をscope_stateに含め、成功後に構造化waiting_infoのreason、nextOperator、releaseAction、releaseCondition、Task versionとWAITING状態履歴のExecution・versionを実際の契約に照らしてassertする。失敗注入前後はTaskと両履歴が同一であることも比較する。これにより既存の4分岐の実DB fixtureを活用できる。具体的な期待値は各分岐の製品契約を実装前に確認する必要がある。
- 報告（未検証）: 観測: spec/implementation-tasks/summaries/tickets/04-workflow/AWOP-04-04-D1/20261208T081218Z-coordinator-explore-supervisor-parity.md は、調査不足の3条件の拒否とDB不変、ExploreのDONEと後続分岐の実DB成功を記録する。PR #183の記録も追加Explore・Human Gate分岐の必須DB成功を記録する。ただし旧試験の supervisorAccepted=false と完全に同一の拒否条件を今回確認できていない。
- 報告（未検証）: 観測: spec/implementation-tasks/summaries/2026-12/08/20261208T115333Z-review-g2-waiting-and-fair-admission-v17-slot-1-attempt-01.md は、integration_results_acknowledge_commands_and_preserve_the_current_map の個別実DB成功を記録する。候補 crates/awop-control-plane/src/runner_safety_integration_test.rs:51 は統合確認後のDONEとbaselineMapUpdated=false、現行Map維持を検査する。requirements/04-workflow.md:251 のPhase 1ではMap未同期だけでDONEを止めない。旧試験のverifierPassed=falseの拒否後にTaskと履歴が不変という条件の成功証拠は確定できていない。
- 報告（未検証）: 未解決: 指定候補ディレクトリは独立したGit worktreeとして識別できず、指定v24 SHA 22166eedb76dとの一致を確認できなかった。成功記録は各記録が示す版・試験に限られ、候補v24全体の必須CI成功を意味しない。旧試験の直接SQLによるWAITING制約検査、stale versionおよびmetadata欠落拒否についても現行公開経路との対応は未確定。

## Follow-up

- 指定v24パッチ本体とSHAを確認できる読取範囲、およびRunner Report・統合Resultの該当実DB成功記録を提示する。
- ExploreのSupervisor未受理とImplementationのVerifier未達について、既存実DB試験の拒否時Task・両履歴不変を照合し、不足が確認された条件だけを既存試験へ追加する。
