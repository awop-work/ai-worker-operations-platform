# AWOP-10-02 実行Summary

- Worker: Coordinator
- Attempt: 統合候補の配布経路とローカル事前検証
- Outcome: partial
- Execution Repository: spec、runner、control-plane
- Updated At: 2026-12-07T07:26:08Z

## 実行結果

中央のDeploy Stagingは対象のマージSHAを解決し、Linux amd64のRust Control Planeを包装して配布スクリプトに渡す。中央のStaging用systemd Unitは検証済みのリリースにRustバイナリがある場合にそれを起動する。この起動分岐と、配布前検査、DB移行計画、適用前後の状態確認を既存ソースで照合した。

## 変更Path

- specの `docs/migrations/rust/compatibility-matrix.md`。
- 配布スクリプト、Workflow、対象環境は変更なし。

## 検証

- 現行の `awop-ops` を隔離のCargo出力先へビルドした。既存のDeployment試験6件が成功した。Rust配布用のマイグレーション計画の再照合、Stagingと本番の検証器、通知からの対象・SHA解決をローカルfixtureで確認した。
- 既存のビルド出力を使った初回は、Stagingの包装入口で引数拒否が1件あった。同じソースから作り直したツールでは同じ引数が通り、上記6件が成功した。
- RunnerのnpmとCargoの版指定は現行候補でいずれも `0.2.0`。配布済みRunnerは `0.2.4`。両Rust候補はProtocol `c0fc610` を参照する。

## Findings

- 配布前レビューは指定範囲に中央のStaging配布定義とRunnerのpackage.jsonを含まず、部分報告を差し戻した。Coordinatorが現行の中央Workflow、Unitと配布スクリプトを確認し、ローカルfixtureの検証範囲を判断した。Jevの修正要否の判定は参考として記録した。[配布入力のレビュー](../../../2026-12/07/20261207T071652Z-review-g1-integrated-rust-release-prerequisites-slot-1-attempt-01.md)
- この候補は両Repositoryの登録作業ツリーにある。固定した配布Commit、整合したRunner配布版、署名済みDMG、Linux成果物、VPS稼働の確認は残る。

## Follow-up

- 固定した候補の承認済みCIでLinux x64の成果物を確認し、Runnerの版を合わせて既存ジョブで署名・公証する。Stagingには対象成果物のdigestとMigration計画を照合して反映する。
