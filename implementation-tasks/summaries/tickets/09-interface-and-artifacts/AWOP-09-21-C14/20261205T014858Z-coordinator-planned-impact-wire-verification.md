# AWOP-09-21-C14 会話の保存済み結果の再送と旧版のJSON順序

- Worker: `coordinator`
- Attempt: 手動記録
- Outcome: `partial`
- Execution Repository: `protocol`
- Updated At: 2026-12-05T01:48:58Z

## 実行結果

TS版とRust版の会話直列化5関数を同じ入力で比較した。解析後の値は5関数とも一致し、直列化されたキー順は異なった。Planned Impactの入れ子の状態では、この違いで旧方式のダイジェストが変わる。Runnerの保存済み結果の再送を修正するため、必要な送信箇所を特定した。

## 変更Path

- なし。

## 検証

- `node --test --experimental-strip-types tests/planned-task-impact.test.ts` の5件が成功。入れ子のキー順、整数として扱われるキー、不対サロゲートを含む合成入力も旧版のパーサーと比較した。
- Control Planeの `planned_impact_preserves_typescript_wire_digest` が成功。隔離PostgreSQLのJSONBは有効なサロゲートペアを受理し、不対サロゲートを含むキーと値を拒否した。

## Findings

- `protocol@11c5bc6` と `eaacd14` の `runner-api/planned-task-impact.ts` および `runner-api/runner-conversation-contract.ts` は同一。TSの検証関数が受理する不対サロゲートは、比較した永続化先のJSONBに保存できない。
- `control-plane@3dc0c73` の `crates/awop-control-plane/src/runner_conversation_delivery.rs` は、処理途中の再送の照合で既存ダイジェストを使う。Runnerの既存HTTP送信経路は `crates/awop-runner/src/transport/production.rs` でJSONへ直列化する。

## Follow-up

- [会話配送](../../../../09-interface-and-artifacts/tickets/AWOP-09-21-C14-control-runner-conversation-delivery.md) の通常入口で、旧Journalから読んだ結果を内容とIDを照合したうえで元のキー順で再送できることを確認する。新規結果の直列化と公開ヘルパーの不対サロゲートは未解決。
