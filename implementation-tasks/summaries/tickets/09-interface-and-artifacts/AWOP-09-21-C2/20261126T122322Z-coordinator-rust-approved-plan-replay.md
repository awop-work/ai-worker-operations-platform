# 承認結果の再送で初期計画を再利用

- Worker: `coordinator`
- Attempt: 手動記録
- Outcome: `completed`
- Execution Repository: `control-plane`
- Updated At: 2026-11-26T12:23:22Z

## 実行結果

承認結果の処理で、同じ Project・Request・承認済み Contract の初期計画が保存済みなら、同じ Task ID、依存関係、Scope、Planned Impact、Queue を照合して再利用する。Scope の順序差を許容し、保存済みの計画 Revision を使う。旧版の成功ケースと同様に Plan、Task Group、Task、Queue を追加せず、結果受領を同一トランザクションで確定する。異なる Task ID や依存関係は受け付けない。

## 変更Path

- `crates/awop-control-plane/src/request_initial_plan_{graph,store,conflict}.rs`
- `crates/awop-control-plane/src/runner_conversation_delivery.rs`

## 検証

- 隔離 PostgreSQL の既存試験を使い、保存済み計画の再利用、Scope 並び順の違い、異なる依存関係の拒否、Queue・競合判断の行数を確認した。
- Rust の fmt、Clippy と対象試験が成功した。旧版の参照は `tests/integration/request-intake-conversation.test.ts`、基準 Commit は `26d945574c212d03804845a25b5774eaf7e9a23f`。

## Findings

先行 Worker の報告は差戻し。変更と検証は Coordinator が実施した。[静的比較の報告](../../../2026-11/26/20261126T114727Z-cp-parity-conversation-local-slot-1-attempt-01.md) は受け入れた。履歴上の別 Task ID を使ったケースは旧版でも拒否される。

## Follow-up

この記録の受入は承認結果の再送に限る。実クライアントを含む通し確認は移植計画 G1 の対象。
