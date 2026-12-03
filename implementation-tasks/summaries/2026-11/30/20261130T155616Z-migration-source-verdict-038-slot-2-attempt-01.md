# migration-source-verdict-038 実行Summary

- Task: migration-source-verdict-038
- Worker: slot-2
- Attempt: c6648c0c-7808-41d8-bffe-59f4db27d21b
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-30T15:56:16.503Z

## 実行結果

固定コミットのソースを調査し、15ファイルそれぞれについて旧責務と配布版の候補を特定した。ただし、各分岐と通常起動からDB mutationまでの呼出経路の照合が完了していないため、移植の完全性は判定できない。リポジトリのファイルは変更していない。

## 変更Path

- なし

## 検証

- git ls-tree、git show、git grep（26d9455 と 81a55d6）: 固定コミットのソースを読み取り。Git は一時キャッシュを作成できない警告を出したが、調査対象の出力は得られた。テストは実行していない。

## Findings

- 報告（未検証）: 1 | 保留 | 旧:src/control-server/task-assignment/queue/queue-safety-persistence.ts:411,833 | 配布:crates/awop-control-plane/src/safety_outbox.rs、runner_result_safety.rs:302、lease_expiry_worker.rs:237 | 旧はheartbeatの初期化を含むsafety永続化を提供し、配布版にはdispatch・acknowledge・recoverの利用がある。旧データの復旧、heartbeatの重複排除と失敗時の状態を比較する必要がある。
- 報告（未検証）: 2 | 保留 | 旧:src/control-server/task-assignment/queue/queue-scheduler.ts:69,192,308,588 | 配布:crates/awop-control-plane/src/assignment.rs:128,239 | 旧はwaiting再開候補、project間公平選択、safety queueを持つ。配布版のfair_project_selectionはソース内検索で同ファイル内のテスト呼出しか確認できず、通常起動での使用と残る優先順位・queue分岐の照合が必要。
- 報告（未検証）: 3 | 保留 | 旧:src/control-server/task-assignment/queue/waiting-lease-release-policy.ts:285,308,388,469,586 | 配布:crates/awop-control-plane/src/runner_result_safety.rs:226、receipt_waiting_admission.rs:100 | 旧はsafe-stop証明、lease解放、receiptとheavy slotを判定する。配布候補の証明条件、拒否理由およびslot計算を分岐ごとに照合する必要がある。
- 報告（未検証）: 4 | 保留 | 旧:src/control-server/task-assignment/queue/waiting-lease-release-support.ts:3,15,19 | 配布:crates/awop-control-plane/src/runner_result_safety.rs、receipt_waiting_admission.rs | 旧はplain objectとown data propertyの安全な読取を提供する。RustのJSON入力境界で同等の不正入力拒否が成立するか、利用元ごとに確認が必要。
- 報告（未検証）: 5 | 保留 | 旧:src/control-server/task-assignment/queue/waiting-lease-release.ts:152,351,564 | 配布:crates/awop-control-plane/src/runner_task_stop_results.rs:16,141,340、runner_result_safety.rs:226,302 | 旧はSTOP/CHECKPOINT成功および所定のSTART失敗をsafe-stop結果として扱い、transaction内でleaseを解放する。配布版の各結果分類、stale時と永続化失敗時の副作用を追跡する必要がある。
- 報告（未検証）: 6 | 保留 | 旧:src/control-server/task-assignment/queue/waiting-resume.ts:130,168,174,178,182,203 | 配布:crates/awop-control-plane/src/runner_task_receipt.rs:30、runner_task_resume.rs:87,117,208 | 旧は解放済lease、担当者、executionとrunnerの同一性、実行中の延期などを判定する。配布版はreceipt経由の再開と状態履歴更新を持つが、session再利用や最新条件を含む全拒否分岐の比較が必要。
- 報告（未検証）: 7 | 保留 | 旧:src/control-server/task-assignment/queue/waiting-task-authoritative-state.ts:91,125,156,210 | 配布:crates/awop-control-plane/src/receipt_waiting_admission.rs:100、runner_task_resume.rs:117 | 旧は担当者と依存関係、blocker、human gate、回答などから再開可能性を導出する。配布版の各waiting reasonに対するDB読取と欠損時のfail-closed動作の照合が必要。
- 報告（未検証）: 8 | 保留 | 旧:src/control-server/task-assignment/runner-selection/runner-selection.ts:367,413,439,504,552 | 配布:crates/awop-control-plane/src/claim_reservation.rs、runner_task_receipt.rs、runner_task_resume.rs | 旧はreceiptおよびsupervisorのrunner選択と結果bindingを検査する。配布版で選択順序、eligibility version、結果のidentity一致を実際の呼出経路まで照合する必要がある。
- 報告（未検証）: 9 | 保留 | 旧:src/control-server/task-assignment/task-assignee-operation.ts:3,20,42,47 | 配布:crates/awop-control-plane/src/browser_assignment_change.rs:128 | 旧は担当変更の型、エラーと操作判定を定義する。配布版には変更時の状態履歴書込があるが、操作の許可対象と拒否結果の対応は未確認。
- 報告（未検証）: 10 | 保留 | 旧:src/control-server/task-assignment/task-decision-answer.ts:117,159,221,263,283 | 配布:crates/awop-control-plane/src/runner_session.rs:60、runner_task_decision.rs:80,190,244,280 | 旧はrunner・binding・session・generation・membershipを照合し、重複操作とversionを確認して回答を更新する。配布版にも回答読取、重複確認、条件付き更新があるが、認可失効と競合時の結果・transaction retryの全比較が必要。
- 報告（未検証）: 11 | 保留 | 旧:src/control-server/task-assignment/task-group-dashboard-display-producer.ts:469,492,533 | 配布:crates/awop-control-plane/src/browser_dashboard.rs:480 | 旧は表示sourceとbinding portを解決しbindingを書き込む。配布版でbindingの読取は確認したが、作成経路とsource不一致・stale・store失敗時の扱いは未確認。
- 報告（未検証）: 12 | 保留 | 旧:src/control-server/task-assignment/task-group-dashboard-display-source.ts:191,266,328,380,437 | 配布:crates/awop-control-plane/src/browser_dashboard.rs:480 | 旧は表示名・sourceを検証し、発行済sourceとgroup snapshotからbinding候補を作る。配布版の表示名の安全性、project・version照合とbinding作成経路の証拠が必要。
- 報告（未検証）: 13 | 保留 | 旧:src/control-server/task-assignment/task-group-production-factory.ts:68,80,110,466 | 配布:crates/awop-control-plane/src/browser_dashboard.rs:480、claim_reservation.rs | 旧はplan・contract・group snapshotと表示sourceを使うproduction factoryを構成する。配布版のgroup生成入口と不一致・失敗時のtransaction副作用を特定する必要がある。
- 報告（未検証）: 14 | 保留 | 旧:src/control-server/task-assignment/task-group/child-task-receipt-transaction.ts:183,426,699 | 配布:crates/awop-control-plane/src/claim_reservation.rs:390、browser_task_receipt.rs | 旧はgroup replay preflightと子ごとのeligibilityを含むreceipt transactionを提供する。配布版の複数子の受理、部分拒否、再実行・競合時の永続副作用を照合する必要がある。
- 報告（未検証）: 15 | 保留 | 旧:src/control-server/task-assignment/task-state-contract.ts:6,19,69,115 | 配布:crates/awop-control-plane/src/task_state_store.rs:68、runner_task_events.rs:149 | 旧はdisplay state・internal stageの列挙と未知フィールドを拒否するprocess parserを提供する。配布版には状態遷移と履歴保存があるが、全列挙値と入力検証の対応を確認する必要がある。

## Follow-up

- 各候補関数の本文と通常起動からの呼出元を追い、旧版の全分岐、旧データ、競合・失敗時の副作用を固定SHA間で照合する。
