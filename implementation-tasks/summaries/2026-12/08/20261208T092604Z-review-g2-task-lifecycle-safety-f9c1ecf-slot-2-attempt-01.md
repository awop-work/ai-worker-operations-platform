# review-g2-task-lifecycle-safety-f9c1ecf 実行Summary

- Task: review-g2-task-lifecycle-safety-f9c1ecf
- Worker: slot-2
- Attempt: 9a4bf592-0b3a-4a3b-8279-bcfaf969434a
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-08T09:26:04.799Z

## 実行結果

固定コピーの HEAD と tree は指定値に一致した。旧テストは通常系 2 件、Safety 系はパラメータ展開後 15 件。主要な Rust テストと CI 選択を照合したが、全条件について実装入口から DB 更新・監査までの対応を確定できていないため、網羅的な対応表としては未完了。

## 変更Path

- なし

## 検証

- git rev-parse HEAD HEAD^{tree}: HEAD 3b8ce9681b0e376e10e9998071073d170d0bdc92、tree ce546746cb9762a0b8bcbb5063664283bc2466f5。テストと CI は指示どおり実行していない。

## Findings

- 報告（未検証）: CI 選択: .github/workflows/ci.yml:113 は通常の workspace test を実行し、同:309–316 は browser_auth_http、runner_session_http、liveness_database 等の ignored 実 DB テストを選択する。同:343–344 は queued_safe_stop_survives_restarts_and_releases_the_lease_once を指定する。workflow 定義上の選択であり、ブランチ保護設定や実行結果は未確認。
- 報告（未検証）: 通常系 1（tests/integration/awop-04-01-R1-task-lifecycle-mutation.test.ts:322）: READY→IN_PROGRESS→WAITING の metadata・Task version・Execution 状態、同一 Execution での再開拒否、履歴不変、新 Execution による再開、stale version と waitingInfo 欠落時の無変更を検証する。Rust の workflow.rs:138 は stale version／Execution の純粋関数判定、task_state_store.rs:122 は waitingInfo の形式を重複して検証するが、旧ケース全体の DB 原子性と履歴を確認する必須 CI テストは未特定。要検証。新 Execution による明示再開は requirements/06-task-assignment.md:100 にも規定される。
- 報告（未検証）: 通常系 2（旧テスト:569）: EXPLORE と IMPLEMENT の未達 DONE 拒否、履歴なし、条件充足後の DONE・版更新、および WAITING と metadata の DB 制約を検証する。Rust workflow.rs:161 は IMPLEMENT の一部条件を検証するが、旧ケースの両 Task 種別と DB 制約の完全な対応は未特定。要検証。旧 implementationDone の baselineMapUpdated 必須という前提は、requirements/04-workflow.md:251 と Rust workflow.rs:161 では変更済みで、実装差として扱う。
- 報告（未検証）: Safety 1 Heartbeat（tests/integration/awop-06-09-r4-safety-product-paths.test.ts:524）: Session version が進んでも operation identity が安定する。Rust tests/liveness_database.rs:9 の並行 Heartbeat と復旧は関連し、CI:316 で選択されるが、旧ケースの同一 operation ID を各 version の dispatch まで照合する保証は要検証。
- 報告（未検証）: Safety 2 Lease expiry（旧テスト:583）: expiry 検出から Safety dispatch で Task／Execution を WAITING にし、Lease・Claim・Reservation を保持し、再 enqueue しない。Rust lease_expiry_worker.rs:112、:168 に処理があり、同:304 は snapshot の識別子・version 検査を検証するが、同じ DB 状態遷移と再試行の必須 CI 実証は未特定。要検証。
- 報告（未検証）: Safety 3 更新済み Lease の expiry（旧テスト:645）: enqueue 後に更新された Lease に対して古い expiry を無効化する。Rust lease_expiry_worker.rs:304 は payload の version／session 不一致を拒否する単体テストであり、実 DB の enqueue と更新の競合を示すものではない。要検証。
- 報告（未検証）: Safety 4 認証済み Runner Result（旧テスト:695）: Result が永続化され Safety Queue で dispatch・acknowledge される。Rust runner_result_safety.rs:414 の実 DB テストは認証済み safe-stop Result の永続化・dispatch・ACK を含むが、一般の EXECUTION_RESULT 全体と同一とは確定できない。要検証。
- 報告（未検証）: Safety 5–6 current／expired WAITING Lease の safe-stop（旧テスト:748–829）: どちらも受理時は Lease 保持、worker 後に一度だけ解放し、Task・Claim・Reservation を保持する。Rust runner_result_safety.rs:414 の CI 指定実 DB テストは current Lease の認証入口、dispatch 前保持、解放・版増加、Claim／Reservation 保持を重複検証する。expired Lease の同条件と Task／Assignee の保持は別途要検証。
- 報告（未検証）: Safety 7–10 current／expired × missing／invalid stop proof（旧テスト:833–890）: 4 ケースで Result、Queue、Lease の書き込みなしを検証する。Rust runner_task_stop_results.rs:400 は forged／incomplete summary の単体拒否を検証するが、4 分岐の認証入口と DB 無変更は未特定。要検証。
- 報告（未検証）: Safety 11 ingress 後の Lease 更新（旧テスト:898–950）: 古い safe-stop event が更新済み Lease を解放しない。Rust runner_result_safety.rs:179 に解放処理があるが、該当する実 DB 競合テストは未特定。要検証。
- 報告（未検証）: Safety 12 Runner command claim の分離（旧テスト:954–1020）: durable Safety worker row を Runner 向け command claim に露出しない。Rust runner_result_safety.rs:414 は Safety 経路を通すが、この分離の対応テストは未特定。要検証。
- 報告（未検証）: Safety 13 Git-operation report（旧テスト:1025–1104）: 不正 ingress 拒否、durable dispatch、GIT_OPERATION 監査の保存を検証する。Rust git_operation_reports.rs:177 は Execution／Session binding の単体テストで、同:88 と :155 に監査・worker 処理がある。認証入口から監査確定までの必須 CI 実証は未特定。要検証。
- 報告（未検証）: Safety 14 Cancel（旧テスト:1111–1241）: durable Cancel dispatch、Runner claim、safe-stop Result と Lease 解放、command ACK を検証する。Rust cancel_safety_outbox.rs:66、:149 と runner_result_safety.rs:179 に関連処理があるが、この一連の実 DB 試験との対応は未特定。要検証。
- 報告（未検証）: Safety 15 batch 満杯時 Result ingress（旧テスト:1247–1293）: in-memory worker batch が満杯でも Result と command ACK を永続化する。Rust runner_result_safety.rs:414 は通常 DB pool を占有しても認証済み safe-stop ingress と専用 Safety pool が動くことを検証する。異なる負荷条件のため完全な重複とは断定できず、batch 満杯条件は要検証。
- 報告（未検証）: Rust 側の追加条件: runner_result_safety.rs:414 は同じ Result の再送で Queue 一行、Project lock により処理できない間の pending 維持、その後の ACK、一度だけの Lease 解放、変更された再送の拒否を検証する。これは旧 safe-stop 基本ケースより再試行と復旧を深く検証する。
- 報告（未検証）: 根拠と限界: 要件の Safety 優先・受理済み操作の保持は requirements/06-task-assignment.md:102、Task 種別別 DONE は requirements/04-workflow.md:129、:208、:232、:251。正式 Ticket と Rust の全関連テスト・production wiring の照合は完了していないため、未特定は欠陥やテスト不存在の断定ではない。

## Follow-up

- 未特定の条件について、許可された範囲で Rust の関連テストと production wiring、対象正式 Ticket を引き続き照合し、各条件の具体的な行と必須 CI 選択を確定する。
