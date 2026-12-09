# review-g2-initial-approval-to-plan-current 実行Summary

- Task: review-g2-initial-approval-to-plan-current
- Worker: slot-1
- Attempt: e5e03568-8796-4402-8720-6ef27da4ef6d
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-08T11:31:36.692Z

## 実行結果

固定 tree ce546746 の実装と既存の成功記録を照合した。承認と初期計画の各部分には検証証跡があるが、公開承認で生成された実際の command を使い、成功結果から Task Plan・Task Group・Task が各1件作られ、再送でも増えないことを一続きに確認した現行の成功証跡は特定できなかった。指定された G2 v15 ソーススナップショットも通常の project runtime 配下では見つからず、その内容は確認できていない。

## 変更Path

- なし

## 検証

- git show ce546746:<対象 Rust ファイル> および指定範囲の読み取り: 固定 tree の公開承認、結果配送、初期計画処理とテストを静的に確認。テストは指示どおり実行していない。

## Findings

- 報告（未検証）: 要件: requirements/03-request-contract.md:70,96 は開始した入口で承認から初期計画の結果確認まで進めること、承認済み Contract から Supervisor が初期 Task Plan と Task Group／Task を自動作成することを求める。C14 Ticket:49 は Request／Task の一度だけの永続化を求める。
- 報告（未検証）: 旧 tests/integration/awop-09-21-c14/conversation-delivery.test.ts:862 は承認とその replay、明示的な初期計画作成後の approvals・task_plans・task_groups・tasks 各1件、承認 command の claim、結果 ACCEPTED／APPLIED、再送 DUPLICATE と Task Group／Task の件数維持を確認する。旧テストでは計画を結果配送より先に別呼び出しで作成している。
- 報告（未検証）: ce546746 の crates/awop-control-plane/src/request_approval.rs:52 は Web の承認から承認済み Request version を持つ TASK_CONTRACT_APPROVAL command を保存する。runner_conversation_delivery.rs:323,390 と request_initial_plan_proof.rs:12 は、その command に対応する SUCCEEDED・APPROVE・TASK_PLAN proposal 付き結果を検証し、同一 transaction で graph 作成・競合確認・queue 登録を行う。再送は同配送処理の既存 APPLIED 結果照合で DUPLICATE になる。
- 報告（未検証）: 既存成功証跡: AWOP-09-21-C14/20261208T011508Z-coordinator-browser-rollback-and-plan-ci-candidate.md は develop 90c0bd4 と同じ tree を基準とした候補で session_http_matches_cookie_csrf_and_persisted_transition が専用 PostgreSQL で1件成功、失敗・無視0件と記録する。ce546746 の同テストは browser_auth_http.rs:211 の check_request_approval を呼び、:6400 付近で承認 replay、承認・監査各1件、実 command と claim を検査する。ただし、この記録だけから ce546746 自体の成功や同じ command による計画作成までは証明できない。
- 報告（未検証）: 既存成功証跡: AWOP-09-21-C14/20261127T080958Z-coordinator-rust-conversation-reservation-recovery.md は migration 79件の隔離 PostgreSQL で stores_initial_graph_queue_and_conflict_in_one_transaction の成功を記録する。ce546746 の request_initial_plan_store.rs:477 の同名テストは承認と command を seed し、内部 persist の ACCEPTED／DUPLICATE、結果 APPLIED 1件などを確認する。記録には固定 commit がなく、現行 tree での成功を断定できない。
- 報告（未検証）: ce546746 の browser_auth_http.rs:10126 の authenticated_initial_plan_last_slot_wait は認証済み公開 /api/runner/v1/conversation/results に単一 Task の proposal を送り、成功側で plan・group・task 各1件、APPLIED、DUPLICATE と再送後の件数不変を検査する。ただし Request、Approval、command は直接 seed され、公開承認からの接続は検証しない。このテストの成功記録は指定された Summary 範囲では見つからなかった。

## Follow-up

- 最小の追加検証案: ce546746 の browser_auth_http.rs:10126 の既存 initial-plan fixture を使い、seed している APPROVED Request・Approval・command を、AWAITING_REQUESTER_APPROVAL と公開 Web approval POST に置き換える。生成された command を claim し、その正確な requestVersion・contractVersionId・digest を使った単一 Task proposal 付き SUCCEEDED 結果を認証済み HTTP に送る。承認 replay が同一、承認・plan・group・task 各1件、結果 ACCEPTED／APPLIED、再送 DUPLICATE と件数不変を同一 fixture で確認する。既存の競合試験や検証済み assertion は保持する。
- G2 v15 のスナップショットの実際の場所、またはその対象テストと成功記録を提示いただければ、既存証跡で上記の不足が既に解消されているか再判定できる。
