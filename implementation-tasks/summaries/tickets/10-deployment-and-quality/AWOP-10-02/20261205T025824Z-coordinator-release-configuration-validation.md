# AWOP-10-02 配布設定の事前検査をRustに移行

- Worker: coordinator
- Attempt: 手動記録
- Outcome: completed
- Execution Repository: spec
- Updated At: 2026-12-05T02:58:24Z

## 実行結果

Stagingと本番の設定検査を既存の `awop-ops` に集約した。両環境の検査スクリプトからRust CLIを呼ぶ。配布先、リポジトリ、ブランチ、移行互換性の条件と、systemdユニットの存在・Shell構文の検査を維持した。

## 変更Path

- `tools/awop-ops/src/main.rs`
- `tools/awop-ops/src/release.rs`
- `deployment/staging/validate-release.sh`
- `deployment/production/validate-release.sh`
- `scripts/deployment/rollback-recovery-policy.test.ts`

## 検証

- `tools/awop-ops/cargo test` の6件が成功。
- `npm run check:deployment` で両環境の設定と関連スクリプトを確認した。
- `tsc -p tsconfig.deployment-tests.json` と既存の復旧方針試験6件が成功。
- 両環境の旧Node検査とRust CLIに同じ30入力を渡し、許可・拒否が一致した。環境・URL・リポジトリ・ブランチ・互換性の不一致と壊れたJSONを含む。
- 対象Rustファイルの整形検査と `git diff --check` が成功。

## Findings

- [AWOP-10-02](../../../../10-deployment-and-quality/tickets/AWOP-10-02-deploy-migrations.md) の配布設定検査は `npm run check:deployment` から実行される。既存のStaging・本番・配布検査Workflowは同じ入口を使う。

## Follow-up

- GitHub Actionsの現行Jobでの実行と、配布先上の事前検査は未確認。配布先の事前検査とリリースマニフェスト処理のNode利用は別途照合する。
