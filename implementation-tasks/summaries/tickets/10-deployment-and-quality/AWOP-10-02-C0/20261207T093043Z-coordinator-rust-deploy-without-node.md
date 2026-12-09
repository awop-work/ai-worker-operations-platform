# AWOP-10-02-C0 実行Summary

- Worker: Coordinator
- Attempt: Rust Control Plane配布のNode依存撤去
- Outcome: partial
- Execution Repository: spec
- Updated At: 2026-12-07T09:30:43Z

## 実行結果

Staging・本番のRust Control Plane配布から `awop-node` の梱包、転送、実行を外した。持ち込む `awop-ops` のSHA-256を照合してから、マニフェスト、アーカイブ、事前検査の結果をRustで検証する。適用済み移行の記録は、再確認が成功した後に検証済みの一覧から作る。WebのNode配布と、旧配布物の復旧時に必要な従来の読取経路は現行のまま。

## 変更Path

- `.github/actions/build-rust-control-plane/action.yml`、`.github/workflows/deploy-staging.yml`、`.github/workflows/deploy-production.yml`。
- `deployment/staging/{deploy,remote-deploy}.sh`、`deployment/production/{deploy,remote-deploy}.sh`。
- `tools/awop-ops/src/main.rs`、`tools/awop-ops/src/release.rs`、`scripts/deployment/clean-deploy.test.ts`、`scripts/deployment/production-workflow.test.ts`。
- `docs/migrations/rust/compatibility-matrix.md`。

## 検証

- `node --experimental-strip-types --test` の対象配布試験は3件成功。変更前は梱包物にNodeが入るため追加した検査が失敗した。変更後はNodeを実行できない試験環境で、Staging・本番の配布、転送対象、移行計画や配布元が一致しない場合の拒否、失敗した再試行での成功記録と受付停止の保持を確認した。
- 配布回帰81件の初回は76件成功、5件失敗。Rust配布の出所拒否は動作を維持しており、診断文の差を除いて対象試験で再確認した。本番Web配布で不足していたランタイム種別を渡し、移行照合の80件固定を外して全件の名前・チェックサム比較を維持した。この2点の対象再試験は9件成功。
- `tools/awop-ops/cargo test --offline` は27件成功。WorkflowとWeb側の梱包・従来の復旧記録を含む対象試験15件、`npm run check:deployment`、`tsc -p tsconfig.deployment-tests.json --noEmit`、対象シェルの構文検査が成功した。
- 配布済みStaging `80a6048` のアーカイブと同じコミットの移行SQLを使った。再梱包後もアーカイブ、サービス定義、マニフェスト、SHA-256一覧の4ファイルが同一で、Nodeなしの配布物をリモート用Rust検証が受理した。対象の移行は81件。

## Findings

- 配布記録の移植を検証した後、失敗したRust再試行が直前の成功記録をバイト単位で保持することまで確認した。[配布記録の先行検証](20261207T091536Z-coordinator-rust-deploy-release-records.md)
- 今回の検証は局所環境と配布済みアーカイブの再検証まで。現在の変更でのGitHub ActionsとVPS配布は未実施。

## Follow-up

変更を取り込んだLinux用 `awop-ops` を配布へ使い、Stagingで受付停止、切替、起動、受付再開と成功記録を確認する。
