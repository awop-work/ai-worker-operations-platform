# Runnerの実行イベントとQueue処理の分離

- 担当はCoordinator。実行リポジトリは `control-plane`。結果は `partial`。

## 実行結果

Runnerの実行イベントとQueue処理をWorkflowの責務として整理した。

## 検証

Cargo検証と、専用PostgreSQLを使う既存テスト5件が通過した。リリースバイナリが公開するHTTP操作を分離前と照合した。

[分離計画と実施結果](../../../../docs/superpowers/plans/2026-12-09-control-plane-crate-separation.md)
