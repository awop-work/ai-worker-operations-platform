# 最後のQueue枠を取れなかった場合の再試行時刻

- Task: AWOP-06-09-R2
- Worker: coordinator
- Attempt: 手動記録 `g2-f9c1ecf-regression-batch-v26`
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-08T16:07:30Z

## 実行結果

初期Task PlanのQueue投入で上限に達したとき、既存のHTTP 503の応答にAdmissionの理由コードと再試行可能時刻を返すようにした。

## 変更Path

- `crates/awop-control-plane/src/request_initial_plan_store.rs`
- `crates/awop-control-plane/src/runner_conversation_claim.rs`
- `crates/awop-control-plane/tests/browser_auth_http.rs`

## 検証

- `authenticated_initial_plan_last_slot_wait` を隔離PostgreSQLで実行した。別Projectが最後の枠を確定すると、受理されなかった側のPlan・Group・Task・Impact・Conflict判断・Queue・Resultは各0件。応答の再試行時刻は設定された100 msに対応した。別Projectがロールバックした場合は保存が1回成立し、同じ結果の再送で行数が増えなかった。試験1件成功、失敗・スキップ0件。RustのテストビルドとClippyが成功。

## Findings

- 旧CLIの個別受領応答は理由コードを返す。RustのWeb受領にはすでに `retryAt` がある。今回の変更はRunnerから初期Task Planの結果を送る入口の容量拒否に限定した。
- 旧版の通常Schedulerには試験のほかにDB計測ヘルパーからの呼出しがある。固定した旧版と現行Rustで、通常サービスからの呼出しは確認できていない。 [公平性とWAITINGの照合](../../../2026-12/08/20261208T155558Z-review-g2-fair-and-waiting-production-boundary-v24-slot-2-attempt-01.md)

## Follow-up

- 公平順序とWAITING中の担当者の選択、明示されたTaskの受領との役割、同時処理のロールバック・復旧を照合するまで、公平入場とWAITING Leaseの旧DB試験を残す。
