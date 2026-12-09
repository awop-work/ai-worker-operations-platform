# Map公開とRunnerの読み取りの責務を整理

- 担当はCoordinator。実行リポジトリは `control-plane`。結果は `partial`。

## 実行結果

Mapの公開と参照、Runner向けの読み取り、Projectに関わる更新の責務を整理した。

## 検証

3Crateの単体テストと、専用PostgreSQLを使う既存テスト7件が通過した。

[分離計画と実施結果](../../../../docs/superpowers/plans/2026-12-09-control-plane-crate-separation.md)
