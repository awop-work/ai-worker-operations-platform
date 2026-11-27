# AWOP-09-21-C13-D1 Rust Control Plane の仕様変更結果

- Worker: `coordinator`
- Attempt: 手動記録
- Outcome: `partial`
- Execution Repository: `control-plane`
- Updated At: 2026-11-26T09:11:06Z

## 実行結果

Runner の仕様意図判定から、根拠となる旧契約の再承認を要求し、新しい依頼の Task Plan 見直しを CLI に送る。結果の受付、判定根拠、旧契約の再承認、見直し指示は同じトランザクションに含めた。見直しを許可できない場合は全体を取り消す。

## 変更Path

- `crates/awop-control-plane/src/{browser_requests,request_specification_change,request_specification_intent_question,runner_conversation_delivery}.rs`
- `README.md`

## 検証

- 隔離 PostgreSQL と Runner 認証を使った HTTP 試験が成功した。担当済み Task を含む計画への依頼を拒否し、旧依頼に再承認要求が残らないことを確認した。
- 未割当の計画では旧契約を承認待ちに戻し、判定・見直し指示・結果を各1件保存した。同じ結果の再送は `DUPLICATE` を返した。
- `cargo fmt --all -- --check`、`cargo clippy --workspace --locked --offline --all-targets -- -D warnings`、`cargo test --workspace --locked --offline` が成功した。

## Findings

- 旧実装の `src/control-server/conflict/specification-conflict-production-adapters.ts` と `src/control-server/request/request-plan-control.ts` を照合した。既存の Requester 本人・現在承認・未割当の計画という条件を適用し、見直しの操作キーは旧実装と同じ材料と順序で導出する。

## Follow-up

- 独立した仕様競合を、現在の Task Impact と Human Gate へ接続する。実 Runner と Web を接続した受入は未実施。
