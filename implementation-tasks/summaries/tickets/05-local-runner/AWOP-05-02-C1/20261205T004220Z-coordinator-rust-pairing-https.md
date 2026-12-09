# AWOP-05-02-C1 実行Summary

- Worker `coordinator`
- Attempt 手動記録
- Outcome `completed`
- Execution Repository `runner`
- Updated At 2026-12-05T00:42:20Z

## 実行結果

登録・再認証CLIはHTTPSの接続先だけを受け付ける。HTTPは入力検査と通信クライアントで拒否する。既存の接続先照合、正常系の登録情報、状態保存に失敗した場合の巻戻しを維持した。[Runner通信要件](../../../../../requirements/05-local-runner.md#86-runner-credentialとmessage認可)

## 変更Path

- `crates/awop-runner/src/identity/pairing.rs`
- `crates/awop-runner/src/runtime/app.rs`

## 検証

- オフラインでビルドしたRustの単体試験バイナリで `runtime::app::cli_pairing_tests::pairing_cli_transaction_and_redaction` を実行して1件成功、失敗・skip 0件。HTTPの2操作で通信やCredential保存に進まず、HTTPSの2操作が成功することを模擬通信で確認した。
- `git diff --check` 成功。

## Findings

- 旧Protocol `11c5bc6` の `runner-api/runner-protocol-contract.ts` はHTTPSの登録応答だけを受け入れる。Runnerの通信をHTTPSまたはWSSに限る現行要件に従い、RustはHTTPを接続コードの送信前に拒否する。[正式Ticket](../../../../05-local-runner/tickets/AWOP-05-02-C1-runner-cli.md)

## Follow-up

- 署名済み配布版と実Stagingでの登録は未確認。
