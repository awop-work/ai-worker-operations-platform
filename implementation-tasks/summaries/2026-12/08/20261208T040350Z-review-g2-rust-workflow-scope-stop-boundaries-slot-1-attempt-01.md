# review-g2-rust-workflow-scope-stop-boundaries 実行Summary

- Task: review-g2-rust-workflow-scope-stop-boundaries
- Worker: slot-1
- Attempt: 819c16d7-d24f-4725-8452-69102a70fa66
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-12-08T04:03:50.464Z

## 実行結果

固定コミット 90c0bd4084102aadb1cf625624272f2c7720005d の静的調査では、Scope停止からWAITING・Checkpoint発行・停止結果保存までのRust製品経路を確認した。既存の実DB fixtureはCheckpoint受信以降に再利用できるが、旧試験のScope停止全体をそのまま再現するfixtureではない。実DB操作や試験再実行は行っていない。

## 変更Path

- なし

## 検証

- git rev-parse 90c0bd4; git show/git grep 90c0bd4 の指定範囲: 固定コミットのソースを読み取り専用で確認。作業ツリーのHEADと未コミット差分は固定コミットと異なるため、製品経路の判断には使用していない。

## Findings

- 報告（未検証）: 観察: 旧試験 tests/integration/awop-04-13-result-continuation.test.ts:722 は契約内・契約外と直接・Safety Queueの4通りを扱う。STOP_PROPOSAL受理前の強制rollbackではOperationResult・HumanGate・Checkpoint追加がなくTaskはIN_PROGRESSのまま。旧Session、異なるResult ID、変更されたreplayも拒否する。
- 報告（未検証）: 観察: RustのRunner入口は crates/awop-control-plane/src/runner_task_liveness.rs:39 の /api/runner/v1/messages。Workflow結果は runner_workflow_explore_continuation.rs:294 でImplementationをnormalizeし、同:333で結果とEvidenceを保存、同:340-356でTask／Execution versionを照合してscope_gate::openへ進む。同じtransactionを渡す構造である。
- 報告（未検証）: 観察: runner_workflow_scope_gate.rs:8-14, 16-81 はScope停止を判別し、要求範囲と契約・禁止範囲から SCOPE_CHANGE または REQUESTER_APPROVAL をサーバー側で分類する。既存Task scopeをcurrent/dependent、要求分をrequested、continuableを空として、要求範囲の書き込みを許可しない。同:83-173は現在のMap・Conflict・任意のQueue versionとWAITING後Task versionを承認対象に固定し、WAITING、Evidence、HumanGateを保存する。
- 報告（未検証）: 観察: runner_workflow_scope_gate.rs:174 と runner_workflow_stop_checkpoint.rs:9-119 は同じtransactionで通常CHECKPOINTを発行する。後者は同一Execution／Session／Generationの成功済みSTART結果、IMPLEMENTATION trace、契約内容とdigestを照合し、元Command／Operationと契約を含むcarrierおよびcanonical digestをOutboxに保存する。
- 報告（未検証）: 観察: 停止結果は runner_task_liveness.rs:188 から runner_task_stop_results.rs に入り、runner_result_safety.rs:179-275 の release_waiting は現在のWAITING、Active Claim、対応Lease、保持中予約を照合したうえでLeaseだけをRELEASEDにする。Receiptがあれば同transactionで runner_task_checkpoint_store.rs:163 の record に渡す。recordは本人・現在性・元Operation・base・導出branch等を照合し、VERIFIED metadataとCONFIRMED Evidenceの組を保存する。完全一致は冪等、片方欠落や内容差は競合として扱う。
- 報告（未検証）: 観察: 再利用候補は crates/awop-control-plane/src/runner_task_checkpoint_store.rs:817-1015 の ignored 実DB試験と同:361-553 の verify_checkpoint_result_ingress。前者は移行済み専用DBを要求し、ユーザー、Project、契約、Runner binding、Claim、WAITING Execution、結果等を合成する。後者は認証付きHTTP、合成CHECKPOINT carrier、HELD reservation、同期・耐久Queue両経路、VERIFIED metadata／Evidence、Lease解放、同一再送と改変拒否を扱う。固定IDを用いてDBにコミットするため、専用DBと隔離が必要。
- 報告（未検証）: 提案: 上記fixtureを土台に、初期状態をWAITING直挿入から正規のIMPLEMENTATION STARTとSTOP_PROPOSALのHTTP受理に置き換え、契約内／外の要求、現在IMPACT Map、ConflictDecision、必要なQueue entryを旧試験と同様に追加する。既存fixtureの元OperationはVALIDATEであり、Scope停止のCheckpoint producerが要求する成功済みIMPLEMENTATION STARTそのものではないため、そのままでは前半を証明できない。
- 報告（未検証）: 提案: 残すべき検証は4分岐ごとのGate分類・承認者・Contract／Map／Conflict／Task／Execution／Queue snapshot、WAITINGと元scope維持、Checkpoint carrierとdigest、異なる本人・旧Session・不正Receipt・変更replayの拒否とDB不変、transaction rollback、同期・Queue経由のVERIFIED保存、Leaseのみ解放しClaimと予約を維持すること。承認後もTaskがWAITINGで要求範囲が未付与であることも確認する。
- 報告（未検証）: 未解決: 固定ソース上の接続は確認できるが、Scope STOP_PROPOSALから上記Checkpoint受信までを一続きに検証するRust実DB試験の存在や4分岐の成功は、今回の静的調査だけでは確認できない。現時点で製品実装の欠落と断定できる根拠はない。

## Follow-up

- なし
