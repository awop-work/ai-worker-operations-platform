# AWOP-09-21-C3 Rust で初期 Task Plan の承認結果を受理

- Worker: `coordinator`
- Attempt: 手動記録
- Outcome: `completed`
- Execution Repository: `control-plane`
- Updated At: 2026-11-27T04:49:13Z

## 実行結果

承認結果に初期 Task Plan が含まれる場合に、固定 Protocol の TypeScript シリアライザーと同じダイジェストを作る。Planned Impact 前後の任意の JSON オブジェクトは受信時のキー順を保持し、公開契約の正規化を適用する。承認済み契約と現行 Map・Evidence の照合を通過した場合に、計画・Task・キュー・受理結果を同じトランザクションで保存する。

保存済みの初期計画・改訂計画と Task 結果、仕様意図の質問・回答の受理を補った。保存済み計画を参照する結果には、計画の版が古い場合に旧版の公開理由を返す。

## 変更Path

- `crates/awop-control-plane/src/conversation_legacy_digest.rs`
- `crates/awop-control-plane/src/request_initial_plan_store.rs`
- `crates/awop-control-plane/src/runner_conversation_claim.rs`
- `crates/awop-control-plane/src/runner_conversation_context.rs`
- `crates/awop-control-plane/src/runner_conversation_delivery.rs`
- `README.md`

## 検証

- Protocol `529b0604741e1a0a2aecc2216fad9d601eb772d6` の `serializeRunnerConversationResult` が作る SHA-256 と、初期計画の提案および5種類の結果で一致。任意の State に日本語、数値化されるキー、入れ子、小数と指数を含めた。
- 旧版 Control Plane `26d945574c212d03804845a25b5774eaf7e9a23f` と同じスキーマの合成 PostgreSQL で、計画、Task、キューと受理記録の保存に成功。同一再送は `DUPLICATE`、同じ結果 ID の異内容では競合となり、受理記録は1件。既存のキュー順序・競合判定・担当変更の試験も通過した。
- ローカルキャッシュを使った Rust 139件、専用 PostgreSQL 15件、HTTP 契約3件、空 DB からの Browser・Runner HTTP 回帰、ライブラリ Clippy、`cargo fmt --all -- --check` と `git diff --check` が成功。

## Findings

PostgreSQL の JSONB は元のオブジェクトのキー順を保持しない。計画案を含む結果の再送では、受信時と同じダイジェストと保存済み JSON の同一性を照合する。保存済みの結果を CLI が照会する場合は、現在の Session と保存された Command に結び付け、結果を固定契約で再検証する。

## Follow-up

会話結果の配送・受理 API の対応表示は `partial`。影響分析の独立した依頼経路と、照合が残る応答を引き継ぐ。[前回の作業範囲](20261127T043119Z-coordinator-rust-conversation-finished-results.md)
