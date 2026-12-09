# AWOP-06-06 別Projectの待機状態とタスク受領

- Task: AWOP-06-06
- Worker: Coordinator
- Attempt: G2の旧Critical DB試験との照合
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-08T08:33:07Z

## 実行結果

`4bf524c` を基準とするローカル候補で、認証付きタスク受領に別Projectの待機状態を適用する回帰試験を追加した。停止確認が不足している場合と、停止済みで再開可能になった場合は同じAssigneeの受領を拒否した。別のAssigneeは自身のタスクを受領でき、他者の回答を待つ間は同じAssigneeも別タスクを受領できた。拒否時はClaim、Lease、Reservation、Execution、Outboxを保持した。

## 変更Path

- `crates/awop-control-plane/src/runner_task_receipt.rs`
- `.github/workflows/ci.yml`

## 検証

- 新規の `waiting_assignee_fence_applies_across_projects_at_receipt` が隔離PostgreSQLで1件成功。CI候補と同様に移行済みDBから専用DBを作成した。
- `cargo +stable fmt --all -- --check`、`cargo +stable clippy --workspace --tests --locked --offline -- -D warnings`、変更したCIステップの `bash -n` が成功。

## Findings

- 要件06 §9.4と旧 `tests/integration/awop-06-06-waiting-lease-release.test.ts` のProject間受領制限に対応する。旧スケジューラが2回の選択をどう配分するかは別の検査で、今回の対象に含めていない。

## Follow-up

- GitHub CIへの接続はローカル候補。残る旧試験の各条件とRustの対応を照合した後、変更をまとめて反映する。
