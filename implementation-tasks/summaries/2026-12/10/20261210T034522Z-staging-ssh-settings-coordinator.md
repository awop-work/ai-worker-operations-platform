# Staging VPSのSSH接続確認と配布設定

- Worker: Coordinator
- Outcome: partial
- Execution Repository: `awop-ops`
- Updated At: 2026-12-10T03:45:22Z

## 結果

既存のStaging配布鍵だけを指定してSSH認証に成功した。接続先はローカル運用設定のSSH接続先と一致し、サーバーの稼働状態は `stg` だった。厳密なホスト鍵照合を有効にし、接続先のEd25519ホスト公開鍵と手元に記録済みの公開鍵が一致することを確認した。

`awop-ops` の `staging` Environment に `AWOP_STAGING_HOST` と `AWOP_STAGING_KNOWN_HOSTS` を追加し、GitHub APIで両方の登録名を確認した。VPSの設定変更と配布実行は行っていない。

## 残作業

`AWOP_STAGING_SSH_PRIVATE_KEY` は未登録。利用者が確認済みの配布鍵を同じEnvironmentに登録すると、Staging VPSへの接続用Secret 3件が揃う。GitHub Actions経由の認証・配布は未検証。
