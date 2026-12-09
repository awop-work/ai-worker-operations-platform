# AWOP-11-02-R2 実行Summary

- Task: AWOP-11-02-R2
- Worker: coordinator
- Attempt: Rust CIにローカルDEMO作成の実DB検証を追加
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-12-07T05:57:47Z

## 実行結果

Control Planeの `Rust Control Plane contracts` で、移行済みの空DBから専用の `awop_demo` を複製し、`project_creation_http` の2件を明示的に実行するようにした。ローカルDEMO作成の所有者・初期値・監査ロールバックと、通常Web作成のCSRFチェックを含む。既存のCIが用意するPostgreSQLサービスを使う。

## 変更Path

- `.github/workflows/ci.yml`

## 検証

- 変更したYAMLから追加ステップのshell部分を取り出し、`bash -n` で構文を確認した。
- 既存のローカルPostgreSQLで空DBに80件のMigrationを適用し、同じ方法でDEMO専用DBを複製した。`cargo test -p awop-control-plane --locked --offline --test project_creation_http -- --include-ignored --test-threads=1` は2件成功、失敗・skipなし。今回作成したDBとロールは片付けた。
- 登録作業ツリーの既存CI差分を保持し、対象ファイルの `git diff --check` が成功した。

## Findings

- 追加チェックは[DEMO作成コマンドの移植](./20261207T053836Z-coordinator-rust-demo-cli-database.md)をRust CIで検証する。初期解析全体を扱う旧合成回帰は引き続き別のチェックで実行する。

## Follow-up

- GitHub Actionsでの実行結果は未確認。固定Demo受入と合成Source回帰をRustで恒久化してから、旧チェックの撤去を判定する。
