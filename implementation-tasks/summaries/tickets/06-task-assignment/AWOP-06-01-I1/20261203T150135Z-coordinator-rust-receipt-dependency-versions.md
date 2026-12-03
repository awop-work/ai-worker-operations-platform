# AWOP-06-01-I1 タスク受領時の依存バージョン照合

- Worker: Coordinator
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-03T15:01:35Z

## 実行結果

Runnerの明示受領で、全依存タスクの完了状態に加え、旧版が判定していた依存バージョンの一致をSQLで照合する。同一版の前提を満たさない場合は `TASK_NOT_RECEIVABLE` を返す。既存のSession、本人・Project権限、割当、キュー先頭、世代、再送の判定は同じ経路を使う。

## 変更Path

- `crates/awop-control-plane/src/runner_task_receipt.rs`

## 検証

- Control Plane `3dc0c73` の作業ツリーで対象をオフラインコンパイルした。
- 既存PostgreSQL上の隔離DBに80件のMigrationを適用して照合した。受領から呼ばれる同じeligibility関数を実行し、依存なし、単一依存、同じバージョンの複数依存が通り、異なるバージョンの複数依存が `TASK_NOT_RECEIVABLE` となることを確認した。1件成功、失敗0。試験専用DBは終了後に整理した。

## Follow-up

- HTTPから受領判定を通し、拒否時にClaim、Execution、Lease、STARTが保存されず、成功対照で一度だけ保存されることを確認する。
