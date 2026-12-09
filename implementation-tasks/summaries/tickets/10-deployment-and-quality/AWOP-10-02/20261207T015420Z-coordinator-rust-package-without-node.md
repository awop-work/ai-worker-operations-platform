# AWOP-10-02 実行Summary

- Worker: `coordinator`
- Attempt: Rust配布物のNode.js梱包撤去
- Outcome: `completed`
- Execution Repository: `spec`
- Updated At: 2026-12-07T01:54:20Z

## 実行結果

Control Plane用のRust配布物の作成からNode.js同梱手順を除いた。Stagingと本番のRust経路は、既存のRust検証を実行し、Webの配布は従来のNode.jsを引き続き使用する。PR #267を `a0f238ddc1bb1e43da72b78a11cdddbbae5e6a11` として取り込んだ。

## 変更Path

- `.github/actions/build-rust-control-plane/action.yml`
- `.github/workflows/deploy-staging.yml` と `.github/workflows/deploy-production.yml`
- `deployment/staging/deploy.sh` と `deployment/production/deploy.sh`
- `scripts/deployment/clean-deploy.test.ts`
- `tools/awop-ops/src/release.rs`

## 検証

- `cargo test --manifest-path tools/awop-ops/Cargo.toml --locked` で26件成功。
- 配布の関連試験3件でStagingと本番のControl Plane用梱包にNode.jsが含まれないこと、本番のWeb配布が既存のNode.js版を検査することを確認した。
- PR #267のDeployment Checkが成功し、マージ後のtreeは検証時のtreeと一致した。

## Findings

- Control Planeの配布前とVPS上の検証にはPR #265と#266のRust実装を使用する。実VPSへの反映は別の配布記録で確認する。

## Follow-up

- G1のStaging切替でこの版を使用し、配布物と実際の稼働状態を確認する。
