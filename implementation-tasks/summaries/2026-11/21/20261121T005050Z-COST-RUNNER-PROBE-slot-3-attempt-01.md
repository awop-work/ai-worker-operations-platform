# COST-RUNNER-PROBE 実行Summary

- Task: COST-RUNNER-PROBE
- Worker: slot-3
- Attempt: 1f91fdeb-c3c0-414f-ba84-113158e0aed2
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-11-21T00:50:50.930Z

## 実行結果

対象6ケースの同一policyについて、実ResourceLimitGateの準備をテストプロセスごとに最大6回から1回へ変更しました。ケースの純減は0です。検証ではgateがDISABLEDとなり、4ケースが失敗したため、受入条件の達成は未確認です。

## 変更Path

- tests/unit/awop-05-08-runner-boundary-composition.test.ts

## 検証

- ./node_modules/.bin/tsc -p tsconfig.test.json: 成功。テストコンパイルは1回実行。
- node --test .test-dist/tests/unit/awop-05-08-runner-boundary-composition.test.js: 失敗。31件中27件成功、4件失敗。
- node --test --test-name-pattern='rejects a (different task|forged|stale) Worktree before publishing a binding or starting a process|does not start a Task after (none|session|generation) changes during binding publication' .test-dist/tests/unit/awop-05-08-runner-boundary-composition.test.js: 失敗。対象6件中2件成功、4件失敗。
- git diff --check: 成功。

## Findings

- 報告（未検証）: 両実行で実gateがDISABLEDとなり、Worktreeの3ケースはENABLEDの前提で失敗、noneケースは開始回数の検証で失敗しました。DISABLEDの原因は未確認です。
- 報告（未検証）: 別policyのcpuObservationMs: 5000は共有対象に含めていません。

## Follow-up

- 実ResourceLimitGateがENABLEDになる環境で、同じコンパイル済みテストの全ケースと対象6ケースを再検証してください。
