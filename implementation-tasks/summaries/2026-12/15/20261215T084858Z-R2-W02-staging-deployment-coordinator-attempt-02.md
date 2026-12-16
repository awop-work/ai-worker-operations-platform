# Staging配布用Runnerの分離とサーバーの導入前停止

- Worker: coordinator
- Attempt: 手動記録 02
- Outcome: partial
- Execution Repository: ops
- Updated At: 2026-12-15T08:48:58Z

## 実行結果

[前回の記録](./20261215T072549Z-R2-W02-staging-deployment-coordinator-attempt-01.md)で未解決だった配布記録の保護と保存先を整えた。[Control Planeの配布](https://github.com/awop-work/awop-ops/actions/runs/49496817188)はCI側の検証記録の保存まで進んだが、Stagingの導入工程で停止した。Webの配布は開始していない。

## 変更Path

配布コードの変更はない。`awop-ops` の `main`（`c290171917`）で `.github/workflows/deploy-staging.yml` を使用した。旧版整理の導入前に失敗した実行は再利用していない。

MacにStaging配布専用の標準ユーザーを作成した。対話ログイン用のパスワードや管理者権限は付与していない。ホーム、検証記録、作業領域と一時領域を専用にし、Docker用の仮想環境とGitHub Actions Runnerをそのユーザーで起動するサービスを登録した。

GitHubの `AWOP Central Deploy` に専用Runnerを登録。旧Runnerが待機中であることと配布キューが空であることを確認し、`awop-staging-deploy` をID 7からID 11に移した。`awop-ops` のStaging環境変数 `AWOP_DEPLOY_EVIDENCE_DIRECTORY` に専用の検証記録ディレクトリを設定した。旧Runnerの登録は残し、ほかの6つと本番設定は変更していない。

## 検証

公開されたSHA-256に照らしてActions Runner 2.339.0、Colima 0.10.3、Lima 2.3.1、Docker CLI 29.10.2、rustupの取得物を検証した。`rustup run 1.99.1 rustc --version` で必須版と一致した。

専用ユーザーで `deployment/staging/verify-installation.sh` の `protected_path` と `protected_entry` を適用した。共用アカウントから専用ホームに入れず、専用Dockerは別のソケットを使う。仮想環境に共有したのはRunnerの作業領域のみで、検証記録とRunnerの登録情報は共有対象外とした。

専用Dockerで `docker run --platform linux/amd64 --network none` を使い、配布と同じRust 1.99.1とNode.js 24.22.3のイメージで試験した。Rustで生成したバイナリとNode.jsを実行でき、共有領域に書いたファイルは専用ユーザーの所有だった。

GitHub上でグループの対象リポジトリとStagingワークフロー、ラベルの一意性、旧Runnerが待機中であること、配布の重複がないことを確認した。`gh workflow run` に `awop-control-plane` の取り込み済み `dfe9cd512c` を指定した。設定検査、配布ツールのテスト、対象解決とビルドは成功し、3ジョブすべてをID 11が担当した。

`control-plane-dfe9cd512cc3-3188fea66950ac0c` の検証記録は配布専用ユーザー所有かつ権限600で、SHA-256はCIの記録と一致した。Stagingの事前検査は成功し、移行予定は4件。同じ試行の導入記録、新しい版の配置、受付停止、導入中の印は確認されなかった。

## Findings

サーバーは `control-plane-d20887b844b0-9287f24f5b687891`、Webは `web-a51121678d27-85ec42a703390d7e` で稼働していた。今回の処理はDB移行、サービス切替、旧版整理に到達していない。

両サービスにsystemdの追加設定ディレクトリが1つずつ存在し、`deployment/staging/verify-installation.sh` の `check_destination` が要求する条件を満たしていない。転送先と配布先の所有者・権限検査は通った。既存の試験と同じ方法でルートを隔離し、Bashで両サービスの検査を再現した。追加設定ディレクトリがなければ成功し、空のディレクトリでも失敗した。CIのエラーには失敗行が含まれず、実際に最初に失敗した条件までは特定できていない。

## Follow-up

追加設定の用途と資格情報の供給を確認し、稼働に必要な設定を保つ。運用上の変更は影響と復旧方法を確認し、承認されたものに限る。再試行はサーバーの配布と受領証・DB・稼働版の確認を先に行い、成功後にWeb `368fa29b9e` を配布する。Macの再起動やログアウトをまたぐ検証は実施していない。
