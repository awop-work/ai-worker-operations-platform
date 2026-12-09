# Finalizer Queueと復旧処理の分離

- 担当はCoordinator。実行リポジトリは `control-plane`。結果は `partial`。

## 実行結果

Finalizer Queueと復旧処理のうち、業務上の判断と更新をWorkflowへ移した。

## 検証

専用PostgreSQLでFinalizerの既存テスト11件と、Browser・RunnerのHTTPテスト各1件が通過した。

[分離計画と実施結果](../../../../docs/superpowers/plans/2026-12-09-control-plane-crate-separation.md)
