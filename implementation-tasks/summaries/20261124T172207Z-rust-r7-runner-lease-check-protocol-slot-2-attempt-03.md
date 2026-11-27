# rust-r7-runner-lease-check-protocol 実行Summary

- Task: rust-r7-runner-lease-check-protocol
- Worker: slot-2
- Attempt: 9a0bdf8a-b71b-42bb-a3fc-a2fd4f6b9ea9
- Outcome: partial
- Execution Repository: protocol
- Updated At: 2026-11-24T17:22:07.651Z

## 実行結果

既存の候補を変更せずに検証した。指定された5ファイルの SHA-256 はすべて一致し、TypeScript の対象テスト、カタログ検査、仕様ダイジェスト検査、差分の空白チェックは通過した。Rust の対象テストはコンパイル完了前に中断したため、今回の実行では未検証。

## 変更Path

- なし

## 検証

- shasum -a 256 openapi/runner.yaml bindings/typescript/src/generated/runner.ts bindings/typescript/tests/conformance.test.ts crates/awop-protocol/src/lib.rs contract-revision.json: 指定された5件すべてが候補ハッシュと一致。
- cargo +stable run -p xtask --locked --offline -- contracts check: 成功。カタログ参照の解決と欠落参照の拒否を確認。stable は rustc 1.99.1。
- git diff --check: 成功。
- node --experimental-strip-types tools/contracts/contract-revision.mts . check: 成功。仕様ダイジェストを確認。
- npm run build: 成功。Node v24.22.3。
- node --test --experimental-strip-types bindings/typescript/tests/runner-task-lease-check.test.ts: ビルド後に成功。1 test passed。
- cargo +stable test -p awop-protocol --locked --offline task_lease_check_shapes: コンパイルに時間を要したため中断、終了コード130。Rust 対象テストの成否は未確認。

## Findings

- 報告（未検証）: 候補の OpenAPI、厳格な Request／Proof、公開 Runner API、カタログ登録および相関チェックを確認した。
- 報告（未検証）: 契約に記載された既存の全体スイート成功結果は再実行していない。今回、既存 claim／message 互換性テストと Rust 対象テストの成功は独立には確認できていない。

## Follow-up

- Rust の対象テストを完了させ、その結果を確認する。
