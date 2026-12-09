# AWOP-10-11 旧TypeScript Control Planeの撤去

- Worker: `coordinator`
- Attempt: 手動記録
- Outcome: `completed`
- Execution Repository: `control-plane`
- Updated At: 2026-12-09T01:36:12Z

## 実行結果

候補tree `62d953df4e542c77866bc1adf4b9401575fac88b` から、旧Control PlaneのTypeScript実装、旧Nodeビルド、DB試験、手動CIの2系統、旧計測スクリプトを削除した。先に初期解析試験を外した候補から1,097ファイルを削除した。DBの起動は従来どおり隔離PostgreSQLを使い、SQLの適用はRustの `awop-db` に一本化する。旧版の性能比較には固定済みのソースを使う。

## 変更Path

- `src/`、`tests/`、`scripts/`、`tsconfig*.json`、`eslint.config.ts`、`package.json`、`package-lock.json`、`.nvmrc`、`config/architecture-boundaries.json`
- `.github/workflows/ci.yml`、`.github/actions/`、`.github/scripts/`、`.github/CI.md`
- `AGENTS.md`、`README.md`、`docs/dev/migration-recovery.md`、`docs/dev/staging-services.md`

## 検証

- CIのYAMLを構文解析し、必須のRust契約、結果確認、合成解析とPostgreSQLの起動ステップが従来と一致することを確認した。旧Prisma用の分岐引数だけを除去した。現行ローカルactionの存在とnpm入口がCargoを呼ぶことも確認した。
- `cargo metadata --locked --offline --no-deps` が成功。今回の差分ではRustソース、SQL移行、配布、Docker定義が同じであることをGitで確認した。
- `git diff --cached --check f9c1ecf` が成功。新しいindexへの統合パッチ適用で同じtreeになった。パッチのSHA-256は `aa035f01755a5e9c30793232a699feb214c9237c11bde12674c064c36524ffab`。

## Findings

- 作業中の初期解析追加試験は統合パッチの対象外。旧CIの依存関係の調査で、旧手動ジョブが必須Rustジョブの前提でないことを照合した。[旧CI依存の調査](../../../2026-12/09/20261209T013000Z-review-g2-control-plane-legacy-ci-closures-dec09-slot-1-attempt-01.md)
- 同条件の性能計測と統合候補のGitHub Actions・配布は未完了。旧TypeScript計測は固定ソースから比較できる。

## Follow-up

- 統合前に候補を確認し、必須Rust CIと実際に変更された配布箇所を確認する。
