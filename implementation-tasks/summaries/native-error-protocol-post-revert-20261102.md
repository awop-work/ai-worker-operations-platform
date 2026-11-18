# Protocol取消後確認のエラー整理

- Worker: Coordinator
- Attempt: 手動記録
- Outcome: partial
- Execution Repository: protocol、runner
- Updated At: 2026-11-02T02:01:22Z

## 実行結果

取消後の確認データで使っていた専用エラー生成を除き、組み込みErrorを直接使うようにした。検証中にProxyの例外が外部へ漏れ得た既存経路も、固定メッセージへ変換するようにした。Runnerのテストは、以前のProtocol変更ですでに削除されていたエラーコードではなく、現在の安全なメッセージを確認する形に修正した。

## 変更Path

- protocol: `runner-api/remote-cancel-post-revert-confirmation.ts`
- protocol: `tests/boundary-entrypoints.test.ts`、`tests/error-api.types.ts`、`tests/remote-cancel-transport.test.ts`
- runner: `tests/unit/awop-07-12-r6-remote-cancel-http.test.ts`

## 検証

- Protocol全テスト213件が成功。追加した直列化ケースを含む境界テスト10件も成功。`npm pack --dry-run` が成功。
- Control PlaneとRunnerの型検査が、同じ公開型を持つ変更後のProtocolに対して成功。
- Runner取消関連テスト87件が成功、skipなし。不正な入力では認証情報を取得せず、直列化できない入力では送信しないことを確認。
- 両Repositoryの`git diff --check`が成功。反映した5ファイルは検証用コピーと一致。
- 旧エラー型・factoryの公開互換性は、ユーザーの許可に従って変更した。

## Follow-up

- 残るリファクタリングと横断検証を続ける。
