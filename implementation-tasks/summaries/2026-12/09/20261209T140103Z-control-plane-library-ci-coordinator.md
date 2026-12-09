# ライブラリ単独CIとControl Planeの結合CIを分離

- 担当はCoordinator。実行リポジトリは `control-plane`。結果は `completed`。

## 実行結果

3ライブラリの単独CIを検証し、その固定版をControl Planeへ反映した。

## 検証

固定版を組み合わせたControl PlaneのCIでHTTP契約、専用PostgreSQL、Runnerのデモ回帰、配布ビルドが通過した。

[分離計画と実施結果](../../../../docs/superpowers/plans/2026-12-09-control-plane-crate-separation.md)
