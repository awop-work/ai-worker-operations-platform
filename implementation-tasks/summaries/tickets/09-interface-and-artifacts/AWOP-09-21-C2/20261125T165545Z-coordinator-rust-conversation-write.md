# AWOP-09-21-C2 Rust移植の引継ぎ

- Worker: Coordinator
- Attempt: 手動記録
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-25T16:55:45Z

## 実行結果

Browser会話のメッセージ保存と再送を追加した。同じIdempotency Keyから同じメッセージIDを作り、保存済みの質問・回答と照合する。現在のRunnerへ配送できる場合は、許可されたRepositoryのMap・Evidenceと現在の会話を含む指示を既存テーブルへ保存する。Task Planの修正依頼も既存の版・確定済みContract・割当有無を照合して配送する。

## 変更Path

- `crates/awop-control-plane/src/browser_requests.rs`
- `crates/awop-control-plane/src/request_conversation_{read,write,intake}.rs`
- `crates/awop-control-plane/src/request_impact_{read,snapshot}.rs`
- `crates/awop-control-plane/src/request_plan_{read,revision}.rs`
- `crates/awop-control-plane/src/conversation_{target,legacy_digest}.rs`

## 検証

- RustワークスペースのClippyとオフラインテストは成功。
- 実PostgreSQLでの会話配送・再送とWebからの結合検証は未実施。

## Follow-up

Runnerの会話結果受付、構造化質問・契約ドラフト・計画の結果適用、Supervisor CLI側の会話操作を移す。
