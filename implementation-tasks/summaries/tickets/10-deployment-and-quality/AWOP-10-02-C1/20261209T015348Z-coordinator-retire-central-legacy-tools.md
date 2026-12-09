# AWOP-10-02-C1 中央リポジトリの旧運用・検証ツール撤去

- Worker: `coordinator`
- Attempt: 手動記録
- Outcome: `completed`
- Execution Repository: `spec`
- Updated At: 2026-12-09T01:53:48Z

## 実行結果

候補tree `c4bf7a0caf8522a1e55eb272fb4ad5aa2c1a5eb5` から、ローカル設定・HTTPS・Web起動とDecision検査の旧TypeScriptを削除した。旧PrismaとControl PlaneのNode実装を使う手動検証コマンド、両旧Runtimeに依存するRunner自己解除試験も外した。DBの空環境・前進適用の手順はRustの `awop-db` にそろえた。現行のStaging・本番配布を検証するTypeScript試験6ファイルを維持した。

## 変更Path

- `scripts/local/`、`scripts/acceptance/runner-self-revocation.test.ts`、`implementation-tasks/13-decisions/` の旧TypeScript
- `package.json`、`tsconfig.local-tools.json`、`tsconfig.acceptance.json`
- `tools/awop-ops/src/main.rs`、`tools/awop-ops/src/probe/`、`tools/awop-ops/tests/probe_cli.rs`
- `deployment/staging/README.md`

## 検証

- `awop-ops` のオフライン全対象コンパイルとCLIビルドが成功した。Cargoだけで `local:test` が選択されること、Rust起動・移行・DB検証のMake展開、廃止コマンドの拒否を確認した。
- 4リポジトリの候補のYAMLを解析し、すべてのローカルAction参照が解決することを確認した。部分コピーに含まれなかった中央のRustビルドActionは、完全な候補に存在した。
- 既存の実DB移行試験、自己解除のRust実DB試験、Runnerの解除と再試行の局所試験を使用した。[Rustの移行検証](../AWOP-10-02-C0/20261207T102003Z-coordinator-rust-local-migration-probe.md) · [自己解除の実DB検証](../../05-local-runner/AWOP-05-10-R42/20261208T102808Z-coordinator-rust-self-revocation-ci.md) · [Runner解除の局所試験](../../05-local-runner/AWOP-05-10-R43/20261209T004416Z-slot-1-attempt-01.md)
- `git diff --cached --check 68291e3` が成功。新しいindexで同じtreeを再現できた。パッチのSHA-256は `c5ab96347556ed884a7ae551815ef140462a9add622c67c62637e8cb969e2a01`。

## Findings

- Decision mapping、Open Decisions、Traceabilityは既存文書の不整合で失敗した。撤去前treeと撤去候補で3コマンドの終了コードと出力がそれぞれ一致した。今回の差分にDecision規則や割当表の修正は含めていない。
- Control Planeの合成初期解析が使うRunnerの固定コミットは旧比較専用の実装を実行しない。各候補で始まるGitHub CIは別途確認する。

## Follow-up

- 各候補の必須CIと取り込み後の配布を確認する。
