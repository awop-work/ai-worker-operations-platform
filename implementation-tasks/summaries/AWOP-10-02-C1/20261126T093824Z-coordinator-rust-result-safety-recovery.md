# AWOP-10-02-C1 Rust Control Plane の結果キュー復旧

- Worker: `coordinator`
- Attempt: 手動記録
- Outcome: `partial`
- Execution Repository: `control-plane`
- Updated At: 2026-11-26T09:38:24Z

## 実行結果

旧 Safety Outbox に保存済みの実行結果を、元の指示、結果、Session、復元世代に照合して処理済みに進める。待機中の停止結果では停止の証跡と最新 Lease の識別子・版を確認し、Lease 解放とキューの受領確定を同じトランザクションで保存する。

## 変更Path

- `crates/awop-control-plane/src/{main,runner_result_safety,runner_session,runner_task_liveness,runner_task_stop_results,safety_outbox}.rs`
- `README.md`

## 検証

- 隔離 PostgreSQL で、古い Lease 版の停止結果では Lease とキューの状態が変わらず、正しい版では Lease のみ一度解放された。Task は待機状態、Claim は有効、変更予約は保持された。最終差分を独立した複製DBでも確認した。
- `cargo fmt --all` と `cargo clippy --workspace --locked --offline --all-targets -- -D warnings` が成功した。

## Findings

- 旧版の `src/control-server/task-assignment/queue/{queue-repository,waiting-lease-release}.ts` と `src/control-server/runner-transport/task-transport.ts` を照合した。判定済みの操作を再検証して継続するため、実行結果の内容を別の Execution に適用しない。

## Follow-up

- チェックポイントを含む旧停止結果の復旧と実 Runner からの再開を、同じ環境でつないで確認する。
