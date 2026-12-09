# AWOP-10-02-C1 旧プローブ撤去候補と配布試験の維持

- Worker: `coordinator`
- Attempt: 残存配布試験の切り分けと確認前の失敗経路のRust検証
- Outcome: `completed`
- Execution Repository: `spec`
- Updated At: 2026-12-08T03:32:57Z

## 実行結果

移行検証の旧Prismaスキーマ検証が途中で失敗したとき、次のスキーマ検証に進まず、子プロセスの出力を返さないことをRust回帰に追加した。G2で旧TypeScriptプローブ2ファイルを外す候補を隔離コピーに作り、残す配布試験7件を通した。現行ツリーへの撤去差分の適用はG1の受入後とする。

## 変更Path

- `tools/awop-ops/src/probe/migration.rs`
- `docs/migrations/rust/feature-inventory.md`
- 旧プローブとテストの分離候補は共通基盤に保存。登録作業ツリーに撤去差分は適用していない。

## 検証

- `tools/awop-ops/cargo test --offline failed_legacy_schema_validation_stops_before_the_next_schema` は1件成功。ローカルの合成TypeScript子プロセスだけで、検証の打切りと生出力の抑止を確認した。
- 隔離したTypeScript構成でコンパイル成功。残したStaging配布・OAuth設定・release識別・権限付き検査・スキーマ・成果物転送に関する7件は成功、失敗・skipは0。
- 旧依存の参照元は対象のTS試験と旧プローブ間のimportのみ。現在の `Deployment Check` は `tools/awop-ops/**` と `scripts/deployment/**` の差分を検知し、Rust試験とTSの配布試験をそれぞれ実行する。
- 候補差分のSHA-256は `51bdec01016d697507515375e5117b05efa9fcbb99c7c5437ebd833f96b365e8`。現行ツリーに対する `git apply --check` と変更先の `git diff --check` に成功。

## Findings

- 旧プローブの正常系はRustの実DB結合、途中の移行失敗後の片付けはRust回帰で確認済み。配布契約を確認する7件は旧プローブの撤去候補に残した。[実DB結合](./20261208T031122Z-coordinator-rust-prior-application-integration.md) · [既存Rust回帰](./20261208T025454Z-coordinator-rust-probe-coverage.md)

## Follow-up

- G1受入後に、候補の基準ファイルが変わっていないことを確認し、撤去差分の適用と実CIを判断する。
