# 内部Crateへの業務処理の移管

- 担当はCoordinator。実行リポジトリは `control-plane`。結果は `partial`。

## 実行結果

計画の手順2〜4を進め、3Crateが提供するAPIを通じて本体が業務処理を実行する経路を増やした。

## 検証

workspaceのCargo検証と3Crateの単体テストが通過した。

[分離計画と実施結果](../../../../docs/superpowers/plans/2026-12-09-control-plane-crate-separation.md)
