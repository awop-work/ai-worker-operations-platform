# P6 固定配布と Web 取込の受入

- Worker: Coordinator
- Attempt: P6 受入
- Outcome: completed
- Execution Repository: protocol、web、spec
- Updated At: 2026-11-23T15:16:42Z

## 実行結果

Protocol を `codex/rust-protocol-contracts` にコミット・Push し、GitHub で先端 `a716dbb4c07967feb1737922408bedfc794b4164` を読み取った。Rust 依存と npm 成果物の版情報が一致し、Web のローカル作業ブランチ `codex/rust-protocol-adoption` に同じ SHA を固定した。[Protocol の固定コミット](https://github.com/awop-work/awop-protocol/commit/a716dbb4c07967feb1737922408bedfc794b4164)

## 変更Path

- Protocol `contract-revision.json`、`crates/awop-protocol/build.rs`、`package.json`、`.github/workflows/ci.yml`、`README.md`
- Web `package.json`、`package-lock.json`
- Spec `docs/migrations/rust/compatibility-matrix.md`

## 検証

- 同じ Git SHA の Rust crate と、Rust のない PATH で作成した npm 成果物を比較し、SHA と仕様 digest を含む版情報がバイト単位で一致した。隔離した Web へ `npm ci --offline` で導入した npm 成果物にも同じ版情報が入っていた。
- Web の型検査、Browser API 99件、参照範囲36件、製品ビルドが成功した。
- 固定した旧 CP `26d9455` と Staging の基準ソース `cc9e7d0` で、認証、セッション更新、CSRF をローカルで確認した。
- Protocol のコミット差分、Web の作業差分、更新した Markdown に対する `git diff --check` が成功した。

## Findings

- Web の main と develop は同じ `08b9f11` を参照し、今回の差分はローカル作業ブランチの依存2ファイルにある。検証には隔離インストールを使った。
- GitHub Actions の実行結果、稼働環境の混在動作は未確認。
- Pairing Client の Rust API は UTF-8 として表現できる JSON を扱う。単独の UTF-16 サロゲートを含む入力では旧 TypeScript と扱いが異なる。現行の Pairing Code の発行形式は ASCII。

## Follow-up

- R／C の製品移植では [互換性マトリクス](../../../../research/migrations/rust/compatibility-matrix.md) の固定リビジョンを用いる。旧 TypeScript 比較器の撤去は G2 に含める。
