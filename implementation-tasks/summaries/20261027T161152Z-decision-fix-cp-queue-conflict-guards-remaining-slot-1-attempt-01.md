# decision-fix-cp-queue-conflict-guards-remaining 実行Summary

- Task: decision-fix-cp-queue-conflict-guards-remaining
- Worker: slot-1
- Attempt: d0360957-8f62-43ce-999f-0dbe699a0b50
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-10-27T16:11:52.325Z

## 実行結果

競合 projection のガードを eligibility、decision ID、version、target IDs、reason、release condition に分割した。既存の Task ID 解析、プロパティの読み取り順、短絡評価、空白の扱い、出力のコピーと凍結は維持した。対象テストは通過したが、追加で確認した claim reservation suite と全体型検査は既存の Protocol export 不一致で完了できなかった。

## 変更Path

- src/control-server/task-assignment/queue/queue-contract.ts
- tests/unit/awop-06-queue-conflict-projection-guard.test.ts

## 検証

- 対象4テストを一時設定で strict compile 後、alias 変換して node --test で実行: 成功。projection、queue admission、admission health、scheduler の計25件が通過、失敗0件、skip 0件。
- claim-reservation-admission.test.ts を含む strict compile: 失敗。既存の @awop/protocol/runner-api に isTaskContractValidationError の export がなく、同 suite は未実行。
- npm run typecheck:control-plane-tests: 失敗。Protocol の複数の error predicate export 不一致と、それに関連する既存箇所の型エラーを検出。
- npx --no-install eslint src/control-server/task-assignment/queue/queue-contract.ts tests/unit/awop-06-queue-conflict-projection-guard.test.ts: 成功。
- git diff --check: 成功。

## Findings

- 報告（未検証）: SHA-256 queue-contract.ts: f35518c03ac4db6fc081c62289e2010186879f79ddb32c1db9fbf7955a1e24b4
- 報告（未検証）: SHA-256 awop-06-queue-conflict-projection-guard.test.ts: 5d95ce72938b10602b49d02f1b3b9e6c35554c61c1416351b8bf8a227290bed4
- 報告（未検証）: 変更前の対象ソースハッシュは指定値と一致。既存差分を保持した。
- 報告（未検証）: 対象ファイル全体と不要コードを確認した。ガードは同じ関数内で完結するため分割せず、今回不要になったコードもない。
- 報告（未検証）: 実 DB の競合検証とブラウザ検証は指示どおり未実施。

## Follow-up

- Protocol export の不一致を解消後、claim-reservation-admission suite と control-plane-tests の全体型検査を再実行する。
