# AWOP-10-02-C0 実行Summary

- Worker: Coordinator
- Attempt: Rust Control Plane配布本体の配布記録と直前リリースの確認
- Outcome: partial
- Execution Repository: spec
- Updated At: 2026-12-07T09:15:36Z

## 実行結果

Stagingと本番のRust Control Plane配布で、操作単位の配布記録の生成、失敗時に参照する成功記録、復旧候補の配布記録の照合を `awop-ops` へ接続した。記録が欠けている場合と読み取り・解析に失敗した場合を区別し、生成できなかった一時ファイルを配布記録として保存しない。Stagingの受入出力に、Rustが生成した1行のJSONを使う。

## 変更Path

- `deployment/staging/remote-deploy.sh`、`deployment/production/remote-deploy.sh`。
- `tools/awop-ops/src/main.rs`、`tools/awop-ops/src/release.rs`、`tools/awop-ops/src/recovery.rs`。
- `scripts/deployment/clean-deploy.test.ts`、`docs/migrations/rust/compatibility-matrix.md`。

## 検証

- 既存のRust配布fixtureで配布記録処理のNode実行を拒否した。変更前は記録生成で失敗し、変更後はStaging成功・本番配布・異常系を含む対象9件が成功した。
- `awop-ops` の復旧試験5件と配布記録3件が成功。ファイル欠落・成功・不正JSONを区別した。両シェルの構文、対象TypeScriptコンパイル、差分検査を確認した。

## Findings

Rust Control Planeの配布前検査は既存の `awop-ops` と `awop-db` を使う。配布本体には転送時のNode、リモートのマニフェスト・アーカイブ検証、事前検査データの展開、適用済みMigration一覧の整形が残る。今回の検証はローカルfixtureまで。

## Follow-up

残るVPS側の配布操作をRustへ接続し、NodeなしのControl Plane配布を確認する。既存のWeb配布と、保留・排出・移行・切替の異常系を併せて検証する。
