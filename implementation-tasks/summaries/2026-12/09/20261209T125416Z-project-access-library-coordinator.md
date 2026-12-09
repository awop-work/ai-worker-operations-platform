# Project Accessの独立リポジトリ化

- 担当はCoordinator。実行リポジトリは `control-plane`。結果は `completed`。

## 実行結果

Project Accessを先に独立ライブラリへ移し、Control Planeから固定版を使うようにした。

## 検証

単独CIで4件の単体テストとビルドが通過した。固定版を使うControl PlaneではTask受領2件とBrowser結合8件が通過した。

[分離計画と実施結果](../../../../docs/superpowers/plans/2026-12-09-control-plane-crate-separation.md)
