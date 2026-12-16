# Staging配布の停止箇所と配布専用ユーザーへの移行手順

- Worker: coordinator
- Attempt: 手動記録 01
- Outcome: partial
- Execution Repository: ops
- Updated At: 2026-12-15T07:25:49Z

## 実行結果

[マージと取り込み](./20261215T060623Z-R2-W02-merge-coordinator-attempt-01.md)後、[Control Planeの2回目](https://github.com/awop-work/awop-ops/actions/runs/49474770933)と[Webの初回](https://github.com/awop-work/awop-ops/actions/runs/49474827003)はいずれも失敗した。対象はそれぞれ `dfe9cd512c` と `368fa29b9e`。新版の転送、DB移行、サービス再起動には進んでいない。[稼働版と保持対象](./20261215T071837Z-R2-W02-staging-inventory-coordinator-attempt-01.md)を別に確認した。

## 変更Path

調査によるリポジトリの変更はない。利用者の承認を得て、先行の待機2件を取り消し、配布用RunnerにStagingラベルを追加した。配布先には環境識別ファイルと転送先を作成し、必要なユーザーに親ディレクトリの通過だけを許可した。配布記録の保存先、OSアカウントとRunnerの起動設定は変更していない。

## 検証

- 初回は両サービスともSSH接続後の事前検査で環境識別ファイルが見つからず停止。準備後に環境名、所有者、権限、各サービスユーザーによるディレクトリ移動を確認した。Caddyの許可元制限は有効だが、今回止まったのは公開入口の確認より前。外部からの接続は試していない。

- Control Planeの再試行は事前検査を通過し、配布工程で検証完了の出力より前に終了した。Stagingの `AWOP_DEPLOY_EVIDENCE_DIRECTORY` は実行時に空で、環境変数の個別照会でも見つからなかった。`awop-ops` の `f536315e` で `.github/workflows/deploy-staging.yml`、`deployment/staging/deploy.sh` と `verify-installation.sh` を照合した。転送前に保護された保存先が必要なため、未設定のままでは進めない。終了行の記録がなく、他の失敗要因も残り得る。Webは再試行していない。

- Macで該当ジョブの作業場所とRunnerの起動元を照合した。配布用を含む7つのRunnerとDocker Desktopは同じOSユーザーで動いていた。配布用のLaunchAgentはそのユーザーのログイン環境に登録されている。

## Findings

同一ユーザーの別ジョブは所有者専用のディレクトリにも書き込める。[配布一式の照合](../../../../operations/deployment/release-operations.md#配布一式の照合)の条件を満たすまで再配布を保留する。手動で保留しているため、配布の引き金になるマージや手動実行にも注意する。旧リリースの削除では保存先の保護は解決しない。

## Follow-up

以下は未実施の移行案。作業対象と停止時間の承認を得た後に進める。

1. 実行中と待機中の配布を確認し、新しい配布が発生しない時間帯を確保する。このMacにStaging配布専用の[標準ユーザーを追加する](https://support.apple.com/guide/mac-help/add-a-user-or-group-mchl3e281fc9/mac)。管理者権限は付けず、既存の作業領域と認証設定を流用しない。
2. 新ユーザーに専用の作業領域を用意する。検証記録は作業領域と一時領域の外に所有者だけが読み書きできるディレクトリを設ける。親の所有者・アクセス権・ACLを調べ、他の6つのRunnerや一般ジョブから差し替えも書き込みもできないことを試す。
3. [配布グループの利用範囲](https://docs.github.com/en/actions/how-tos/manage-runners/self-hosted-runners/manage-access)を確認する。[新しいRunnerを登録](https://docs.github.com/en/actions/how-tos/manage-runners/self-hosted-runners/add-runners)し、配布対象にする前に許可するワークフローと実行ユーザーを照合する。[サービスの状態](https://docs.github.com/en/actions/how-tos/manage-runners/self-hosted-runners/monitor-and-troubleshoot)はログイン、ログアウト、再起動をまたいで確かめる。無人時に動作するかは未確認。
4. このMacはApple Siliconで、両サービスのビルドにLinux amd64のコンテナを使う。[Docker Desktopの権限と導入方法](https://docs.docker.com/desktop/setup/install/mac-permission-requirements/)を確認する。単一ユーザー向け設定かは未確認。既存ユーザーのDockerソケットは共有せず、分離した環境でビルドと検証を試す。他のジョブへの影響を避けられない場合は別ホストを検討する。
5. 切替の承認後、旧Runnerが待機中であることを確認して配布ラベルを外す。新Runnerだけが対象になることを確認し、Staging環境変数に専用保存先を設定する。改めて承認された版をサーバー、Webの順に配布し、DB移行、稼働版、応答、検証記録を突き合わせる。異常時は後続の配布を止める。
