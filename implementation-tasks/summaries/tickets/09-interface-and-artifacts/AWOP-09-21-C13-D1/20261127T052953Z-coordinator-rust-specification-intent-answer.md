# AWOP-09-21-C13-D1 仕様意図の質問と回答を受け付ける

- Worker: `coordinator`
- Attempt: 手動記録
- Outcome: `completed`
- Execution Repository: `control-plane`
- Updated At: 2026-11-27T05:29:53Z

## 実行結果

旧版の受信処理と固定 Protocol は、仕様意図の質問と回答の両方で構造化レビューを許可する。Rust 版の受付を両方に接続し、発行済みのレビュー結果を同じ Session の Runner が一時停止中にも保存できるようにした。回答結果を発行済みの質問 ID または選択肢と照合し、根拠が不足する場合は依頼者への質問を再登録する。影響分析の受付には従来どおり Runner の稼働状態を求める。[受入条件](../../../../09-interface-and-artifacts/tickets/AWOP-09-21-C13-D1-control-spec-intent-ingress.md)

## 変更Path

- `crates/awop-control-plane/src/runner_conversation_delivery.rs`
- `crates/awop-control-plane/src/request_specification_intent_question.rs`
- `.github/workflows/ci.yml` の Rust PostgreSQL 試験対象

## 検証

- 隔離 PostgreSQL で修正前の拒否を再現。修正後は有効な質問・回答結果を受け付け、別の質問 ID は拒否した。同じ結果の再送後もレビューと後続質問は各結果につき1件。
- キャッシュ済み依存で Rust 単体試験139件、隔離 PostgreSQL 17件、ライブラリ Clippy と整形が通過。

## Follow-up

実 Runner と Web を使う統合試験は移植後の工程。
