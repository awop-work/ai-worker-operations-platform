# Control Planeの内部Crate分離を開始

- 担当はCoordinator。実行リポジトリは `control-plane`。結果は `partial`。

## 実行結果

Project Access、Repository Map、Workflowの3つを内部Crateに分け、本体の実行経路から呼べるようにした。

## 検証

Cargoの整形、Clippy、workspaceテスト、配布ビルドと3Crateの単体テストが通過した。

[分離計画と実施結果](../../../../docs/superpowers/plans/2026-12-09-control-plane-crate-separation.md)
