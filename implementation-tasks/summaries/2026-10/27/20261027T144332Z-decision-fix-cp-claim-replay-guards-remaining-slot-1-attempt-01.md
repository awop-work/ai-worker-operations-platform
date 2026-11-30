# decision-fix-cp-claim-replay-guards-remaining 実行Summary

- Task: decision-fix-cp-claim-replay-guards-remaining
- Worker: slot-1
- Attempt: c6d32dee-3fce-4451-9138-d18d47314c4f
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-10-27T14:43:32.016Z

## 実行結果

再生判定を Command、Execution、Claim、Lease、Reservation および Web receipt の資格条件ごとに整理した。条件の評価順序、エラーの優先順位、トランザクション境界を維持し、Web 再生の競合判定と認可確認の順序を検証するケースを追加した。

## 変更Path

- src/control-server/task-assignment/web-self-task-receipt.ts
- src/control-server/task-assignment/claim-reservation/claim-reservation-replay.ts
- tests/unit/web-self-task-receipt.test.ts

## 検証

- npm run build（隔離した現行 Protocol）: 成功。
- tsc -p tsconfig.replay-scratch.json と対象3スイートの同時実行: 隔離環境で strict コンパイル成功。27 passed、0 failed、0 skipped。
- eslint 対象2ソースおよび変更したテスト: 成功。
- git diff --check: 成功。
- npm run build:control-plane-tests: 初回は隔離環境に実行ファイルリンクがなく失敗。リンク修正後の全体コンパイルは中断し、対象3スイートに限定した strict コンパイルを実行して成功。

## Findings

- 報告（未検証）: SHA-256 web-self-task-receipt.ts: f6abd94770ea36d8717160058606356ccc72af0a2c3c7705b9cb8809cf4fc9b4
- 報告（未検証）: SHA-256 claim-reservation-replay.ts: b0d9f58de92d894d677e13d975ca43865f979cfae06b1d8a2b6b5fe0be242284
- 報告（未検証）: SHA-256 web-self-task-receipt.test.ts: c38ef10a0e53319232934344a4c7dcae08503d2b6499e2b4a85e2d0669d1fe05
- 報告（未検証）: SHA-256 awop-06-02-claim-reservation-transaction.test.ts: bc5da4861bb4ea2258e68a675ec582b0c9a43b309923c54b795143f6605b2a17
- 報告（未検証）: SHA-256 awop-06-03-claim-reservation-faults.test.ts: 248ca97e27c26f14527e6b8dc8e6c07ee637ec46a916c2c8f645a8a50b8e19e7
- 報告（未検証）: 実DBでの並行性検証と最終ブラウザー確認は契約どおり未実行。

## Follow-up

- Coordinator による専用実DBの replay／Claim／Lease／Reservation 並行性確認と最終ブラウザー確認。
