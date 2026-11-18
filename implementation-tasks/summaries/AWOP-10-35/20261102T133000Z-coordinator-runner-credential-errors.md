# Credential契約のエラー処理整理

- 入力・Keychain Policy検証の独自Error生成と未使用の変換処理を削除し、既存の安全なメッセージを持つ組み込みErrorを直接使う形にした。合成Fixtureの利用不能結果は従来と同じ理由Codeを明示して作る。
- 型検査、テスト用型検査、契約・Credential更新・合成Runtimeに関する74件、および差分チェックが成功した。実Keychainへのアクセスは行っていない。
- 独立レビューでは、削除対象に必要な本番呼び出しは見つからなかった。別途、既存Keychain StoreがIdentity不一致を `CREDENTIAL_UNAVAILABLE` と返す点は、AWOP-05-03-D0の `CREDENTIAL_POLICY_REJECTED` 指定との不一致として確認が必要である。
