# Runner R1 の着手記録

- Worker: Coordinator
- Attempt: 基準検証と初回受入
- Outcome: partial
- Execution Repository: runner、protocol
- Updated At: 2026-11-23T17:14:07Z

## 実行結果

Runner の基準コミット `84ab9b88b281af2aac237c1239f0b1e0951f273a` からローカル作業ブランチ `codex/rust-runner-migration` を作った。R1 を起動設定、Journal、Checkpoint、起動時検証に分け、起動設定を受け入れた。Journal は Worker に2回割り当て、両方の報告に修正を求めた。

## 変更Path

- Runner の `Cargo.toml`、`Cargo.lock`、`rust-toolchain.toml`、`.gitignore`、`crates/awop-runner/`。詳細は [起動基盤の Worker 報告](20261123T170318Z-rust-r1-runner-foundation-slot-1-attempt-01.md) と [Journal の最新報告](20261123T171247Z-rust-r1-runner-journal-slot-1-attempt-02.md)。

## 検証

- Runner の `tsconfig.test.json` を隔離ディレクトリにコンパイルし、旧設定、Journal の保存・再送・障害、Checkpoint の既存テスト44件が成功。失敗・スキップ0件。
- macOS arm64 の Rust/Cargo 1.99.1 で、正式な Git URL と P6 の固定リビジョン `a716dbb4c07967feb1737922408bedfc794b4164` を記録した Cargo.lock からオフラインでビルドした。依存 crate に埋め込まれたリビジョンは固定値と一致した。
- 起動設定は Worker が67ケース、Coordinator が独立して48ケースを旧 TS 版と照合し、一致した。`cargo check` と `cargo test` のオフライン実行、書式・差分検査も成功した。

## Findings

- Journal の初回実装は一覧の順序、保存済み `3.0` と現在世代 `3` の照合、単独 UTF-16 サロゲート、非有限数値の分類で旧版との差を再現した。一覧順が変わると旧 Checkpoint の checksum が変わることも確認した。
- Journal の第2試行では世代の数値比較が直り、旧保存データと現在の世代の表記が `3.0` と `3` でも再送できることを独立検証した。一覧順、非有限数値、単独 UTF-16 サロゲートは差が残る。通常ワークスペースへの組み込みと旧 API の移植も未完了。
- 既存 Cargo キャッシュを使い、RawValue が旧版の JSON 文字列のバイトを保持できることを確認した。

## Follow-up

- Journal の修正と両方向互換の確認後、Checkpoint と起動時の LocalState 検証を進める。R2 以降の実装は計画の依存順とする。
