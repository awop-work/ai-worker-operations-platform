# AWOP-10-02-C0 実行Summary

- Worker: Coordinator
- Attempt: VPS事前検査とRustのマイグレーション判定を比較
- Outcome: completed
- Execution Repository: spec
- Updated At: 2026-12-06T18:31:59Z

## 実行結果

Stagingと本番の事前検査が使うNode.jsの判定と、Control Plane `7712161` の `awop-db plan-local` を同じPostgreSQLの8ケースで比較した。両環境の事前検査は同じ結果だった。Rustの事前検査への移行では、次の3条件を配布工程の前半で拒否できることを確認する。

| DBの状態 | 現行のVPS事前検査 | Rustの移行計画 |
| --- | --- | --- |
| テーブルが存在し、移行履歴テーブルがない | 空のDBと判定 | 拒否 |
| 先行マイグレーションを欠いたまま後続が適用済み | 先行分を適用待ちと判定 | 拒否 |
| ソースにないマイグレーションのロールバック記録がある | 空のDBと判定 | 拒否 |

空のDB、適用済みの連続した先行分、ソースにあるロールバック、全件適用済みでは、両者で適用待ち一覧の内容と順序が一致した。未完了の適用記録は両者が拒否した。

## 変更Path

- `docs/migrations/rust/compatibility-matrix.md`

## 検証

- `cargo build --locked --offline -p awop-control-plane --bin awop-db` が成功。80件の実際の移行ファイルと、専用PostgreSQLに作った合成の履歴を使った。
- 両環境の `remote-preflight.sh:382` から実際のNode.js判定を使用した。確認したStagingのGit blobは `ddde5ec`、本番は `afb381c`。Rust側は `7712161` の `crates/awop-control-plane/src/migrations.rs`、Git blob `48fbe0a`。8ケースすべてで観測結果と想定が一致し、失敗・skipなし。専用DBと一時ロールは削除した。
- 保存済み配布アーカイブ内と手元のLinux版 `awop-db` のSHA-256が一致した。既存のBookworm Linux amd64イメージで共有ライブラリが解決し、ネットワークを遮断した状態で `plan-local` が起動して資格情報の入力を検査した。

## Findings

- 現行の両環境のRust配布は、事前検査の後にも `plan-local` を実行する。既存サービスの通常停止とMigration適用より前に、3条件で止まる経路をソースで確認した。実VPSのDBで3条件が発生した記録は今回の試験に含まない。
- Linux版 `awop-db` は単体で起動する。既存の配布順では、このビルドと公開前の検査を事前検査に先立って行う経路がない。中央の `awop-ops` 用の既存オフラインキャッシュには、対象Linux用の `linux-raw-sys 0.12.1` がなかった。

## Follow-up

- アプリケーション未導入のホストでも検査に使えるRustバイナリを、既存のSSH経路で内容照合後に実行できるようにする。同じDB判定を事前検査と配布時に使い、判定の差が出た3条件を含む既存配布試験で確認する。
