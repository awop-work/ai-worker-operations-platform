# Workflowの書き込み責務を整理

- 担当はCoordinator。実行リポジトリは `control-plane`。結果は `partial`。

## 実行結果

BrowserとRunnerからのWorkflow状態の更新を、担当する業務APIへ移した。

## 検証

統合確認、Remote Cancel、初期Task Plan、仕様レビューなど既存テスト6件が通過した。Browserシナリオは初回に失敗し、新しいDBで再実行すると通過した。初回の原因は未特定。

[分離計画と実施結果](../../../../docs/superpowers/plans/2026-12-09-control-plane-crate-separation.md)
