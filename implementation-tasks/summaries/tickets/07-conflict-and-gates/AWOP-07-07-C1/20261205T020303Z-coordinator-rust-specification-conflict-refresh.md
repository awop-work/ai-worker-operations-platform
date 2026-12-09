# AWOP-07-07-C1 Rust版の同一仕様競合Gateの再評価

- Worker: `coordinator`
- Attempt: 手動記録
- Outcome: `completed`
- Execution Repository: `control-plane`
- Updated At: 2026-12-05T02:03:03Z

## 実行結果

認可済みRunnerから同じTaskと競合対象に対する新しいReviewを受け取ると、同じOPEN Gateの版を更新する。承認者、差し戻し要件と履歴を保持する。Workerが作成した回帰試験を現行のデータ制約とReview契約に合わせ、隔離PostgreSQLで動作を確認した。

## 変更Path

- `crates/awop-control-plane/src/request_specification_conflict_gate.rs`
- `crates/awop-control-plane/src/request_specification_intent_question.rs`

## 検証

- `cargo test --locked --offline -j 2 -p awop-control-plane --lib specification_conflict_refresh_preserves_open_gate -- --ignored --test-threads=1` が成功。80件の移行を適用した専用DBのロールバック付き試験で実行した。
- 同じビルドでGate再評価と一時停止中Runnerの既存仕様レビューの統合試験2件、仕様レビュー保存とダイジェストの単体試験3件が成功。
- `rustfmt --check` と `git diff --check` が成功。

## Findings

- `control-plane@3dc0c73` の差分で、Gate IDと担当者、差し戻し要件・履歴を保持して版が1つ進むことを確認した。完全一致の再送は `DUPLICATE` となり、行の版は変わらない。
- 古い発行順のReviewは競合として拒否され、ロールバック後に保存行が残らない。無関係な終了済みGateは同じTaskにあっても変更されない。
- [Workerの回帰試験作成報告](20261205T015953Z-slot-2-attempt-03.md) は、入力契約の不一致が残った状態での報告。実DBでの受け入れは、その後に修正した試験の結果に基づく。

## Follow-up

- 別Executionへの判断再送と配布版の受け入れは別途確認する。
