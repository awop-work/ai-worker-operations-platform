# AWOP-09-21-C3 CLI 承認と指示再送のローカル確認

- Worker: `coordinator`
- Attempt: 手動記録
- Outcome: `completed`
- Execution Repository: `control-plane`
- Updated At: 2026-11-27T04:05:50Z

## 実行結果

同一の CLI 承認を同時に送ると、Rust 版は一方を `409 REQUEST_API_CONFLICT` とした。DB の直列化競合・デッドロック時に最大3回トランザクションを開始し直し、現在の権限と保存済み承認を照合するよう修正した。

指示の保存だけが失敗すると、Rust 版は503を返して承認もロールバックしていた。固定旧版 `26d945574c212d03804845a25b5774eaf7e9a23f` の `tests/integration/cli-chat-intake.test.ts` は承認を保持し、指示の応答を `REJECTED` とする。Rust 版でも指示の保存をセーブポイントで囲み、保存失敗時に承認と監査を確定する。受付再開後の同一要求で同じ操作 ID を使う。

## 変更Path

- `crates/awop-control-plane/src/{request_cli_approval,request_conversation_cli_write,runner_conversation_context,http,runner_session}.rs`
- `crates/awop-control-plane/tests/{browser_auth_http,http_contract}.rs`

## 検証

- 2要求が同じ Project と Request のロックを待つ状態を作った。修正後は両方が200を返し、承認内容・操作 ID が一致した。承認と指示が各1件で、保守受付停止中も保存済みの応答を再送できた。
- 合成 Request の指示の INSERT だけを試験で失敗させた。承認済み Version 1 と承認1件が残り、指示は0件。受付停止中の再送でこの状態を保持し、受付再開後に同じ操作 ID の指示が1件になった。
- 古い Request Version、別の Contract Version、別利用者の Request と権限失効を拒否した。却下とその再送は `CLARIFYING`、承認記録1件、指示0件。migration 79件適用済みの空 DB に対する HTTP 通し試験と HTTP 契約テスト3件が通過した。

## Follow-up

操作一覧で CLI 承認を実装済みとした。会話結果の配送・結果受付には旧版照合が残る。実 Runner・Web の組み合わせは統合の工程で確認する。
