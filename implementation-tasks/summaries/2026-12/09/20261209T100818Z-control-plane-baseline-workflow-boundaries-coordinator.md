# Project設定、Baseline公開、Workflow結果の分離

- 担当はCoordinator。実行リポジトリは `control-plane`。結果は `partial`。

## 実行結果

Project設定、Baseline公開、Workflowの実行結果を、それぞれの業務Crateが扱うようにした。

## 検証

Cargo検証と、専用PostgreSQLを使う既存テスト7件が通過した。

[分離計画と実施結果](../../../../docs/superpowers/plans/2026-12-09-control-plane-crate-separation.md)
