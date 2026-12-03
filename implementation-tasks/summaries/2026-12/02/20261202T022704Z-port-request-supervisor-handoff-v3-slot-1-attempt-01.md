# port-request-supervisor-handoff-v3 実行Summary

- Task: port-request-supervisor-handoff-v3
- Worker: slot-1
- Attempt: fff4c548-5ad2-49dc-a18c-11768f5b8db6
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-02T02:27:04.916Z

## 実行結果

旧26d9455とRust配布81a55d6の提案依頼・受領経路を部分照合した。既存の実測では草案差し戻し後の配送と初期計画作成の権限条件に差がある。指定9ファイルの全機能とRust利用元の対応は確定できていない。

## 変更Path

- なし

## 検証

- git rev-parse 26d9455 81a55d6: 両コミットを確認。実行環境の一時キャッシュ作成は権限不足で警告されたが、コミットIDは取得できた。
- 既存比較資料の読み取り: 新規テスト、DB接続、外部実行は行っていない。以下の実測結果は既存資料の記録である。

## Findings

- 報告（未検証）: 旧の依頼入口はsrc/control-server/request/request-production-composition.ts:640。requester-runner-supervisor.ts:112,168,175,199はdispatcher、結果受領、routingを組み合わせる。Rustではcrates/awop-control-plane/src/runner_conversation_delivery.rs:329-356が初期計画の検証・保存と配送結果の記録を行う。両者の全経路が同一とは未確定。
- 報告（未検証）: requester-runner-supervisor-admission.ts:360,516,652は入力の閉じた形、Project、認可状態、Restore Generationを検査し、Runner状態によって待機または拒否する。旧dispatcherの呼出はrequester-runner-supervisor-dispatch.ts:223-255。Rust候補はcrates/awop-control-plane/src/conversation_target.rs:43およびrunner_conversation_delivery.rs:325だが、条件ごとの完全対応は未確認。
- 報告（未検証）: requester-runner-supervisor-contract.ts:971,1048はCommandとResultを構築し、:564は型付き提案を解析する。旧利用元はdispatcherと結果受領。Rust配送はcrates/awop-control-plane/src/runner_conversation_delivery.rs:1-5でProtocolの配送検証を利用するが、全フィールド・エラーの同等性は未確認。
- 報告（未検証）: requester-runner-supervisor-dispatch.ts:205-215,218-285,294-313は認可後にCLARIFYまたはDRAFTを発行し、利用不能時はWAITINGを返す。旧はCommandをメモリに保持する。Rust側の会話配送との対応は部分照合であり、全待機理由・再送条件の一致は未確定。
- 報告（未検証）: requester-runner-supervisor-result-ingress.ts:165-223は操作、世代、再認可、digestと再送を検査し、:237-288は型付き提案をサーバー側スナップショットで検証する。:293-346は確認質問または草案を保存後に受理する。Rustはrunner_conversation_delivery.rs:325-356で現在の文脈を再確認し、決定の適用と受領記録の保存を行う。旧の非型付き互換経路を含む完全対応は未確認。
- 報告（未検証）: supervisor-proposal-contract.ts:1091は提案を解析する。旧の実利用にはrequest-intake-result-ingress.ts:391-393、contract-draft/contract-draft-repository.ts:537-539、task-plan-workflow-admission.ts:96がある。Rustではbaseline_draft_content.rs:486-490に初期影響提案の解析、request_initial_plan_graph.rs:97-125に初期計画の識別情報と版の照合がある。提案種別全体の対応は未確認。
- 報告（未検証）: supervisor-proposal-validation-core.ts:603,1031とsupervisor-proposal-validation.ts:362,408はサーバー所有の状態と参照を使う検証を構成し、旧の受領入口はrequester-runner-supervisor-result-ingress.ts:280およびrequest-intake-result-ingress.ts:393。Rust候補にはrunner_workflow_replan.rs:62,109とrequest_initial_plan_graph.rs:120-125があるが、各参照・競合・stale条件の対応は未確認。
- 報告（未検証）: supervisor-routing.ts:300-325はclaim前後でRequesterまたは担当者を選び、Projectとclaimの整合を検査する。旧の利用元はrequester-runner-supervisor.ts:199およびtask-assignment/runner-selection/runner-selection.ts:504-507。Rust候補としてreceipt_workflow_start.rs:221とbrowser_assignment_change.rs:35が既存索引に挙がるが、選択条件の同等性は未確認。
- 報告（未検証）: 既存実測: docs/migrations/rust/2026-11-30-parity/request-intake-draft-handover.mdは、草案差し戻し後に旧版で発行・受領した命令の結果がRust切替後に409となり、受領記録が残らない6条件を報告する。72条件の残り66条件は初回受理と再送の重複判定まで成功した。
- 報告（未検証）: 既存実測: request-intake-oracles.mdは旧80ケース中71ケースが両版HTTPで旧期待値を満たしたと記録する。一方、TASK_PLAN_REVIEW権限行がない旧試験条件では旧版が初期計画を保存し、Rustは409で拒否した。権限行追加時は両版で計画等を保存した。試験DBの条件であり、本番の発生数は不明。
- 報告（未検証）: 既存実測: approved-contract-handover.mdは、repositoryAssessmentsを含む承認済み契約について、RustのRunner向け応答で当該項目が欠け、元のdigestとの不一致により両Runnerが拒否したと記録する。計画案自体を有効な入力として配送した8通りでは初回受理と同一結果の再送判定が一致した。
- 報告（未検証）: source-behavior-index.tsv:473-481は指定9ファイルをいずれも『挙動は部分照合』としている。文字列の出現や候補ファイルの存在だけから、機能の欠落や完全一致を断定することはできない。下位ディレクトリの既調査は対象外とした。

## Follow-up

- 未確認の各提案種別、参照検証、routing、認可失効・再送条件について、指定9ファイルの残りの分岐とRustの実際の呼出連鎖を継続照合する。
