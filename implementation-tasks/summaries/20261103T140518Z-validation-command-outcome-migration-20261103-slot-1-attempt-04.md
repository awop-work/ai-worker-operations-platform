# validation-command-outcome-migration-20261103 実行Summary

- Task: validation-command-outcome-migration-20261103
- Worker: slot-1
- Attempt: 201343a2-6d10-40e9-bdbc-53ec87806f9c
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-03T14:05:18.437Z

## 実行結果

Validation Command の残存する Error.cause 経由の診断伝播を廃止し、検証結果を Workflow から Transport まで明示的に渡すようにしました。通常受付と保留結果の再開では、検証失敗時にトランザクションをロールバックします。

## 変更Path

- src/control-server/workflow/validation-command/validation-command-contract.ts
- src/control-server/workflow/task-workflow-production-input.ts
- src/control-server/workflow/task-workflow-production.ts
- src/control-server/workflow/task-workflow-production-continuation.ts
- src/control-server/runner-transport/task-transport.ts
- tests/unit/awop-04-06-d0-validation-command-contract.test.ts
- tests/unit/awop-04-13-result-continuation.test.ts

## 検証

- JITI_TSCONFIG_PATHS=false node --import ./node_modules/jiti/lib/jiti-register.mjs --import [local path omitted] --test --test-reporter=spec tests/unit/awop-04-06-d0-validation-command-contract.test.ts tests/unit/awop-04-06-d1-validation-result-gate.test.ts tests/unit/awop-04-06-d2-verifier-integration.test.ts tests/unit/awop-04-07-d0-evaluator-input-result-contract.test.ts tests/unit/awop-04-07-d1-replan-classification-stale.test.ts tests/unit/awop-04-08-d1-validation-evaluation-impact-snapshot.test.ts tests/unit/awop-04-08-d3-snapshot-invalidation-finalizer-guard.test.ts tests/unit/awop-04-08-evaluator-validation-contract-binding.test.ts tests/unit/awop-04-13-result-continuation.test.ts tests/unit/awop-05-11-c1-task-transport.test.ts: 成功: 124 件、失敗 0 件、skip 0 件。レビュー済みローカル Protocol の loader を使用。
- ./node_modules/.bin/tsc -p [local path omitted] 成功。
- ./node_modules/.bin/tsc -p [local path omitted] 成功。
- ./node_modules/.bin/eslint src/control-server/workflow/validation-command/validation-command-contract.ts src/control-server/workflow/task-workflow-production-input.ts src/control-server/workflow/task-workflow-production.ts src/control-server/workflow/task-workflow-production-continuation.ts src/control-server/runner-transport/task-transport.ts tests/unit/awop-04-06-d0-validation-command-contract.test.ts tests/unit/awop-04-13-result-continuation.test.ts: 成功。
- git diff --check -- src/control-server/workflow/validation-command/validation-command-contract.ts src/control-server/workflow/task-workflow-production-input.ts src/control-server/workflow/task-workflow-production.ts src/control-server/workflow/task-workflow-production-continuation.ts src/control-server/runner-transport/task-transport.ts tests/unit/awop-04-06-d0-validation-command-contract.test.ts tests/unit/awop-04-13-result-continuation.test.ts: 成功。
- node --import [local path omitted] --test --test-reporter=spec tests/unit/awop-04-06-d0-validation-command-contract.test.ts tests/unit/awop-04-06-d1-validation-result-gate.test.ts tests/unit/awop-04-06-d2-verifier-integration.test.ts tests/unit/awop-04-07-d0-evaluator-input-result-contract.test.ts tests/unit/awop-04-07-d1-replan-classification-stale.test.ts tests/unit/awop-04-08-d1-validation-evaluation-impact-snapshot.test.ts tests/unit/awop-04-08-evaluator-validation-contract-binding.test.ts tests/unit/awop-04-13-result-continuation.test.ts tests/unit/awop-05-11-c1-task-transport.test.ts: 初回は 54 件成功、2 ファイルが既存コードの型専用 import を Node 標準の TypeScript 処理で解決できず起動失敗。既存の Jiti 変換を併用した最終実行では全件成功。
- JITI_TSCONFIG_PATHS=false node --import ./node_modules/jiti/lib/jiti-register.mjs --import [local path omitted] --test --test-reporter=spec tests/unit/awop-04-13-result-continuation.test.ts tests/unit/awop-05-11-c1-task-transport.test.ts: 途中実行はテスト用 Outbox の不足により 64 件成功、1 件失敗。fixture を修正し、最終実行で成功。

## Findings

- 報告（未検証）: 偽装された ok:false/code の cause と例外自身の code を、Validation Command の診断として採用しないことを確認しました。正規の検証失敗は Transport の診断に残ります。
- 報告（未検証）: Result と Evidence の書き込み後の失敗、および保留結果の再開時の失敗について、トランザクション境界が例外を受け取ることをテストしました。実 DB は使用禁止のため、ロールバックの検証はトランザクションのテストダブルによるものです。
- 報告（未検証）: 置換後の cause デコーダーと未使用の Workflow 用 throwing helper を削除しました。既存の他者差分は保持しました。
- 報告（未検証）: ファイル構成を比較し、対象処理とテストが既存の責務に沿うため分割しませんでした。主な行数は production が 277→306、continuation が 626→650、transport が 3597→3594、対象テストが 1099→1304 です。

## Follow-up

- 実 DB での原子性確認は今回禁止されているため、統合 Snapshot または CI の専用テスト DB で確認してください。
