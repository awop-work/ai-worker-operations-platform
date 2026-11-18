# worker-proposal-safety-review-20261103 実行Summary

- Task: worker-proposal-safety-review-20261103
- Worker: slot-1
- Attempt: 3844c7ec-6208-4dac-a046-9a630f36cf16
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-03T08:18:08.845Z

## 実行結果

現行コードと Git HEAD を照合した結果、両方の公開 factory の production 設定と、共有 nonproduction submit 経路は HEAD と同じ動作を維持している。transaction-aware completion がない予約先では、引継ぎ拒否前に予約が残り得る既存の問題を確認した。テストは実行していない。

## 変更Path

- なし

## 検証

- git diff HEAD -- 対象 source・tests: 読み取り専用で差分を確認。factory は production と durable reservation を強制し、共有 submit は options オブジェクト単位の integration を維持している。
- shasum -a 256 対象 source・tests: integration source は 2289986fd835ea7cb419d9db8f8291c0fdbf41f89e7ea0319cc3ff73b2f251dc、integration test は 07a4206ad572631fd977963c21016a88cbe32bd66c9f1ec9781fb8526bc2ae06。指定値と一致。
- テスト実行: 契約により未実行。型検査、実 DB の競合・rollback・認可失効は未検証。

## Findings

- 報告（未検証）: [既存の問題・修正提案] src/control-server/request/supervisor/worker-task-proposal/worker-task-proposal-integration.ts:193 で durable reservation を取得した後、worker-task-proposal-integration-reservation.ts:245 で completeProposal の欠落を検出して拒否する。この経路は release しないため、永続予約を実際に作成する不完全な port では、Task を作らずに同じ提案の再送を塞ぎ得る。HEAD にも存在する動作であり、今回の factory 修正による回帰ではない。production では予約取得前に transaction-aware completion の有無を検査し、予約も handoff も発生しないことを検証することを提案する。tests/unit/awop-04-03-r4-durable-proposal-reservation.test.ts:321 は handoff 不実行を確認するが、予約が残らないことは確認していない。
- 報告（未検証）: [確認した事実] 両公開 factory は同一関数で、worker-task-proposal-integration.ts:275 で呼び出し側の production: false や allowInMemoryReservation より優先して production を有効にする。runtime は production 時に durable reservation と handoff を要求し、durable な handoff は completeProposal の transaction に渡される。
- 報告（未検証）: [テスト範囲] durable reservation 不在と handoff 不在は両 factory で検査される。再生成した両 factory 間の replay、project scope・version 拒否、共有 submit alias 間の replay、server snapshot による認可証拠も対象テストにある。認可失効・version 変更と transaction の競合については、この読み取りだけでは実 DB 上の安全性を確認できない。
- 報告（未検証）: [fixture] tests/integration/awop-04-03-d2-worker-task-proposal-integration.test.ts:92 の request は WorkerTaskProposalIntegrationInput を返す型に変更されている。型検査は実行していないため、コンパイル可能性は未検証。
- 報告（未検証）: [現行 SHA-256] worker-task-proposal-integration-runtime.ts: 5f21ca758b16dcd6f0c55db024de15a1b57ad4237aaed47ae8449548cdf0a185; worker-task-proposal-integration-reservation.ts: f0376b97e8413a7829f92ed47318fbfc89aa9dc7daeffe2606ac9b6e91ebe3d3; tests/unit/awop-04-03-d2-worker-task-proposal-integration.test.ts: d4cf129b2d43eb396f056da22c1748712e4f4818b610db9edacff6063f6d0687; tests/unit/awop-04-03-r4-durable-proposal-reservation.test.ts: a0fceb02e7b7d636458bc688f54ff2a9b1f79b3620f9c92e9fe8c891b71641bb。

## Follow-up

- なし
