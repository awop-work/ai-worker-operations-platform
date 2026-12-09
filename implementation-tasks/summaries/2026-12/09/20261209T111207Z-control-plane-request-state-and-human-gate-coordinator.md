# Requestの状態、Runner会話、Human Gateの分離

- 担当はCoordinator。実行リポジトリは `control-plane`。結果は `partial`。

## 実行結果

Requestの状態変更、Runnerとの会話、Human GateをWorkflowへ移した。

## 検証

専用PostgreSQLの既存テスト5件が通過した。途中の検証で初期解析の受領が失敗し、最終差分での再実行では通過した。初回の原因は未特定。

[分離計画と実施結果](../../../../docs/superpowers/plans/2026-12-09-control-plane-crate-separation.md)
