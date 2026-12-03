# Web と CLI の受領で Admission 上限を確認

- Worker: `coordinator`
- Attempt: 手動記録
- Outcome: `completed`
- Execution Repository: `control-plane`
- Updated At: 2026-11-26T12:25:03Z

## 実行結果

測定済みの Queue ポリシーを設定した場合、Web 自己受領と Runner CLI の新規受領は Claim、Lease、Change Reservation、Execution、Outbox の上限を Project とサービス単位で確認する。確認と書き込みは同じ Serializable トランザクションで行い、旧版と同じ現行 Restore Generation 行で受領を直列化する。Web は拒否理由と再試行時刻を返し、CLI は固定契約の `QUEUE_FULL` を返す。ポリシー未設定の既存入口では Runner Worker 枠を確認する。

## 変更Path

- `crates/awop-control-plane/src/assignment.rs`、`claim_reservation.rs`、`main.rs`
- `crates/awop-control-plane/src/browser{,_assignment,_assignment_change,_task_receipt}.rs`、`runner_task_receipt.rs`
- `README.md`

## 検証

- 隔離 PostgreSQL で許可、Project Lease 上限、サービス Outbox 上限、再試行時刻、別トランザクションからの排他を確認した。Rust の fmt と全 Target の Clippy が成功した。
- 旧版の根拠は `src/control-server/task-assignment/claim-reservation/claim-reservation-admission.ts`、`src/control-server/task-assignment/web-self-task-receipt.ts`、`src/control-server/task-assignment/cli-task-receipt-production.ts`（基準 Commit `26d945574c212d03804845a25b5774eaf7e9a23f`）。

## Findings

Viewer 受領は固定ロール要件により変更不要と判断した。[先行の Claim 比較](../../../2026-11/26/20261126T114745Z-cp-parity-claim-local-slot-2-attempt-01.md) は別の入口の照合が残っていたため差戻した。

## Follow-up

この記録は受領上限と排他のローカル確認を扱う。Web と実 Runner を組み合わせた確認は G1 の対象。
