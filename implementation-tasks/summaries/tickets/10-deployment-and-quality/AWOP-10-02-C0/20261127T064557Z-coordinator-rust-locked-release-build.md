# AWOP-10-02-C0 Control Plane の固定依存とローカル配布検証

- Worker: `coordinator`
- Attempt: 手動記録
- Outcome: `partial`
- Execution Repository: `control-plane`、`spec`
- Updated At: 2026-11-27T06:45:57Z

## 実行結果

Cargo.lock に記載されたレジストリ依存282件を照合し、`rustls 0.23.46` を含む不足分を補った。固定依存のキャッシュを共通基盤のランタイムに保存し、Protocol はローカルにある固定版 `529b0604741e1a0a2aecc2216fad9d601eb772d6` を使用した。Staging の Rust ビルド定義に、2回生成した配布アーカイブの同一性と SHA-256 の検証を追加した。[対象 Ticket](../../../../10-deployment-and-quality/tickets/AWOP-10-02-C0-deploy-sequence-contract.md)

## 変更Path

- `spec` の `.github/workflows/deploy-staging.yml`

## 検証

- 最終ソースを固定依存で検証し、`cargo test --workspace` 143件、隔離 PostgreSQL の回帰18件、Clippy、整形、差分検査が通過した。中央リポジトリで `npm run test:deployment` 123件と、変更した Workflow の YAML・Bash 構文が通過した。
- 最終修正の前のソースから Linux amd64 アーカイブをオフラインで作成した。同じビルドから2回生成した結果が一致し、中央の配布検査で Linux amd64 ELF と PostgreSQL migration 79件を確認した。

## Findings

- 最終ソースを別マウントでビルドした際、Cargo が古いコンパイル結果を再利用した。2つの実行ファイルのチェックサムが最終修正前と同じであることを検出し、配布候補に採用しなかった。最終修正を含む Linux 再ビルドは開始前に中断された。
- 最終ソースの操作一覧は97件。Runner の会話結果2入口、自動 Finalizer、メッセージの4件には、一部の旧版挙動の照合が残る。

## Follow-up

- 最終ソースの Control Plane を再コンパイルし、生成物とマニフェストを照合する。実 Runner・Web との結合確認、ホスト型 CI、VPS での検証は移植後の工程とする。
