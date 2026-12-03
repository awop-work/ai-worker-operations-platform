# AWOP-09-21-C14 初期 Task Plan の再送照合

- Worker: `coordinator`
- Attempt: 手動記録
- Outcome: `completed`
- Execution Repository: `control-plane`
- Updated At: 2026-11-27T07:58:44Z

## 実行結果

`/api/runner/v1/conversation/delivery` と `/results` の共通処理で、適用済み結果の操作、Runner、Session、復元世代と JSON 内容を照合する。初期計画の Planned Impact に含まれるオブジェクトについて、キー順だけが変わった再送を重複として返す。最初に保存した結果のダイジェストと計画は保持する。未適用の結果に関する予約とダイジェストの照合条件を維持した。[対象 Ticket](../../../../09-interface-and-artifacts/tickets/AWOP-09-21-C14-control-runner-conversation-delivery.md)

## 変更Path

- `crates/awop-control-plane/src/runner_conversation_delivery.rs`
- `crates/awop-control-plane/src/request_initial_plan_store.rs`

## 検証

- 固定旧版の `createRequestConversationTransport` に同じ計画を渡し、キー並べ替えは `DUPLICATE`、値変更は `REQUEST_CONVERSATION_TRANSPORT_OPERATION_CONFLICT` を返すことを確認した。
- migration 79件を適用した専用 PostgreSQL 16 で同じ再送を試した。修正前の Rust 版では409、修正後は `DUPLICATE` になった。結果が1件であること、保存ダイジェストが同じであること、値が異なる再送を拒否することも確認した。
- 固定依存での Rust 通常試験143件、Clippy、整形と差分検査が通過した。旧版の Runner transport と Finalizer の関連試験86件、Workflow 継続の関連試験74件も成功した。
