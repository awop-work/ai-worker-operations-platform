# AWOP-06-06 Rust 版の安全停止受付と Lease 解放

- Worker: `coordinator`
- Attempt: 手動記録
- Outcome: `completed`
- Execution Repository: `control-plane`
- Updated At: 2026-11-27T05:49:43Z

## 実行結果

Control Plane は待機中の Runner から安全停止を受け付けると、結果とコマンドの受領確認を停止キューと同じトランザクションで保存する。再起動後も Worker が処理を継続し、受理した時点の Lease だけを解放する。取得時刻が同じ Lease が複数ある場合は、受付と Worker が旧版と同じ ID 昇順で対象を選ぶ。CLI から受領して Repository ID が保存されていない場合も、停止結果だけで Lease を解放できる。Checkpoint を伴う場合は保存済みの割当と照合する。[対象 Ticket](../../../../06-task-assignment/tickets/AWOP-06-06.md)

## 変更 Path

- `crates/awop-control-plane/src/runner_result_safety.rs`
- `crates/awop-control-plane/src/runner_task_stop_results.rs`
- `crates/awop-control-plane/src/runner_task_liveness.rs`
- `crates/awop-control-plane/src/runner_task_plain_result.rs`
- `.github/workflows/ci.yml`
- `.github/CI.md`

## 検証

- 隔離 PostgreSQL で旧実装が受付時に Lease を解放することを再現した。修正後は Worker 処理までの保持、再送時のキュー一意性、再起動後の解放、Claim と変更予約の維持、異なる内容の再送拒否、新しい Lease 版の保持を確認した。
- 空の PostgreSQL に既存79本のマイグレーションを適用し、Browser API の回帰を実行した。その DB の複製から安全停止の回帰を再現した。CI 定義へ同じ手順を追加し、YAML と Bash の構文を確認した。
- ローカルのキャッシュ済み依存を使う検証で、単体139件、隔離 PostgreSQL 18件、HTTP 契約3件、Browser API の PostgreSQL 回帰1件が成功した。固定依存による Release ビルドには `rustls 0.23.46` の配布元と同じソースが必要。
