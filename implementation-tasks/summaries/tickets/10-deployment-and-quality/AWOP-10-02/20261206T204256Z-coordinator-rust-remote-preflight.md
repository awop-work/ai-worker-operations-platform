# AWOP-10-02 実行Summary

- Worker: `coordinator`
- Attempt: 手動記録 `rust-remote-preflight`
- Outcome: `completed`
- Execution Repository: `spec`
- Updated At: 2026-12-06T20:42:56Z

## 実行結果

Staging・本番のRust Control Plane配布前検査を、VPS上で `awop-ops` と `awop-db` だけで実行できるようにした。転送時にバイナリとManifestをチェックサムで照合し、現行の配布が参照する検査記録の形式を維持した。Webの配布前検査は従来のNode.js経路を使う。

## 変更Path

- `deployment/staging/{preflight,remote-preflight}.sh`、`deployment/production/{preflight,remote-preflight}.sh`
- `.github/actions/build-rust-control-plane/action.yml`、`.github/workflows/deploy-{staging,production}.yml`
- `tools/awop-ops/src/{main,preflight}.rs`、`scripts/deployment/clean-deploy.test.ts`

## 検証

- `npm run test:deployment` は125件成功、失敗とスキップは0件。配布元と模擬VPSからNode.jsを外した両環境の配布前検査を含む。
- 対象のRustテスト2件、TypeScript型検査、`npm run check:deployment`、Workflow YAML・Bash構文、`git diff --check` が成功した。
- Linux amd64向けの `awop-ops` をビルドし、有効なマイグレーション計画を判定できることを確認した。

## Findings

- Manifestまたはバイナリの改変、検査記録の対象不一致、不正なマイグレーション計画を拒否する。検査記録は従来の配布テストで読み込めた。
- 確認したのはローカルと模擬VPS。実VPSの稼働版は検証していない。

## Follow-up

- Rust Control PlaneのVPS上の配布本体に残るNode.js処理を移植し、Stagingで確認する。
