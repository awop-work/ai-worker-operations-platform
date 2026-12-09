# review-protocol-p1-p3-compatibility-batch 実行Summary

- Task: review-protocol-p1-p3-compatibility-batch
- Worker: slot-2
- Attempt: 9a34b9f2-1196-4174-bf1b-4320e8e303bb
- Outcome: partial
- Execution Repository: protocol
- Updated At: 2026-12-04T17:07:26.550Z

## 実行結果

指定範囲を読み取り専用で調査した。会話 replay の revision 正規化と、シリアライズ順序に関する残存差を確認した。一方、実際の Rust アプリケーション呼び出し元は指定 read scope 外のため、運用上の影響と一部の入出力差異は確定できない。

## 変更Path

- なし

## 検証

- 対象 source、conformance fixture、既存テストの読み取り: 実施。テスト、ビルド、外部接続、ファイル変更は行っていない。
- cargo test --manifest-path crates/awop-protocol/Cargo.toml revision_replay: revision replay の既存テストを実行する最小候補。書き込み禁止のため未実行。
- node --test --experimental-strip-types tests/runner-protocol-contract.test.ts tests/task-contract-schema.test.ts tests/result-event-delivery.test.ts tests/shared-contracts.test.ts tests/operation-identity.test.ts: 対象 JS テストの候補。既存 dist が対象 snapshot と一致することが前提。未実行。package.json の npm test は build を含むため本調査では実行しない。

## Findings

- 報告（未検証）: 観測: crates/awop-protocol/src/rules/runner/conversation_delivery.rs:170 は同一 idempotencyKey の command を比較する際、PLAN_REVISION_REQUEST の baseRevision を整数に正規化する。同ファイル:355 の既存テストは 1、1.0、1e0 を双方向に replay とし、2 を拒否する。runner-api/runner-conversation-contract.ts:1725 も解析後の payload を比較する。この事例について、数値表記だけを理由に replay が拒否されるとは確認できなかった。
- 報告（未検証）: 観測: crates/awop-protocol/src/rules/runner/conversation_delivery.rs:317 は serde_json::Value を再シリアライズしてから JS 形式に変換する。Cargo.toml は serde_json の preserve_order を有効にしておらず、通常の文字列キーはソートされる。一方 runner-api/runner-conversation-contract.ts:2057 は解析済み JS object の挿入順で JSON.stringify するため、公開 serializer のバイト順は一致しない場合がある。Rust の compare 関数自体はバイト列ではなく Value を比較する。実際に serializer の出力を digest または永続 replay の比較に渡すアプリケーション呼び出し元は read scope 内では確認できず、この順序差による実際の拒否は未確定。
- 報告（未検証）: 観測: common/operation-identity.ts:143 は payload digest を使って operation identity を検証する。Rust の crates/awop-protocol/src/rules/common.rs:383、:422 は元の JSON text を受け取り JS のプロパティ順で digest を計算する設計であり、conformance/v1/common.jsonl:19 に順序、:20 に数値表記の fixture がある。これらは会話 serializer の出力が実際に digest される証拠ではない。
- 報告（未検証）: 観測: Task Contract の Rust 実装は crates/awop-protocol/src/rules/runner/request_intake.rs:104 の非公開 contract 関数に集約され、同じ intake の経路と conversation.rs:450 の結果検証から利用される。JS 側は runner-api/task-contract-schema.ts:494、:656、:689 で scope conflict と semantic validation の公開 helper を保持し、request-intake-contract.ts:269 でも利用する。外部の現行 Rust callsite は指定範囲外であり、公開 helper 全体の互換性判断は未完了。
- 報告（未検証）: 観測: common/contracts.ts:421 の JS Envelope constructor は schemaVersion を省略時に既定化する。Rust の共通 validate_envelope は crates/awop-protocol/src/rules/common.rs:55 で必須扱いだが、internal API constructor は同ファイル:185 で欠落時に 1 を補う。したがって validator と constructor を同一視して差異を判定できない。common/result-event-delivery.ts:190 の JS state 作成 helper は公開され、Rust の common.rs:534、:600、:638 は state の既定値、検証、記録を実装する。既存テストは tests/result-event-delivery.test.ts と common.rs:721 にある。retry の実呼び出しへの影響は未確定。
- 報告（未検証）: 観測: registration の JS parser は runner-api/runner-protocol-contract.ts:124 にあり、HTTPS canonical origin、期限の順序、credential の形式を検証する。initial-analysis claim response の JS parser は runner-api/initial-analysis-transport.ts:257 にあり、tests/runner-protocol-contract.test.ts:107 は通常の JSON では生成できないプロパティ付き Array と Date の scope も受け入れることを明示している。通常の JSON 境界での登録・receipt の Rust 側実装および実際の受理差は、この調査では特定できなかった。
- 報告（未検証）: 未解決: unpaired UTF-16 について、JS の直接呼び出しと Rust の通常の JSON／文字列境界での扱いを、対象フィールドと実呼び出し元に結び付けて検証できていない。受理差や運用影響を断定しない。

## Follow-up

- 実際の Rust caller と replay／digest の永続経路を確定するには、対象となる control-plane・runner の具体的な読み取り範囲と関連テストを指定してほしい。
- registration、initial-analysis receipt、unpaired UTF-16、および retry helper の残存差を完了判定するには、それぞれの Rust 実装または呼び出し元の場所を指定してほしい。
