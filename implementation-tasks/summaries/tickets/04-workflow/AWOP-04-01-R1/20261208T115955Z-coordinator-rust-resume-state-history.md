# AWOP-04-01-R1 再開時の待機情報と履歴

- Worker: `coordinator`
- Attempt: 手動記録 `g2-f9c1ecf-regression-batch-v18`
- Outcome: `completed`
- Execution Repository: `control-plane`
- Updated At: 2026-12-08T11:59:55Z

## 実行結果

競合の確認前と直前Executionを誤った再開要求では、保存済みのTask、状態履歴、工程履歴が変わらなかった。正しい再開だけが待機情報を消し、新しいExecutionに対応する `WAITING` から `IN_PROGRESS` への履歴を1件保存した。同一要求の再送と異なる入力の拒否で、行と履歴は増えなかった。

## 変更Path

- `crates/awop-control-plane/src/runner_task_checkpoint_store.rs`

## 検証

- 認証済みHTTPを使う既存の `checkpoint_store_db_preserves_exact_replay_and_rejects_conflicts` を専用PostgreSQLで実行し、1件成功、失敗・スキップ0件。
- 基準tree `ce546746` へのパッチ適用検査が成功。

## Findings

- 今回確認した境界は、保存済みの待機状態からの明示再開。タスク受領から待機状態を作る条件は、別の先行試験と照合する。 [旧ゲートの比較記録](../../../2026-12/08/20261208T115333Z-review-g2-waiting-and-fair-admission-v17-slot-1-attempt-01.md)

## Follow-up

- 統合候補の必須CIで追加したアサーションの実行を確認する。
