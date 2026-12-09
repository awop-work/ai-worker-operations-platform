# AWOP-10-02-C0 実行Summary

- Worker: `coordinator`
- Attempt: 手動記録
- Outcome: `completed`
- Execution Repository: `spec`
- Updated At: 2026-12-05T23:17:29Z

## 実行結果

Stagingと本番で `DEPLOY_TARGET=control-plane` を指定した配布から、転送元のNode.jsバージョン確認を外した。Control Planeは既存のRust検証を通る。Webと対象未指定の入口では指定バージョンのNode.jsを確認する。VPSへ送るNodeランタイムの指定バージョンは引き続き `.nvmrc` から渡す。

## 変更Path

- `deployment/staging/deploy.sh`
- `deployment/production/deploy.sh`
- `scripts/deployment/clean-deploy.test.ts`

## 検証

- 配布試験のTypeScript型検査と対象8件が成功。Rust分岐はローカルNodeを実行すると失敗する試験用コマンドと、ローカルのSSH・Rust検証の代替を使った。両環境のWeb／対象未指定時の不正バージョン拒否も通った。
- `npm run check:deployment`、両スクリプトの `bash -n`、対象の `git diff --check` が成功。

## Findings

- スクリプトの呼出し分岐だけを変更した。配布物の検証、転送、VPSの起動前検査は既存処理を使う。Nodeへの残りの依存は、主にVPSでのpreflightとdeployの処理に残る。[調査時の依存一覧](./20261205T231222Z-slot-2-attempt-08.md)

## Follow-up

- VPS側でRust化する処理を既存の検証契約ごとに分け、実配布の確認後に旧経路を整理する。本作業でStagingや本番への配布は実施していない。
