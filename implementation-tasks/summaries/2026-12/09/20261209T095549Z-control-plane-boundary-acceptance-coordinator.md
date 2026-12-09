# 内部Crateの境界とTask受領

- 担当はCoordinator。実行リポジトリは `control-plane`。結果は `partial`。

## 実行結果

BrowserとRunnerからのTask受領をWorkflowの責務として整理した。

## 検証

3Crateの単体テストに加え、専用PostgreSQLでTask受領の結合テスト2件と、Baseline・Task更新の一括確定を確認した。

[分離計画と実施結果](../../../../docs/superpowers/plans/2026-12-09-control-plane-crate-separation.md)
