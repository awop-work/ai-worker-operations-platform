# port-cp-artifact-audit-metrics 実行Summary

- Task: port-cp-artifact-audit-metrics
- Worker: slot-3
- Attempt: ad9b913d-ad9a-44d1-80e8-00927b1768c3
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-30T14:11:04.376Z

## 実行結果

指定された旧版とRust版のコミットを確認し、6モジュールの入口と一部の対応候補を特定した。各単位の全ソース行、旧試験、Rustの通常入口から永続化までの照合は完了していないため、移植不足の有無は確定できない。

## 変更Path

- なし

## 検証

- git rev-parse --verify 26d9455^{commit}; git rev-parse --verify 81a55d6^{commit}: 両コミットをローカルで確認した。テストは実行していない。
- 指定範囲のgit ls-tree、git grep、git showによる読み取り: 対象モジュール、公開入口、一部の旧試験とRust側の対応候補を確認した。全数照合は未完了。

## Findings

- 報告（未検証）: 観察 — artifact-share-ingress: 旧版src/control-server/artifact/artifact-share-ingress.ts:1147、1166にshare・ingest・lifecycle auditの入口がある。旧試験tests/unit/awop-09-08-artifact-share-ingress.test.ts:153、182、203、230、264、300は確認、入力拒否、補償、quota、lifecycleを扱う。Rust側crates/awop-control-plane/src/runner_artifact_ingress.rs:213、223、265にartifact metadataとauditの書き込み候補があり、runner_task_liveness.rs:19から参照される。全条件とtransaction試験との等価性は未確認。
- 報告（未検証）: 観察 — audit-event-ingress: 旧版src/control-server/audit/audit-event-ingress.ts:42で入力を検証・投影し、:103で呼び出し元transactionをappendに渡す。Rust側runner_artifact_ingress.rs:223などには個別のaudit書き込みがあるが、旧入口の全event kind、検証および原子性を網羅しているかは未確認。
- 報告（未検証）: 観察 — internal-api-auth: 旧版src/control-server/api/internal-api-auth.ts:297、497、583はwire正規化の後、Browser sessionまたはRunner scope、project、restore generationを照合する。Rust側crates/awop-control-plane/src/http.rs:187はrunner_session routesを接続し、runner_session.rs:263、274にはcredentialとconnected runnerの処理がある。Browser側を含む全認証・認可条件と旧試験の照合は未完了。
- 報告（未検証）: 観察 — command-replay-repository: 旧版src/control-server/persistence/command-outbox/command-replay-repository.ts:87、255はread、listUnnotified、replayを公開する。Rust側crates/awop-control-plane/src/runner_task_workflow_replay.rs:120はworkflow resultのreplay候補だが、これだけでcommand repositoryの代替とは判定できない。identity mismatch、audit、通知再送を含む通常経路と試験は未照合。
- 報告（未検証）: 観察 — queue-ordering: 旧版src/control-server/task-assignment/queue/queue-ordering.ts:154はenqueuedAt、queueSequence、taskId順、:217、239はhold・完了状態と競合対象を考慮し、:637で評価する。旧tests/integration/awop-06-05-queue-ordering.test.ts:294、331、393は並行投入、依存再評価、重複active行を扱う。Rust側runner_task_command_claim.rs:113のcommand outbox順序は別対象であり、これをtask queueの代替と判定する根拠はない。Rust側のtask queue相当処理は未特定。
- 報告（未検証）: 観察 — integration-confirmation-evidence-workflow: 旧版src/control-server/workflow/integration-confirmation-evidence-workflow.ts:160はconfirmationを評価し、project・task・snapshotを照合して、未充足DONE条件のsafe evidenceを:199で保存する。Rust側crates/awop-control-plane/src/integration_evidence.rs:427、450とrunner_integration_result.rs:230にはconfirmation評価の候補があるが、旧fault evidence保存と試験の等価性は未確認。
- 報告（未検証）: 提案 — 上記のRust候補を起点にHTTPまたはworkerの通常入口からDB mutationまで追跡し、旧各試験の条件と期待結果を一件ずつ対応付ける。未対応と断定する前に、別名・別レイヤーの実装も確認する。

## Follow-up

- 6モジュールの残りのソース行、旧試験全件、Rust側の入口・永続化・対応試験を読み取り専用で継続照合する必要がある。
