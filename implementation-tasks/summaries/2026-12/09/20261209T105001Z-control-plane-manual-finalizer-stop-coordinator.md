# 手動FinalizerとTask停止結果の分離

- 担当はCoordinator。実行リポジトリは `control-plane`。結果は `partial`。

## 実行結果

手動FinalizerとTask停止結果をWorkflowが扱うようにした。

## 検証

専用PostgreSQLで既存の手動Finalizer・復旧、停止・取消・結果受付、Browser・RunnerのHTTPテストが通過した。

[分離計画と実施結果](../../../../docs/superpowers/plans/2026-12-09-control-plane-crate-separation.md)
