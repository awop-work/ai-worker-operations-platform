# AWOP-10-02-C0 実行Summary

- Worker: Coordinator
- Attempt: 配布前マニフェストから実DBの移行計画を取得
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-12-06T18:42:08Z

## 実行結果

Control Planeの稼働版と同じ `7712161` を基準に、`awop-db plan-preflight-local <preflight-manifest.json>` を追加した。配布側が生成するマニフェストの移行名とSHA-256を読み取り、既存の `plan-local` と同じ読み取り専用トランザクションから `version: 1` と適用待ちの一覧を返す。マニフェストが不正な場合は、DB資格情報を読む前に拒否する。

## 変更Path

- `crates/awop-control-plane/src/bin/awop-db.rs`
- `crates/awop-control-plane/src/migrations.rs`

## 検証

- `cargo build --locked --offline -p awop-control-plane --bin awop-db`、対象2ファイルの `rustfmt --check`、`git diff --check` は成功。
- 既存の隔離PostgreSQL試験を再利用し、80件の実移行ファイルを使う `plan-local` と出力、終了コード、エラーを比較。空DB、履歴のない既存DB、連続した適用済み履歴、既知のロールバック、適用済みの飛び番、未知のロールバック、未完了履歴、適用完了の8ケースすべてが一致した。試験用DBとロールは後片付けした。
- 不明な版、異なる対象、空の一覧、移行名の重複、順序違反、不正な名前、不正なSHA-256の7ケースを拒否した。追加前に同じCLI引数を与えると使用方法を表示して終了することも確認した。
- 既存のBookwormイメージとキャッシュを使い、ネットワークを遮断して `cargo build -p awop-control-plane --bin awop-db --release --offline --locked` を実行した。Linux amd64のELFが生成された。SHA-256は `721d2f1ddaf827de278fc12ff46c75737f2faf9ad0ec05a185d9e55fc9bfca44`。

## Findings

- 候補差分のGit blobは `awop-db.rs` が `deeb532`、`migrations.rs` が `c288999`。マニフェスト契約はspecの `tools/awop-ops/src/preflight.rs` を参照した。
- 現時点の試験はローカルのRust CLIと隔離PostgreSQLまで。

## Follow-up

- 配布手順に接続し、同じ対象Commitから作ったLinux amd64のバイナリの転送、内容照合、サービスユーザーでの実行を確認する。その後、Stagingで事前検査と配布の完了を確認する。
