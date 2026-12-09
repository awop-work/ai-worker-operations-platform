# Task受領、Finalizer、仕様変更の責務を整理

- 担当はCoordinator。実行リポジトリは `control-plane`。結果は `partial`。

## 実行結果

Task受領、Finalizer、仕様変更に関する本体とWorkflowの呼び出し境界を整理した。

## 検証

同時受領、権限の再確認、Finalizer、仕様レビューなど既存テスト8件が通過した。

[分離計画と実施結果](../../../../docs/superpowers/plans/2026-12-09-control-plane-crate-separation.md)
