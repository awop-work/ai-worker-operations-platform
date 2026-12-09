# Rust移行後の運用文書の照合

- Worker: `coordinator`
- Attempt: 手動記録
- Outcome: `completed`
- Execution Repository: `spec`
- Updated At: 2026-12-09T06:39:10Z

## 実行結果

中央 `03311bdb`、Control Plane `746520c`、Runner `9493804`、Web `68adf446`、Protocol `5c16a58` を基準に、運用手順と既存コードを照合した。現行の入口に残る旧TypeScript版のDB操作、配布、試験、Runner ZIPの案内を更新した。旧試験の結果は日時のある検証記録として保持した。

## 変更Path

- 中央14文書。主な対象は `README.md`、`deployment/staging/README.md`、`deployment/production/README.md`、`docs/dev/control-plane-recovery.md`、`docs/dev/local-postgresql.md`、`docs/dev/release-operations.md`。
- Control Plane `AGENTS.md`、`README.md`、`docs/dev/demo-project-creation.md`、`docs/dev/migration-recovery.md`、`docs/dev/staging-services.md`。
- Runner `README.md`、`docs/dev/runner-distribution.md`。Web `README.md`。

## 検証

- 4リポジトリの変更対象22文書で `git diff --check` が成功。追加リンク30件、見出し、コマンド、JSON例を静的に照合した。
- 読み取り専用レビュー3件の報告を回収し、修正要否は対象版の実装と差分から判断した。Staging、DB、CIの再実行は文書照合の範囲外。

## Findings

- 中央 `03311bdb` の `make db-test` が生成する3種類のDB資格情報に、Control Plane `746520c` のScope停止試験が要求する `database-scope-stop` は含まれない。文書に対象組み合わせの制約と、専用DBを用意するControl Plane CIを記載した。
- StagingのTLS手順は、削除済みのテンプレートから、利用中のサービスと設定を対象にする手順へ差し替えた。VPS上の設定は再取得していない。

## Follow-up

- 中央のDB試験ランチャーで同じDB契約をすべて実行する場合は、試験ごとの専用DBを用意する実装が必要。
