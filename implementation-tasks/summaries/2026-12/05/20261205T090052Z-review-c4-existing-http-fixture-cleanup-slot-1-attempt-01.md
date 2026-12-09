# review-c4-existing-http-fixture-cleanup 実行Summary

- Task: review-c4-existing-http-fixture-cleanup
- Worker: slot-1
- Attempt: eea7d15b-6447-4f54-820b-b22e1501545d
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-05T09:00:52.789Z

## 実行結果

既存コードとCoordinatorの記録を読取りで確認した。最後の枠を競合する公開HTTP試験は未確認であり、既存のHTTP fixtureと低レベルDB試験を組み合わせる小さな二ケースを提案する。ただし、初期Plan用の認証済みHTTP fixtureと、panic時にも完了する専用DBの破棄手順は確認できていない。

## 変更Path

- なし

## 検証

- git hash-object 対象Rust 4ファイル: browser_auth_http.rs: 9102fdef33c5761661f643f064c5b1d0235d9952、runner_session_http.rs: de46d6fe7eae76a89217d9ca5e2fc9e7c7f41562、request_initial_plan_store.rs: 2ef2467b73cfe393db53dbfee795a3446cfd265a、runner_conversation_delivery.rs: a57cf4efbabe51db7d042ca761293a2634b99cf4。DBやサービスは操作していない。

## Findings

- 報告（未検証）: 優先度高・検証不足: Coordinator記録 implementation-tasks/summaries/tickets/04-workflow/AWOP-04-13-C4/20261205T082947Z-coordinator-queued-peer-rollback.md は、競合側の実QUEUE行の挿入とrollbackを確認した一方、公開HTTP結果と関連行の照合は未実施と明記する。正式Ticketの過去の成功済みDB evidenceは保持できるが、この追加条件を証明するものではない。
- 報告（未検証）: 観察・HTTP入口: crates/awop-control-plane/tests/browser_auth_http.rs:111 はBrowser router、:5420付近の claim_fixture_router／claim_fixture_state はRunner認証付きlocal routerを組み立てる。:3142はBearer認証で /api/runner/v1/conversation/results を呼び、:3154で保存結果数を照合する。:3242付近は同時送信のACCEPTED／DUPLICATEと結果1件を照合するが、初期Planの最後の枠競合試験ではない。Browser側のcookie・CSRF helperは:17–48。
- 報告（未検証）: 観察・低レベル試験: crates/awop-control-plane/src/request_initial_plan_store.rs:470 の stores_initial_graph_queue_and_conflict_in_one_transaction はトランザクション内のfixtureと内部関数を使い、:777でQUEUEとNO_CONFLICT、:829でsequence・version・decision数を照合し、:840でrollbackする。HTTP経由ではない。crates/awop-control-plane/src/runner_conversation_delivery.rs:431 の initial_plan_last_slot_wait_releases_generation_share はFOR SHARE保持中の待機とcommit／rollbackを調べるが、競合QUEUE行もHTTP受付も検証しない。
- 報告（未検証）: 観察・競合の根拠: request_initial_plan_store.rs:239–283 は現在generationをFOR UPDATE NOWAITで取得し、同generationのQUEUED行をproject単位とservice全体で数えてcapacityを判定する。runner_conversation_delivery.rs:90–163 は競合時に最初の取引をrollbackして別取引で待ち、その後に認証・容量等を再評価する。:380–405ではgraph、conflict、enqueue、result保存が同一取引にある。
- 報告（未検証）: 観察・cleanup: runner_session_http.rs:546–585 の明示cleanupは repository_runner_bindings → runner_bindings → runner_sessions → runner_device_credentials → runners → repositories → project_automation_settings → projects → users の順に削除する。呼出しは各テスト末尾であり、途中のassertionやpanicで到達しない。browser_auth_http.rs:163–179 は開始時に特定fixtureの部分cleanupを行い、:4993付近ではconversation results → commands → approvals → contract repositories → contract versions → roots → requestsを削除する。いずれも初期Plan graph全体のpanic-safe teardownではない。
- 報告（未検証）: 観察・外部キーと監査: prisma/migrations/00000000000001_awop_table_definitions/migration.sql:938–974,1001–1007 ではqueue → task → task plan → request／contract、さらにprojectとgenerationがRESTRICT参照される。conflict decisionも migration 00000000000013 の:72–82 でproject／task／generationを参照する。audit_eventsは同migration 00000000000001の:1226–1235でproject等を参照し、00000000000059の:151–208は通常の削除を拒否する。単にprojectを削除する方法や監査行の直接削除は安全なcleanupではない。
- 報告（未検証）: 提案・一つの専用fixture実行: 他の利用者がいない破棄可能な専用DBを前提に、現在generationのqueue使用量を確認し、1 task分だけ残る明示的policyを設定する。先行transactionでFOR SHAREを取得し、外部キーを満たす別project・task・QUEUED行を同じ取引に作成する。認証済みRunnerの正規初期Plan結果をHTTP送信し、容量待ちに到達したことを観測してから先行transactionを解放する。固定時間のsleepだけを競合成立の根拠にしない。
- 報告（未検証）: 提案・二ケース: 先行commitではHTTPが容量不足を返し、対象Planのtask、impact、conflict decision、queue、conversation resultに部分保存がないことを照合する。先行rollbackではHTTPが受理され、正規producerによる関連行とQUEUEが1組だけ存在し、同じ結果の再送がDUPLICATEで件数を増やさないことを照合する。両ケースは独立した識別子を用い、同一の専用fixture実行内で順次行う。
- 報告（未検証）: 未解決・隔離と終了処理: DB名の /awop_cp_fixture 等のチェックだけではDBの専有性や破棄可能性を証明できない。共有DBでは先行commitとHTTPの別connectionによるcommitを外側のtransaction rollbackで回収できず、panic後に行が残り得る。専用DBの所有・破棄をfixture外の管理者が保証し、失敗時も実行されるteardownを用意する必要がある。既存のtransaction fixtureのrollbackは、その単一transaction内の未commit行に限られる。

## Follow-up

- 公開HTTP用の正規初期Plan入力とAdmissionPolicy注入を用意できる既存fixture、および実行者が所有する破棄可能な専用DBと失敗時の破棄手順を確認する。今回の読取範囲では完全な再現手順として確定できなかった。
