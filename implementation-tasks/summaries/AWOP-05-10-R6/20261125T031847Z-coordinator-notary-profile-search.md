# AWOP-05-10-R6 公証用プロファイルの所在確認

- 2026-11-25 UTC に Coordinator がローカルで確認した。前回の保存記録から公証用の登録名 `AWOP_RUNNER_NOTARY` を特定した。現在のユーザーキーチェーンと追加のキー保存先に、同名の項目または AWOP 用 App Store Connect API キーは見つからなかった。
- `AWOP_Runner.provisionprofile` は以前の署名済み App の同梱プロファイルと一致し、Runner の App ID、有効期限、Developer Team ID を確認した。`AWOP_Mac_Development.provisionprofile` の App ID は Runner と異なっている。
- Apple への接続や認証情報の変更は未実施。公証を進めるには、`AWOP_RUNNER_NOTARY` の登録先を確認するか、利用者の Apple ID のアプリ用パスワードで同名のキーチェーン項目を再登録する必要がある。
