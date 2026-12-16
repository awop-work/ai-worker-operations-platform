# R2-W03-staging-retention 実行Summary

- Task: R2-W03-staging-retention
- Worker: slot-1
- Attempt: ffc2df79-6212-4021-9eaa-c10fd938daef
- Outcome: completed
- Execution Repository: ops
- Updated At: 2026-12-15T07:35:04.576Z

## 実行結果

Stagingの通常配布経路に旧版整理を追加しました。Webは配布成功後、Control Planeは受領証の照合・保存後に実行します。稼働版、直前の成功版、参照中・判定不能の版を保護し、整理失敗は配布結果と区別して警告します。

## 変更Path

- deployment/staging/deploy.sh
- deployment/staging/remote-deploy.sh
- deployment/staging/cleanup-releases.sh
- deployment/staging/validate-release.sh
- deployment/staging/README.md
- tools/awop-ops/tests/staging_retention.rs

## 検証

- npm run check:deployment: 成功。CARGO_NET_OFFLINE=trueでStaging・本番の配布設定と構文を確認しました。
- npm run test:deployment: 成功。CARGO_NET_OFFLINE=trueで全45テストが通過しました。追加したRust隔離試験では両サービスの呼出順、削除と保持、失敗・競合時の非削除、記録保全、再実行を確認しました。
- git diff --check: 成功。未追跡の新規2ファイルも別途確認し、末尾空白や競合マーカーはありません。
- rustfmt --edition 2024 --check tools/awop-ops/tests/staging_retention.rs: 成功。

## Findings

- 報告（未検証）: 指定ブランチphase-2/r2-w03、開始時HEAD f536315eで実装しました。作業リポジトリのコミット、push、PR作成は行っていません。
- 報告（未検証）: 隔離試験の初回実行で保留・差し替え時の問題を検出し、削除直前の確認を修正しました。修正後の再試験は成功しています。
- 報告（未検証）: 実環境への接続、配布、実データ削除、Runner変更は行っていません。Linuxホストのflock、systemd、プロセス参照取得と実際の整理対象件数は未確認です。
- 報告（未検証）: 本番の配布手順、共有検証スクリプト、Workflow、仕様リポジトリは変更していません。

## Follow-up

- なし
