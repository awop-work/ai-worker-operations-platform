# AWOP-04-13-C4 初期計画のキュー競合を再現

- Worker: coordinator
- Attempt: 手動記録
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-05T03:14:00Z

## 実行結果

既存の隔離PostgreSQLで、キュー容量を読む前の行ロックの競合を再現した。2接続が認証時と同じ共有ロックを保持すると、更新ロックへの即時切替は拒否され、待機する切替も指定時間内に完了しなかった。競合する取引を終了したあと、新しい取引で更新ロックを取得できた。

## 変更Path

- なし

## 検証

- 同じ隔離DBの2接続で、共有ロック、即時の更新ロックの拒否、更新ロックの待機失敗、取引終了後の取得を確認した。両取引をロールバックした。
- `stores_initial_graph_queue_and_conflict_in_one_transaction` を `cargo test --locked --offline -j 2 -p awop-control-plane --lib` の実DB対象として実行し、1件が成功。
- Workerの試行ではDBの接続設定がなく、0件実行だった。上の1件はCoordinatorが同じ隔離DBで実行した。

## Findings

- [AWOP-04-13-C4](../../../../04-workflow/tickets/AWOP-04-13-C4-initial-plan-workflow-admission.md) の投入経路で、現行の認証は `runner_session.rs` で復元世代を共有ロックする。
- `request_initial_plan_store.rs` の `FOR UPDATE NOWAIT` が返す競合は、`runner_conversation_claim.rs` で再試行に分類される。通常の配送は新しい取引で10 ms後、さらに30 ms後に再試行する。旧版の容量確認では、先行取引の終了を待ってから判定していた。

## Follow-up

- 先行取引がキューの最後の枠を確定した場合と、取消して枠が空いた場合を確認する。認証済み取引を保持したままロック切替を待つ方式では、今回再現した競合を解消できない。
