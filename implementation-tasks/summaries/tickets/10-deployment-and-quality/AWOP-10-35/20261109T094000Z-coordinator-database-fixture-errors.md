# DB テスト準備のエラー整理

- Pairing、Repository Binding、確認コード、Project Access、Role Permission、Invite の DB テスト準備で、名前付けだけを行うエラー生成を通常の `Error` に置き換えた。専用 DB の接続先確認と固定メッセージは維持した。
- テスト用 TypeScript の型検査、対象 Lint、差分チェックが成功した。実 DB テストは他の変更を含めた最終検証で実行する。
