# AWOP-10-02-C0 Runner の再送修正を含む Linux 配布候補

- Worker: `coordinator`
- Attempt: 手動記録
- Outcome: `completed`
- Execution Repository: `control-plane`、`spec`
- Updated At: 2026-11-27T08:01:48Z

## 実行結果

会話結果の再送修正を含む作業ツリーを固定依存からビルドした。Linux amd64 配布候補の SHA-256 は `dcf3cd70fbcf11f9af94d25747a253307d48cbc8f6d6c0882d8225bdf582e18d`。成果物は共通基盤のランタイムに保存した。[対象 Ticket](../../../../10-deployment-and-quality/tickets/AWOP-10-02-C0-deploy-sequence-contract.md) [再送修正](../../09-interface-and-artifacts/AWOP-09-21-C14/20261127T075844Z-coordinator-rust-plan-replay-identity.md)

## 検証

- Linux amd64 の `cargo test --test browser_auth_http --release --locked --offline -- --ignored --test-threads=1` が通過した。合成 PostgreSQL 上で会話結果の2入口、Workflow 結果の受付と再送、Runner 認可、Lease、Request と契約の通し試験を実行した。
- `cargo build --workspace --release --locked --offline` と2回分のアーカイブのバイト照合が通過した。中央の配布検査と保存後の SHA-256 検査を実行した。
- 配布候補に同梱された `awop-db` で新しい PostgreSQL 16 に migration 79件を適用した。配布バイナリから起動し、Health、Runner API 4入口の入力エラー、正常停止を確認した。

## Findings

- 配布物の操作一覧は実装済み93件、部分対応4件。実 Runner・Web、ホスト型 CI、VPS を使う受入は今回のローカル検証に含めていない。
