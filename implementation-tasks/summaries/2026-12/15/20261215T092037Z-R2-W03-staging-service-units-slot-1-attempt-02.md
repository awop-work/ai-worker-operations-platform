# R2-W03-staging-service-units 実行Summary

- Task: R2-W03-staging-service-units
- Worker: slot-1
- Attempt: 31e92c15-d3a8-4d31-91b8-3f7cd19af8ff
- Outcome: completed
- Execution Repository: ops
- Updated At: 2026-12-15T09:20:37.405Z

## 実行結果

前回の10ファイルの差分を引き継ぎ、WebのInaccessiblePathsを移行前・復旧時は5件、移行後は3件として厳密に照合するよう修正しました。段階別の隔離試験とREADMEを更新し、指定検証はすべて成功しました。

## 変更Path

- deployment/staging/README.md
- deployment/staging/deploy.sh
- deployment/staging/migrate-service-unit.sh
- deployment/staging/remote-deploy.sh
- deployment/staging/systemd/awop-control-plane.service
- deployment/staging/systemd/awop-web.service
- deployment/staging/validate-release.sh
- tools/awop-ops/tests/deployment_contracts.rs
- tools/awop-ops/tests/staging_retention.rs
- tools/awop-ops/tests/staging_service_units.rs

## 検証

- CARGO_NET_OFFLINE=true tools/awop-ops/cargo test --test staging_service_units: 6件成功。両サービスの移行・再配布、拒否条件、途中失敗、Webの各段階での欠落・重複・未知の項目を検証。
- npm run check:deployment: CARGO_NET_OFFLINE=trueで終了値0。Stagingと本番の設定検査に合格。
- npm run test:deployment: CARGO_NET_OFFLINE=trueで終了値0。全51件成功、失敗・除外なし。
- git diff --check: 終了値0。空白エラーなし。
- git diff --no-index --check /dev/null deployment/staging/migrate-service-unit.sh: 空白エラーなし。新規ファイルの差分を示す終了値1。
- git diff --no-index --check /dev/null tools/awop-ops/tests/staging_service_units.rs: 空白エラーなし。新規ファイルの差分を示す終了値1。
- cat deployment/staging/verify-installation.sh deployment/staging/migrate-service-unit.sh deployment/staging/remote-deploy.sh | bash -n: 認証済み経路で連結するスクリプトの構文検査に成功。
- git status --short --untracked-files=all: 許可範囲内の変更8ファイルと未追跡2ファイルを確認。ステージ済み変更なし。

## Findings

- 報告（未検証）: 指定ブランチのHEADはc290171917。旧unitのSHA-256は両サービスとも指定値と一致し、新unitのSHA-256も移行処理の固定値と一致しました。
- 報告（未検証）: 今回の追加修正は移行スクリプト、隔離試験、READMEの3ファイルです。既存のハッシュ照合、配置先・実効定義の検査、DB移行前の検証は維持しました。
- 報告（未検証）: 旧Webの任意指定2件も照合上は必須です。復旧後に5件を確認できない場合は復旧成功と報告せず停止します。
- 報告（未検証）: 実ホストのsystemd応答、資格情報の供給、サービス起動、DB移行は未検証です。外部接続、実配布、コミットは行っていません。

## Follow-up

- Coordinatorの別途承認済み配布でControl Planeの実効設定、受領証、DB、稼働版とヘルスを確認後にWebを配布してください。
- 失敗時は配布を停止し、.installingと退避先を保全してください。復旧状態が不明な場合はREADMEの照合条件を満たすまで再起動・再試行を控えてください。
