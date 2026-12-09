# AWOP-10-04-C0 復元後の旧タスク結果の扱い

- Worker: `coordinator`
- Attempt: 手動記録 `g2-f9c1ecf-regression-batch-v16`
- Outcome: `completed`
- Execution Repository: `control-plane`
- Updated At: 2026-12-08T11:38:13Z

## 実行結果

通常タスクで結果を一度保存した後、実DBで復元確定処理を実行した。新しい世代でTaskは待機に移り、Leaseは解放、旧命令は失効し、保存済み結果は保持された。旧セッションから同じ結果を再送すると拒否され、結果、命令、Lease、Taskの行は変化しなかった。

## 変更Path

- `crates/awop-control-plane/src/runner_safety_ingress_test.rs`

## 検証

- `ordinary_results_and_git_reports_are_durable_and_not_redelivered` は専用PostgreSQLで1件成功、失敗・スキップ0件。
- RustフォーマットとPR #183のマージツリー `ce546746` へのパッチ適用検査が成功。

## Findings

- 既存の正式なRunner HTTP入口と復元確定処理を通した。外部のバックアップ取得や復元はこの試験の範囲外。
- 旧ゲートの他条件として、世代更新トランザクション内外の可視性と、世代行の追加時にDB制約違反が発生した場合の巻き戻しには個別の照合が残る。 [先行レビュー](../../../2026-12/08/20261208T110820Z-review-g2-legacy-restore-generation-gate-f9c1ecf-slot-1-attempt-01.md)

## Follow-up

- 既存のDBロールバック試験で旧ゲートの残条件に必要な保証を確認する。
