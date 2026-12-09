# review-g2-replan-checkpoint-rollback-fixture 実行Summary

- Task: review-g2-replan-checkpoint-rollback-fixture
- Worker: slot-1
- Attempt: 10f2eb43-3ea4-421f-8f86-adf4f6908f4b
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-08T04:10:44.701Z

## 実行結果

固定コミット90c0bd4を静的に照合し、旧第8ケースをRust実DB試験へ移すためのfixtureと、Checkpoint INSERTだけを失敗させる候補を特定した。候補が実際にINSERTへ到達することとHTTP応答は未検証である。

## 変更Path

- なし

## 検証

- git show / git grep 90c0bd4: 指定範囲の旧試験、Rust実装、既存HTTP fixtureを読み取り専用で照合。DB操作と試験実行は行っていない。作業ツリーに多数の既存差分があるため、実装の根拠は固定コミットに限定した。

## Findings

- 報告（未検証）: 観測：旧試験はIMPLEMENTATIONのSTOP_PROPOSAL（UNRELATED_CHANGE_DETECTED、nextAction=REPLAN_TASK）を受理し、WORKER_PROPOSALのSupervisorにREPLAN／HUMAN_GATEを返す。Checkpoint失敗時にはResult、Evidence、Outbox、Task、Execution、Claim、Lease、Gateと状態履歴のスナップショットが不変であることを確認している。旧試験はtransaction proxyでCheckpoint読取を失敗させており、実DB制約違反ではない（tests/integration/awop-04-13-result-continuation.test.ts:578、:603、:618、:641）。
- 報告（未検証）: 観測：既存Rust試験の再計画はEVALUATION_REPLANで、元結果は失敗したEVALUATIONである（crates/awop-control-plane/tests/browser_auth_http.rs:6938、:6987、:7003）。Checkpoint queueは元結果がSTOP_PROPOSALのときだけ呼ばれるため、この既存分岐のままでは発行失敗を試験できない（crates/awop-control-plane/src/runner_workflow_replan.rs:79、:238）。
- 報告（未検証）: 提案：既存Implementation fixtureのClaimは同一Task・assignee・Runner・generationでACTIVE／released_at NULL、Leaseは同一Claim・Runner・Session・generationでHELD／未解放／未期限切れ、Reservationは同一Claim・RepositoryでHELDのWRITE、rangeは契約内のsrc、base commitを一致させる。既存fixtureの再有効化とINSERTの具体例はcrates/awop-control-plane/tests/browser_auth_http.rs:1376、:6389、:6460。承認済み契約、active binding、connected sessionと既存Runner認証も維持する。
- 報告（未検証）: 提案：元命令は同一Execution／Session／generationのschema 1 START、stage IMPLEMENTATION、正常な契約本文・digest・traceを保持し、SENTまたはACKNOWLEDGEDとする。認証済みResult経路でSUCCEEDEDのSTOP_PROPOSALを受理して、対応するSERVER／TASK／CONFIRMEDのworkflow result EvidenceとWORKER_PROPOSAL Supervisorを生成する。SupervisorのreplanContextと元Result・Evidence・command digestは一致させる。照合条件はcrates/awop-control-plane/src/runner_workflow_replan.rs:89、:111、:126、およびcrates/awop-control-plane/src/runner_workflow_stop_checkpoint.rs:17、:34、:76。既存fixtureはCOMPLETEDを送りVALIDATIONへ進むため変更が必要（crates/awop-control-plane/tests/browser_auth_http.rs:6505）。
- 報告（未検証）: 提案：Supervisorを実際にclaimした後、Checkpoint発行が使う決定的command_id `workflow-checkpoint-command-<元STOP_PROPOSAL resultIdのSHA-256>` と衝突する、有効な非配送対象Outbox行を事前配置する。queueはGate作成とWAITING遷移の後にこのIDでCHECKPOINTをINSERTするため、他のID・sequence・制約を満たせば当該INSERTの一意制約違反を誘発する候補になる（crates/awop-control-plane/src/runner_workflow_stop_checkpoint.rs:109、:117、crates/awop-control-plane/src/runner_task_workflow_replay.rs:88）。衝突行は失敗前スナップショットに含め、失敗後も不変と比較する。
- 報告（未検証）: 提案：既存のBearer認証付き `/api/runner/v1/commands/claim` と `/api/runner/v1/messages` を用い、受理前後でSupervisor Result不在、対応する結果Evidence不在、Supervisor Outboxの状態・version・acknowledgement不変、新規Checkpointなし、Task・Executionの状態／version不変、新規WORKFLOW_REPLAN Gateなしを確認する。元STARTのResult・Evidenceは保持し、Claim・Lease・ReservationとTask状態／処理履歴も全行比較する。衝突行そのものをCheckpoint件数ゼロの根拠にしない（crates/awop-control-plane/tests/browser_auth_http.rs:6638、:6658、crates/awop-control-plane/src/runner_workflow_replan.rs:203）。
- 報告（未検証）: 未解決：衝突行が既存のclaim・ingress条件へ影響せず、実際にCheckpoint INSERTの制約違反まで到達することは静的証拠だけでは確定できない。認証成功とSupervisor受理可能性を対照ケースで示し、可能なら安全な診断で失敗境界を確認する必要がある。HTTP statusや旧TypeScriptの診断コードを同一と断定しない。
- 報告（未検証）: 区別：RustにはSTOP_PROPOSALからのCheckpoint queueとトランザクション内伝播の実装が存在する。対象の失敗ロールバックについて、固定コミットの既存Rust実DB試験による到達・成功は確認できず、これは試験未達である。今回の静的調査だけでは製品実装の欠陥とは判定できない。

## Follow-up

- 固定コミット相当の隔離試験環境で、衝突のない対照ケースと衝突ケースを実行し、Checkpoint INSERT到達、HTTP応答、スナップショット不変を検証する。
