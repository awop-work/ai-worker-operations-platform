# Task割当、取消、初期解析の分離

- 担当はCoordinator。実行リポジトリは `control-plane`。結果は `partial`。

## 実行結果

Task割当、Remote Cancel、初期解析、契約案を担当Crateに移した。

## 検証

Cargo検証と、割当、取消、初期解析などの既存テスト5件が通過した。

[分離計画と実施結果](../../../../docs/superpowers/plans/2026-12-09-control-plane-crate-separation.md)
