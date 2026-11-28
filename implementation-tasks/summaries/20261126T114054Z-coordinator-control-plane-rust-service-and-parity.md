# Control Plane Rust の配布起動と互換修正

- Worker: `coordinator`
- Attempt: 手動記録
- Outcome: `partial`
- Execution Repository: `control-plane`, `spec`
- Updated At: 2026-11-26T11:40:54Z

## 実行結果

前回の [C1〜C10 ローカル検証](20261126T110206Z-coordinator-control-plane-rust-local-validation.md) に続き、C3、C6、C9、C10 の差分を作業ツリーへ反映した。

- C1／C3。会話結果の `delivery` と `results` は固定 Protocol に従い、不正 JSON で503、JSON として有効な契約違反で400を返す。
- C6。旧手動 Finalizer の操作別フィールドを検証し、Project 設定は DB から読む。旧 Push／Draft PR のラッパーと別キー形式を受け付け、現在の Snapshot、作業範囲、保存済み前段結果と照合する。
- C9。配布用の `--serve` が既存の HTTPS origin、資格情報ファイル、Safety 設定を読み、初期解析・安全処理・保留継続を起動する。Liveness、Cancel、Result に設定済みの同時処理上限を適用し、Result と Git 操作報告は同じ取得上限を使う。終了時は着手済みの処理を待ち、残りは Outbox に保持する。
- C10。Staging の unit は Rust 配布物から `--serve` を起動し、旧 Node 配布物への切戻しにも対応する。Control Plane の CI に固定 Protocol を使う Rust 検証を追加した。既存 DB Gate は同等性の確認まで維持する。

## 変更Path

- Control Plane の `crates/awop-control-plane/src/`、`crates/awop-control-plane/tests/http_contract.rs`、`README.md`、`.github/workflows/ci.yml`、`.github/CI.md`。
- 仕様リポジトリの `deployment/staging/systemd/awop-control-plane.service` と `scripts/deployment/awop-runtime.test.ts`。
- 共通基盤の実行領域に `awop-control-plane-macos-arm64-preview.tar.gz`、`awop-control-plane-linux-amd64-preview.tar.gz` を保存した。

## 検証

- `cargo fmt --all -- --check`、全 Target の `cargo clippy --workspace --all-targets --locked --offline -- -D warnings`、`git diff --check` が成功した。通常の `cargo test --workspace --locked --offline` は140件成功した。隔離 DB の試験は別に実施し、未実行の専用 Fixture は成功に含めていない。配布候補のソースが作業ツリーと一致することを確認した。
- C3 の HTTP 回帰では両ルートを通じて 503／400 を検証した。
- C6 の認証付き隔離 PostgreSQL 試験では未知のフィールドを400で拒否した。送信側の Project 設定を差し替えても保存済み Commit が返った。Push の2形式は同じ結果を返し、異なる前段内容を409で拒否した。保存済み Push の証跡で要求を再送すると、保留中の Draft PR が同じ操作 ID で返った。操作行数は変わらなかった。
- C9 の単体試験で同時2処理の上限と、終了時に3件目を開始しない動作を確認した。macOS 配布物では DB に残した Result を `--serve` の既定 Worker が処理済みに進めた。
- 両配布物で `?schema=public` を含む接続ファイルを利用して79件のマイグレーションを照合した。Safety 設定不足を拒否し、起動と排出中に Health 200 を返し、正常終了した。Staging unit の `ExecStart` を最終 Linux 配布物に対し隔離環境で実行し、既定の `127.0.0.1:3001` で同じ動作を確認した。
- Staging の起動切替テスト4件、配置設定検証、CI YAML と Bash の構文確認が成功した。各パッケージの84ファイルとアーカイブの SHA-256 を確認し、両環境の操作一覧・ソース・依存ロックは一致した。同じ Linux バイナリから独立に再パッケージしたアーカイブもバイト単位で一致した。

## Findings

- ソース SHA-256 は `f083badc2b27d7736e693e439a6755d340934d1b7b3aad9e7fed7a729f1f899e`、Protocol は `529b0604741e1a0a2aecc2216fad9d601eb772d6`。macOS 最適化ビルド時にローカル工具のデバッグ情報除去で警告が出た。ビルドと配布物の起動は成功した。
- C1 の操作一覧は97件中84件が実装済み、13件が部分対応。C3 と C6 の今回の修正は範囲内の旧コード、固定 Protocol、HTTP の結果から受入を判断した。Jev の修正要否には `UNRESOLVED` と閾値未満の結果が残り、レビュー報告全体は差戻しとした。
- C8 の [参照時刻の調査報告](20261126T112330Z-cp-c8-artifact-reference-parity-slot-2-attempt-01.md) は調査として受け入れた。旧版も保持起点と有効参照を呼出元から受ける。通常添付の参照解除をすべて追える記録がないため、自動削除を有効化する根拠は不足している。
- 現行の Staging 配布フローでは Node と Prisma を前提にパッケージを検査する。C10 の Rust CI を実際の GitHub 上で動かせることと、固定 Protocol を外部 CI から取得できることは未確認。

## Follow-up

- C8 は参照の有効性、解除時刻、既存データの扱いを確定し、保持処理と接続する。
- C10 は O2 の配布物の検証、DB 適用・切戻しと接続し、同等の Rust DB Gate を確認した後で旧 CI を置換する。同一配布物の昇格と実 Runner・Web の統合は配布経路がそろってから検証する。
