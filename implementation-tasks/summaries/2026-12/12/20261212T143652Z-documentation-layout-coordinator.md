# 基本設計書と第1リリースの参照先の整理

- Worker `coordinator`
- Attempt 手動記録（20261212T143652Z）
- Outcome `completed`（文書の配置と案内）
- Execution Repository `spec`
- Updated At 2026-12-12T14:36:52Z

## 実行結果

基本設計書の3形式をリポジトリ直下の `basic-design/` にまとめた。ほかの設計・開発資料は従来の場所に残し、文書一覧から設計の根拠、開発・運用手順、過去の検討記録を区別して開けるようにした。

## 変更Path

- [トップページ](../../../../README.md)と[ドキュメント一覧](../../../../README.md#ドキュメント一覧)
- [基本設計書の目次と各章](../../../../basic-design/README.md)・[HTML版](../../../../basic-design/awop-basic-design-release-2.html)・[PDF版](../../../../basic-design/awop-basic-design-release-2.pdf)
- 第1リリースの[要件10](../../../../requirements/versions/v1/requirements/10-deployment-and-quality.md)と[要件13](../../../../requirements/versions/v1/requirements/13-decisions.md)。[Rust移行記録](../../../../research/migrations/rust/compatibility-matrix.md)と[引き渡し記録](../../../../archive/handoffs/task-workflow-phase1-delivery-20261009.md)を直接参照し、中継用の `requirements/versions/v1/docs/` を作業ツリー外に退避した。

## 検証

- README、基本設計書、要件と旧版、追跡表など50ファイルの内部リンク1,194件を照合し、参照先と見出しの不一致なし。
- 第1リリースの文書15件と図12件を保存元の `df8489c1` と比較し、リンク先3か所以外の一致を確認。基本設計書のMarkdown本文とHTML・PDFの内容は移動前と同じ。
- `git diff --check`、`git diff --cached --check`、新規文書の空白検査を実施。GitHubへの接続、コミット、PR作成なし。

## Findings

[初版の作業記録](./20261212T140935Z-phase-2-basic-design-coordinator.md)と[2部構成の作業記録](./20261212T142843Z-basic-design-two-parts-coordinator.md)は当時の配置のまま保全した。両記録から移動後のファイルを探す場合は、本記録の変更Pathを参照する。

## Follow-up

なし。
