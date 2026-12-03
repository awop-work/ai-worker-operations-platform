# AWOP-04-13-C10 待機中の Task に対する統合確認結果の受付

- Worker: `coordinator`
- Attempt: 手動記録
- Outcome: `completed`
- Execution Repository: `control-plane`
- Updated At: 2026-11-27T09:19:55Z

## 実行結果

Task が `WAITING` でも、Execution が `RUNNING` で有効な Lease があり、発行済みの統合確認指示に一致する結果は `/api/runner/v1/messages` で受理する。指示、Runner Session、Repository、復元世代、検証 Snapshot の照合は既存処理を使う。[対象 Ticket](../../../../04-workflow/tickets/AWOP-04-13-C10-review-integration-observation.md) [Workflow 要件 §7.9](../../../../../requirements/04-workflow.md)

## 変更Path

- `crates/awop-control-plane/src/runner_task_liveness.rs`
- `crates/awop-control-plane/src/runner_finalizer_automatic_test.rs`

## 検証

- 固定旧版 `26d945574c212d03804845a25b5774eaf7e9a23f` の `src/control-server/runner-transport/task-transport.ts` の受付条件に照合した。
- 隔離 PostgreSQL と認証付き HTTP 試験で、修正前は正当な結果が 409 になることを再現。修正後は初回と再送が 204 になり、保存済み結果は1件。Lease 解放済みと Execution の `WAITING` は 409 になった。同じ試験は追加3回も通過した。
- 固定依存での通常の Rust テスト143件、Clippy、整形、差分検査が通過した。

## Findings

Task の表示状態と Execution の実行状態を別々に照合する必要がある。統合確認結果は、停止通知に使う解放済み Lease の再送条件から外した。

## Follow-up

実 Runner・Web を使う結合確認は G1 で実施する。
