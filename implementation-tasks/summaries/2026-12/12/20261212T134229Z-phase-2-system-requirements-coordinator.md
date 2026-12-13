# 第2リリースの機能別要件

- Worker `coordinator`
- Attempt 手動記録（20261212T134229Z）
- Outcome `completed`（要件の文書化）
- Execution Repository `spec`
- Updated At 2026-12-12T13:42:29Z

## 実行結果

[第2フェーズのドラフト](../../../../archive/requirements/requirements-phase-2-draft.md)と第2リリースで決定した動作を機能別の本文、図、受け入れシナリオに整理した。[目次](../../../../requirements/README.md#機能から探す)から機能と受け入れ例を直接参照できる。方式や数値の判断が残る項目は文書13、将来の候補は文書14で扱う。

## 変更Path

- `requirements/versions/v1/` に[第1リリースの目次](../../../../requirements/versions/v1/requirements-draft.md)、文書01〜14、実行構成、図、関連資料への参照を保存した。
- `requirements/` の文書01〜14、`coordinator-worker-architecture.md` と `diagrams/` を整備した。[15 顧客Projectの改善提案](../../../../requirements/15-improvement-proposals.md)と[16 AWOPへの報告と運営側の改善](../../../../requirements/16-awop-feedback.md)を追加し、第2リリースの要件を[17](../../../../requirements/17-second-release.md)に配置した。
- `requirements-draft.md` と `requirements-phase-2-draft.md` の参照先を整えた。[要件IDの追跡表](../../../13-decisions/TRACEABILITY.md#第2リリースの要件id)に第2リリースの要件IDと確認先を登録した。

## 検証

- 編集前の本文と図27件を `df8489c1` と照合し、全件一致した。現行版の文書番号01〜17、受け入れシナリオAC-01〜38の連番、要件ID63件の一意性と登録先を確認した。
- 目次、ドラフト、現行版、旧版、追跡表の39ファイルで内部リンク935件を検査し、見出し等750件を含めて参照先を確認した。Mermaidの変更分11図を再生成し、現行版14図と旧版12図は `xmllint --nonet --noout` に合格した。
- `git diff --check` と `git diff --cached --check` は合格。未追跡の要件文書と図も空白、競合記号、Markdownの末尾を確認した。
- `awop-ops` の `check-decision-mapping`、`check-open-decisions`、`check-traceability` は不合格。実装、実環境での動作試験、外部サービス接続、Commit、PR作成は行っていない。

## Findings

決定事項の検査では、作業前からのA-25、B-09などの指摘が残った。追跡検査では既存の指摘に加え、P0章の対象数と、REQ-15-23・REQ-16-24の実装およびテストへの対応が未登録と判定された。第2リリース用の実装・テストチケットは作成していない。過去のSummaryには作業当時のファイル名が残る。

## Follow-up

第2リリースをチケット化する際は、要件IDと実装・テストの対応を登録し、リリース別の追跡範囲を確認する。未決の詳細は[22章](../../../../requirements/13-decisions.md#22-設計と公開の前に確認する事項)で参照できる。
