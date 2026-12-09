# Runner Bindingと初期解析の分離

- 担当はCoordinator。実行リポジトリは `control-plane`。結果は `partial`。

## 実行結果

Runner Bindingと初期解析を担当する境界を整理した。

## 検証

専用PostgreSQLで、Bindingの登録失敗時の取り消し、Runner失効、初期解析、Map公開など既存テスト6件が通過した。

[分離計画と実施結果](../../../../docs/superpowers/plans/2026-12-09-control-plane-crate-separation.md)
