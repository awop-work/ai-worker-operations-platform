# AWOP-09-21-C3 発行済みの会話指示の結果受付

- Worker: `coordinator`
- Attempt: 手動記録
- Outcome: `completed`
- Execution Repository: `control-plane`
- Updated At: 2026-11-27T04:31:19Z

## 実行結果

固定旧版は、権限と現在の Runner Session に合う発行済み指示の結果を Runner 一時停止中も保存する。Rust の承認結果受付は一時停止を Session 失効と同じ扱いにしていた。承認の結果だけを記録する処理を、現在の Session を維持した一時停止中にも通す。

計画見直し指示は、固定契約に沿う成功通知を旧版と同じく保存する。すでに保存された結果と同じ再送は重複を返し、内容を変えた同一操作は拒否する。DB の直列化競合は、仕様意図の確認・再承認の指示を保存する呼び出し元にも伝播させ、会話結果受付の既存再試行を使う。

## 検証

- 旧版の `request-conversation-transport.ts` と `request-plan-control.ts` の結果照合と保存条件を読んだ。
- 承認済み指示の停止結果は修正前409。修正後は `delivery` が受理、`results` の同内容再送が重複応答を返し、保存は1件だった。
- 計画見直しの成功通知は修正前503。修正後は停止結果と成功通知の両方を受理して同一・異内容再送を判別し、正式な計画を変更しなかった。
- migration 79件の空 DB で Browser・Runner HTTP 通し試験を実行し、通過した。

変更範囲は `crates/awop-control-plane/src/runner_conversation_delivery.rs`、会話結果から呼ぶ指示保存部品、`crates/awop-control-plane/tests/browser_auth_http.rs`。会話結果の他の種類には旧版照合が残る。
