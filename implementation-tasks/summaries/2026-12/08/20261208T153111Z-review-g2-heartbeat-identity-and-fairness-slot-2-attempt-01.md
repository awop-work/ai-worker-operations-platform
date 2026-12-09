# review-g2-heartbeat-identity-and-fairness 実行Summary

- Task: review-g2-heartbeat-identity-and-fairness
- Worker: slot-2
- Attempt: b1873278-a1c9-4f1c-a399-1800c835f939
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-08T15:31:11.378Z

## 実行結果

旧テストが検証する固定操作IDは内部Queueの性質であり、Rustの通常HTTP経路では使用されていません。通常のHeartbeat更新を製品入口で検証する必要があります。旧実装の呼び出し元は指定されたread scope外のため、Summaryによる間接確認に留まります。

## 変更Path

- なし

## 検証

- 指定範囲のソース、テスト、要件、Summary、候補パッチを静的に照合: 読み取りのみ。契約に従いテストや実装は実行していません。

## Findings

- 報告（未検証）: 観測: tests/integration/awop-06-09-r4-safety-product-paths.test.ts:524 は異なるwire操作IDで2回enqueueし、内部操作IDが同一のまま両versionをdispatchでき、Session versionが2になることを確認する。HTTP入口を通るテストではない。
- 報告（未検証）: 観測: crates/awop-control-plane/src/runner_session.rs:235 から到達する runner_task_liveness.rs:105、:157、:291 は、認証とpayload digest検証後、専用liveness poolのtransaction内でSessionを直接更新する。時刻が前回より新しい場合にversionを増やし、wire操作IDによる重複排除は行わない。main.rs:164、:250 は通常構成にSafetyPoolsを接続する。
- 報告（未検証）: 観測: crates/awop-control-plane/src/liveness.rs:18 のSession IDと世代から作る固定ID、およびrecord/recoverは、指定Rust範囲では tests/liveness_database.rs:9 からのみ呼ばれる。このテストの固定IDと並行version更新の成功は、通常HTTP入口の動作を証明しない。runner_result_safety.rs:516 の実入口テストはHeartbeatの204を確認するが、Sessionの更新値や2回目の挙動を確認しない。
- 報告（未検証）: 観測: requirements/13-decisions.md:145 と requirements/10-deployment-and-quality.md:116 は、永続受付後のLiveness Worker分離を明記する。requirements/05-local-runner.md:90、:94 は予約容量または分離Queueと定期Heartbeatを要求する。直接更新は旧内部IDの再現を不要にし得る一方、Worker分離の明文要件との関係は未確定であり、内部IDの差だけを仕様違反とも、全要件を満たすとも判定できない。
- 報告（未検証）: 間接証拠: implementation-tasks/summaries/2026-11/30/20261130T152703Z-parity-safety-heartbeat-consumers-slot-1-attempt-01.md は、旧通常HTTPも直接更新し、旧Heartbeat workerのhandlerはno-op、処理済みversionの管理はプロセス内だったと報告する。旧実装そのものは今回のread scopeに含まれず、独立に確認できていない。
- 報告（未検証）: 提案: 最小の実DB入口検証として、認証済み同一Sessionに異なるwire操作IDのHeartbeatを時刻が進む条件で2回送信し、両方の成功、last_heartbeat_atの前進、versionの進行をDBで確認する。同一wire IDの再送も送り、現在の直接処理が時刻に応じ更新し得ることを明示的に確認する。固定IDを公開上の重複排除仕様として新たに要求しない。
- 報告（未検証）: 提案: 公平性についてはHeartbeatへのProject公平を新たに要求しない。DecisionがProject公平を明記するのはCancel／Resultである。Heartbeatは重い処理による接続枯渇下でも予約liveness容量から処理できることを既存の入口テストとSession更新のDB確認で結び付ける。

## Follow-up

- 旧Queue実装と通常起動からの呼び出し元を直接確認するには、該当する旧control-planeソースへのread scope追加が必要です。
- Heartbeatのno-op snapshot dispatchをRustでも常駐Workerとして保持する必要があるか、明文Decisionと実装方式の関係を要件所有者が確定してください。Workerを復元する場合は、処理済みversionがLIMITを占有して未処理Sessionを飢餓させない条件も検証してください。
