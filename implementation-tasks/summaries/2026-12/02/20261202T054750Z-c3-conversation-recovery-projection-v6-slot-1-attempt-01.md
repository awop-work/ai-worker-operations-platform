# c3-conversation-recovery-projection-v6 実行Summary

- Task: c3-conversation-recovery-projection-v6
- Worker: slot-1
- Attempt: 536deeec-e74c-4eba-9f90-578a1ef8a476
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-02T05:47:50.637Z

## 実行結果

旧版の回答待ち状態、会話GET・POST・再試行の呼出経路とRust実装を対応付けた。既存実測では通常の再試行ケースは一致している。受付停止中の再試行には確認済みの応答差があるが、調査範囲の証拠だけでは、旧の通常経路にRustで対応しない製品操作が存在するかは確定できない。

## 変更Path

- なし

## 検証

- 既存記録 request-history-reads.md、request-intake-oracle-results.tsv、admission-callers.tsv の確認: 会話GETの129条件と再試行の既存比較結果を確認。指定に従いDB・ネットワーク・コンテナ・試験は起動していない。

## Findings

- 報告（未検証）: 観測: 旧26d9455の状態はIDLE（本人の保存メッセージなし）、UNSENT（保存済みだが対応命令なし）、PENDING（照合済み命令が処理待ち）、COMPLETED（結果APPLIED）、UNCONFIRMED（失敗・古い版・対応関係の曖昧さなどで安全に確定できない）。本人・権限・復元世代も確認する。src/control-server/request/conversation-reply-recovery.ts:27、:62、:103。
- 報告（未検証）: 観測: Web会話GETは保存履歴と質問にreplyStateを付け、PENDINGだけreplyPending=trueにする。旧production compositionはrecovery.readを呼ぶ。Rust 81a55d6は同じ所有者と権限を確認し、保存メッセージ、命令、結果・Sessionを読んで状態と履歴を返す。旧src/app/api/projects/[projectId]/requests/[requestId]/conversation/route-implementation.ts:182、src/control-server/request/request-production-composition.ts:685；Rust crates/awop-control-plane/src/request_conversation_read.rs:121、:363、:568。
- 報告（未検証）: 観測: 新しい会話メッセージまたは確認事項への回答のPOSTは、旧版ではメッセージ保存後にrecovery.retryを呼ぶ。明示的な再試行はretryMessageIdをPOSTする。Rustもメッセージと回答済み時刻を保存してからrecoverし、未送信時はRunner bindingとSessionを読み、REQUEST_MESSAGEまたはREQUEST_ANSWER、必要なquestionId・intake context・digestを命令として保存する。保存済み命令は追加せず既存状態を返す。旧route-implementation.ts:231、src/control-server/request/request-plan-control.ts:1519；Rust crates/awop-control-plane/src/request_conversation_write.rs:318、:426、:474、:565。
- 報告（未検証）: 既存実測: specのdocs/migrations/rust/2026-11-30-parity/request-history-reads.mdは、同じ保存データによるGET 129条件の本文・状態・Cache-Control一致を記録する。request-intake-oracle-results.tsv:71〜83は、UNSENT、IDLE、並行再試行、PENDING、保存失敗後の再試行、承認待ち会話、ANSWERの一意・曖昧な関連付け、旧IDの再生を両版とも旧試験の期待値を満たしたと記録する。
- 報告（未検証）: 確認済みの差: 新規実行の受付停止中、保存済み会話の再試行は旧版503に対しRust版200で、UNSENT・PENDING・COMPLETEDそれぞれの状態を返す。RustではUNSENTの命令追加にexecution permitが必要で、permitがなければ状態を返す。これは応答の差であり、二重送信や通常受付中の操作欠落を示すものではない。spec docs/migrations/rust/2026-11-30-parity/admission-callers.tsv:4；Rust request_conversation_write.rs:458。
- 報告（未検証）: 未確定: 元のPOST idempotency keyによる再試行とcontext変更後のimmutable command維持について、既存比較行は両版とも期待値を満たすと記録する一方、HTTP要求数は両方0である。旧試験は直接appendMessageを呼ぶため、Web POSTとして同じ操作が実測済みとは言えない。spec request-intake-oracle-results.tsv:74；旧tests/integration/request-intake-conversation.test.ts:1909。
- 報告（未検証）: 未確定: Runner Session選択は旧版が現行restore generationで絞って最新を選ぶ一方、Rustは最新の接続Sessionを選んだ後にgenerationを照合する。異なる世代の接続Sessionが共存する状態が旧の通常経路で生成可能か、既存実測からは判断できない。旧conversation-reply-recovery.ts:160；Rust crates/awop-control-plane/src/conversation_target.rs:49。

## Follow-up

- 通常経路に対応しない操作の有無を確定するには、元のPOST keyによるHTTP再送と、異なるrestore generationの接続Sessionが通常操作で共存し得るかについて、既存証拠を追加確認する。
