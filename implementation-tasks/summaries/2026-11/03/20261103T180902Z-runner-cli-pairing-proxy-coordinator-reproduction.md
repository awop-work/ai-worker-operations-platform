# Runner CLI 応答検査の追加確認

- 対象: runner-cli-pairing-proxy-safety-20261104
- 担当: Coordinator
- 結果: 異常応答で変更前と異なる例外が返ることを再現。修正は継続中。

## 確認内容

登録処理が返すPromiseを有効なProxyで先に完了させ、awaitの再開前にProxyを無効化する合成ケースを実行した。現行実装は標準のTypeErrorを返した。変更前のonboarding実装は予期しない例外を捕捉し、固定の操作失敗メッセージへ変換していた。

既存のdescriptor例外の修正とテストは維持したうえで、このケースを追加し、変更前の固定メッセージを保つ必要がある。実際のサービス、通信、Credentialは使っていない。

- 現行 `src/runtime/cli.ts`: SHA-256 `a91b9d90687410c8601e112db5b647e24a7961fdbd3ce9acfd209148e5fbf0b4`
- 現行 `src/runtime/runner-onboarding.ts`: SHA-256 `afb9aa57b43e509eb20f8a49aef72f913c8b62862ee1f9748416e6b42d254481`
- 変更前 `src/runtime/runner-onboarding.ts`: SHA-256 `4732e882d72bbfc61754cfe4c15d393345c332b0e9b9400fb779082765c96ecb`
