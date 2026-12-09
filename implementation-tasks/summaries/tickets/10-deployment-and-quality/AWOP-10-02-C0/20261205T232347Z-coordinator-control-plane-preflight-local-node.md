# AWOP-10-02-C0 実行Summary

- Worker: `coordinator`
- Attempt: 手動記録
- Outcome: `completed`
- Execution Repository: `spec`
- Updated At: 2026-12-05T23:23:47Z

## 実行結果

Stagingと本番のControl Plane配布前検査で、転送元でのNode.js起動を外した。Rustの既存preflightコマンドが、配布前検査の識別情報に加え、転送用に確保したNodeランタイムのSHA-256を返す。VPSでは引き続き受領ファイルのハッシュとバージョンを検証する。Webは従来のNode.js照合を通る。

## 変更Path

- `deployment/staging/preflight.sh`
- `deployment/production/preflight.sh`
- `tools/awop-ops/src/preflight.rs`
- `scripts/deployment/clean-deploy.test.ts`

## 検証

- TypeScript型検査と対象7件が成功。両環境でローカルNodeが使えない場合も、実際にRustコマンドで転送用ランタイムを照合し、模擬VPSの検査を通過した。改変されたmanifest、照合項目の欠落、WebのローカルNodeバージョン不一致を拒否した。既存の80件を含むマイグレーション一覧とスキーマのハッシュも旧計算と一致した。
- `npm run check:deployment`、両スクリプトの `bash -n`、対象の `git diff --check` が成功。

## Findings

- CIの共通検査、Webと共有するランタイムの取得、VPS上の一部の検証にはNode.jsが残る。[依存の調査](./20261205T231222Z-slot-2-attempt-08.md)

## Follow-up

- 残るVPS上の処理と実環境の配布を検証する。
