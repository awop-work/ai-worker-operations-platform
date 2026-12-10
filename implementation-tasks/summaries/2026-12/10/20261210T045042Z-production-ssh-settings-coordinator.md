# 本番配布用SSHの接続先とホスト鍵を登録

- Worker: Coordinator
- Outcome: partial
- Updated At: 2026-12-10T04:50:42Z

Stagingと本番を切り替えて使用する共用VPSについて、運用設定の接続先とSSH設定のホスト、ユーザー、ポートを照合した。記録済みのEd25519ホスト公開鍵を使い、`awop-ops` の `production` Environment に `AWOP_PRODUCTION_HOST` と `AWOP_PRODUCTION_KNOWN_HOSTS` を登録した。GitHub APIで2件の登録を確認した。

`AWOP_PRODUCTION_SSH_PRIVATE_KEY` は利用者による登録待ち。本番のSSH認証は未検証。配布を有効にするリポジトリ変数は未設定で、本番ワークフローの実行履歴は先の手動検証2件だった。
