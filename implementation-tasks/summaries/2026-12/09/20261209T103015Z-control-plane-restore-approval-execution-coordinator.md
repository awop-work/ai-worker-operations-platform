# Restore、Request承認、実行結果の責務整理

- 担当はCoordinator。実行リポジトリは `control-plane`。結果は `partial`。

## 実行結果

Restore、Request承認、実行結果の受付を担当する境界を整理した。

## 検証

専用PostgreSQLで、既存のHTTP操作、Runnerの再接続、Restore、結果受付を含む4件のテストが通過した。

[分離計画と実施結果](../../../../docs/superpowers/plans/2026-12-09-control-plane-crate-separation.md)
