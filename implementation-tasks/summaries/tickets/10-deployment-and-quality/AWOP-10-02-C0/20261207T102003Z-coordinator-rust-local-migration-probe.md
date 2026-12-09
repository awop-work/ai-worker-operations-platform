# AWOP-10-02-C0 実行Summary

- Worker: Coordinator
- Attempt: ローカル配布移行検証からRust版を実行
- Outcome: partial
- Execution Repository: spec
- Updated At: 2026-12-07T10:20:03Z

## 実行結果

`npm run test:deployment:migrations` は、指定コミットにRustのDB CLIがあれば、そのコミットのソースから `awop-db` をオフラインでビルドして使う。旧版コミットの履歴作成・検査には固定Prismaを使う。Rust版を含む試験では、名前と接続先を検査した専用DBに対して、実行者がDB名を入力した後に公開スキーマを再作成する。

## 変更Path

- `tools/awop-ops/src/probe/migration.rs`、`tools/awop-ops/src/probe/mod.rs`。
- `docs/migrations/rust/compatibility-matrix.md`。

## 検証

- `npm run test:deployment:migrations` を専用PostgreSQL 16で実行。旧 `372812c` の51件を保ったまま、配布済みRust `80a6048` の81件へ30件を前進適用した。空DBへの81件適用、旧履歴からの更新、移行の状態検査、最後の初期化がすべて成功した。
- PostgreSQL接続に `localhost` を指定し、Rust CLIと `psql` が同じ専用DBを使うことを確認した。試験後は別照会で公開スキーマのテーブルが0件であることを検証し、今回の試験用コンテナだけを片付けた。
- `tools/awop-ops/cargo test --offline` は28件成功。接続先、既定ポート、資格情報のURLデコード、明示opt-in、業務用DB URLを使わない条件を含む。変更ファイルのRust形式と `git diff --check` も確認した。

## Findings

初回試験では `PGDATABASE` に接続URI全体を渡したため、スキーマ初期化の接続に失敗した。DB名、ホスト、ポート、認証項目を分けて渡すよう修正し、同じ専用DBで再試験に成功した。全構成での自動CIと実VPSへの配布は未実施。

## Follow-up

公開済みRust版から次の候補への移行は、候補コミット確定後に同じ入口で検査する。旧アプリ互換試験の撤去は、対応するRustの配布・CI受入後に行う。
