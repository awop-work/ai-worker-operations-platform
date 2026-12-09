# review-protocol-p1-p3-compatibility-batch 実行Summary

- Task: review-protocol-p1-p3-compatibility-batch
- Worker: slot-2
- Attempt: 48a60297-7b4d-433d-ad16-7901c50a4a8f
- Outcome: partial
- Execution Repository: protocol
- Updated At: 2026-12-04T17:10:36.026Z

## 実行結果

読み取り専用で会話リプレイの照合経路と公開ヘルパーの一部を確認した。順序に依存する再配信判定に条件付きの差があるが、通常の Rust Runner がその条件を生成するかは未確認。登録応答、初期分析の受領応答、Task Contract ヘルパーの全入力差分は判定を完了できていない。

## 変更Path

- なし

## 検証

- 未実行: 契約がビルド、環境変更、書き込みを禁止しているため、テストは実行していない。
- cargo test -p awop-protocol equivalent_revision_numbers_replay_but_a_new_revision_conflicts: 対象リビジョン比較の既存テスト。書き込みが許可された環境での最小確認候補。
- npm test: package.json では build を伴う全体テスト。今回の読み取り専用条件では実行不可。

## Findings

- 報告（未検証）: 観測: protocol/crates/awop-protocol/src/rules/runner/conversation_delivery.rs は PLAN_REVISION_REQUEST の baseRevision を比較前に整数へ正規化する。既存テスト equivalent_revision_numbers_replay_but_a_new_revision_conflicts は 1、1.0、1e0 を同一リプレイとして扱い、2 を拒否する。control-plane/crates/awop-control-plane/src/runner_conversation_context.rs:449 は保存済み command digest を確認し、同:457 でこの比較を使う。少なくともこの数値表現差による拒否は既存コードとテストで対処されている。
- 報告（未検証）: 観測: protocol/crates/awop-protocol/src/rules/runner/conversation_delivery.rs:310 の serializer は serde_json::Value を経由する一方、protocol/runner-api/runner-conversation-contract.ts:2057 はパース結果を JSON.stringify する。固定フィールドのバイト順が一致するとは限らない。ただし Control Plane の実際の digest は serializer を直接呼ばず、control-plane/crates/awop-control-plane/src/conversation_legacy_digest.rs:387 の専用順序と安全整数の正規化を使うため、serializer のバイト差だけからリプレイ拒否を結論できない。
- 報告（未検証）: 条件付きの差: Planned Impact の beforeState／afterState のオブジェクト順序を変えた再送は、JSONB 上の値が等しくても digest が変わる。control-plane/crates/awop-control-plane/src/conversation_legacy_digest.rs:310 は元 wire の状態を使い、同:439 の既存テストは並べ替えによる digest 差を確認している。control-plane/crates/awop-control-plane/src/runner_conversation_delivery.rs:240-256 では APPLIED 後は JSONB 等値と保存 digest の形式を使って DUPLICATE とするが、未適用の既存 receipt では digest の不一致を Conflict とする。処理期限切れ後に同値の状態を異なるキー順で再送できる呼び出し元がある場合、再試行を妨げる。通常の Rust Runner が再送時に順序を変えるという証拠は確認できていない。
- 報告（未検証）: 観測: protocol/runner-api/runner-protocol-contract.ts:124 の登録応答パーサーは固定フィールド、識別子、HTTPS origin、credential および時刻を検証する。control-plane/crates/awop-control-plane/src/runner_registration.rs:340 は登録後に対応する応答を生成する。実際の Rust 登録応答の受信・保存経路は今回の指定 read scope 内で十分に追跡できず、両者の受理差や保存への影響は未判定。
- 報告（未検証）: 観測: protocol/crates/awop-protocol/src/rules/runner/request_intake.rs:104 の Task Contract 検証は intake context と decision から使われる。protocol/common/contracts.ts:421 は公開 JS Envelope 作成時に schemaVersion の既定値を設定し、protocol/common/result-event-delivery.ts:190 は公開 JS の初期状態を作る。protocol/crates/awop-protocol/src/rules/common.rs:600 は明示的な現在時刻を受ける検証・記録関数を提供する。各ヘルパーの網羅的な互換性と Rust 実呼び出し箇所の比較は未完了。
- 報告（未検証）: 未解決: 不正な単独 UTF-16 サロゲート、初期分析の受領応答、および Task Contract の semantic／scope ヘルパーについて、通常の境界で到達可能な受理差と不可能または事前拒否される入力を区別する証拠が不足している。

## Follow-up

- Runner の登録受信・永続化経路と初期分析結果の受領応答経路をレビュー範囲として明示し、通常の送受信値を照合する。
- Planned Impact 再配信時に Runner が元の wire または同じ順序を保持するか確認し、順序が変わり得る場合は未適用 receipt の再試行テストを追加する。
- Task Contract、Envelope、Result/Event の公開 JS ヘルパーと Rust 実呼び出しを入力例ごとに比較し、既存テストの最小実行コマンドを特定する。
