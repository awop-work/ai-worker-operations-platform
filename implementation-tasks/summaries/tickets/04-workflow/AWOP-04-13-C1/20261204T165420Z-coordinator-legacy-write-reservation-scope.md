# AWOP-04-13-C1 旧実装結果のWRITE予約

- Worker: `coordinator`
- Attempt: 手動記録
- Outcome: `completed`
- Execution Repository: `control-plane`
- Updated At: 2026-12-04T16:54:20Z

## 実行結果

WRITE予約のない旧試験データで、Rustが実装結果を拒否する差を移植修正の対象から外した。要件6のTask受領ではClaim、Lease、Change Reservationを確保し、要件7の安全停止と再開で予約を維持する。旧版の通常受領も実装タスクにWRITE予約を確保する。

## 変更Path

- 製品コードの変更なし。移植計画に判断を記録した。

## 検証

- `control-plane@26d9455` の `tests/integration/awop-04-13-result-continuation.test.ts` は、比較対象の試験でClaim、Lease、Execution、Outboxを直接作成する。通常受領を使う分岐とは別の合成状態だった。
- 同版の `src/control-server/task-assignment/cli-task-receipt-production.ts` と `src/control-server/task-assignment/claim-reservation/claim-reservation-transaction.ts` を照合し、通常受領時に予約を作る経路を確認した。現行 `crates/awop-control-plane/src/runner_workflow_implementation.rs` は有効なWRITE予約を確認してから結果を後続工程に進める。HTTPの挙動は既存の比較結果を使った。[当初の比較記録](../../../2026-11/30/20261130T151757Z-migration-acceptance-scenarios-01-slot-1-attempt-01.md)

## Findings

- 旧版の予約なしの結果受理は、通常受領を経由しない試験で再現している。Rustが予約を確認する現在の挙動は要件の保護を維持する。

## Follow-up

- 保存済み結果に対し元命令が未配信だった条件と、以前のClaimの試行番号が大きい場合の同一再送は、保存履歴と公開APIの実際の挙動を引き続き照合する。
