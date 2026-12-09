# 独立ライブラリの単独CIを準備

- 担当はCoordinator。実行リポジトリは `control-plane`。結果は `partial`。

## 実行結果

Repository MapとWorkflowの単独CIを用意した。この時点のRepository MapのGitHub Actionsは、依存取得に必要な読み取り認証の設定待ちだった。

## 検証

ローカルでは両ライブラリの整形、Clippy、単体テスト、ビルドが通過した。 [設定後の検証](20261209T140103Z-control-plane-library-ci-coordinator.md)

[分離計画と実施結果](../../../../docs/superpowers/plans/2026-12-09-control-plane-crate-separation.md)
