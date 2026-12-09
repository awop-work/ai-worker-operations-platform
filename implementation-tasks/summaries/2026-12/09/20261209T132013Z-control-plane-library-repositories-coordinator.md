# Repository MapとWorkflowの独立リポジトリ化

- 担当はCoordinator。実行リポジトリは `control-plane`。結果は `completed`。

## 実行結果

Repository MapとWorkflowを独立ライブラリへ移し、Control Planeは3ライブラリの固定版を使うようにした。

## 検証

Repository Mapの9件とWorkflowの68件の単体テスト、本体のCargo検証、固定版の解決とスナップショットを確認した。

[分離計画と実施結果](../../../../docs/superpowers/plans/2026-12-09-control-plane-crate-separation.md)
