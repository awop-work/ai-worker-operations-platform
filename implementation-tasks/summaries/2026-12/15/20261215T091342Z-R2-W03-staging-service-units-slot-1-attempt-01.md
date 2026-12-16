# R2-W03-staging-service-units 実行Summary

- Task: R2-W03-staging-service-units
- Worker: slot-1
- Attempt: 273ce1f2-a95a-4191-8a48-7d5ac4db8969
- Outcome: completed
- Execution Repository: ops
- Updated At: 2026-12-15T09:13:42.334Z

## 実行結果

Staging の両 unit に保護設定を統合し、Control Plane に限り資格情報 9 件の参照を追加しました。承認済みの旧設定と対象版だけを排他下で移行し、照合失敗時に復旧する処理を実装しました。隔離試験と配布手順を追加し、指定検証はすべて成功しました。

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

- npm run check:deployment: CARGO_NET_OFFLINE=true で成功。Staging と本番の設定検査に合格。
- npm run test:deployment: CARGO_NET_OFFLINE=true で全48件成功、失敗・除外なし。両サービスの正常移行と再配布、24種類の拒否条件、5種類の途中失敗を含む。
- git diff --check: 成功。空白エラーなし。
- git status --short --untracked-files=all: 既存8ファイルの変更と新規2ファイルを確認。すべて許可範囲内で、ステージ済み変更なし。
- git diff --no-index --check /dev/null <新規ファイル>: 新規2ファイルとも空白エラーなし。差分ありを示す終了値1を確認。
- cat deployment/staging/verify-installation.sh deployment/staging/migrate-service-unit.sh deployment/staging/remote-deploy.sh | bash -n: 認証済み経路で連結するスクリプトの構文検査に成功。

## Findings

- 報告（未検証）: 指定ブランチの開始時点は c290171917 で、既存差分はありませんでした。旧 unit の SHA-256 は両方とも指定値と一致しました。
- 報告（未検証）: 隔離試験で Bash の条件判定と復旧用変数の寿命に起因する不具合を検出し、修正後の再検証に成功しました。
- 報告（未検証）: 退避先には /etc/systemd/system/.<サービス名>.staging-backup/ を採用しました。既存の退避先は上書きしません。復旧時は追加設定を先に戻し、退避内容を検証できなければ保護済みの新 unit を維持して停止します。
- 報告（未検証）: 実効設定の照合には systemd 付属の busctl を使用します。実ホストの応答形式、資格情報の供給、サービス起動、DB 移行は隔離試験の対象外で未確認です。
- 報告（未検証）: 本番、共有検査、Workflow、配布時のDB事前検査は変更していません。外部接続、実配布、コミットは行っていません。

## Follow-up

- Coordinator の別途承認済み配布で、Control Plane の実効設定、受領証、DB、稼働版とヘルスを確認後に Web を配布してください。失敗時は .installing と退避先を保全し、README の復旧条件を確認してください。
