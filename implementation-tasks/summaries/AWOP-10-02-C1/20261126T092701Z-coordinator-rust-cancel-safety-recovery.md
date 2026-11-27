# AWOP-10-02-C1 Rust Control Plane の取消キュー復旧

- Worker: `coordinator`
- Attempt: 手動記録
- Outcome: `partial`
- Execution Repository: `control-plane`
- Updated At: 2026-11-26T09:27:01Z

## 実行結果

既存の Safety Outbox に保存された取消操作から、旧版と同じ識別子とダイジェストで Runner の STOP 指示を復旧する。待機中の取消行、現行の復元世代、対象 Task と最新 Execution、解放済み Claim・Lease、接続中の Runner Session を照合する。STOP 指示と取消行の処理済み記録を一つのトランザクションに保存する。

## 変更Path

- `crates/awop-control-plane/src/{cancel_safety_outbox,lib,main,safety_outbox}.rs`
- `README.md`

## 検証

- 隔離 PostgreSQL に旧形式のキュー行を作成し、接続終了中は `PENDING` のまま、再起動後は同じ操作に対して STOP が1件だけ保存されることを確認した。再実行で保存時刻と件数が変わらなかった。
- `cargo fmt --all`、`cargo clippy --workspace --locked --offline --all-targets -- -D warnings`、`cargo test --workspace --locked --offline` が成功した。

## Findings

- 旧版の `src/control-server/task-assignment/{cancel-state-machine,queue/queue-repository,queue/queue-safety-persistence}.ts` を確認した。接続が閉じている行は保留し、接続中の別の取消操作を妨げないよう取得対象から外す。

## Follow-up

- 旧接続で実行された作業が、別の Session で再接続した場合の取消再開は対象別の受入が必要。実 Runner が STOP を実行する統合検証は未実施。
