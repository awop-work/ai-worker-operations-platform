# validation-command-outcome-migration-20261103 実行Summary

- Task: validation-command-outcome-migration-20261103
- Worker: slot-1
- Attempt: f21719f7-8486-4146-a320-c914f08237a3
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-03T13:44:29.267Z

## 実行結果

Validation Command の digest 検証に明示的な結果型を追加し、Workflow 側で失敗を結果として受け取るようにしました。移行全体は未完了です。

## 変更Path

- src/control-server/workflow/validation-command/validation-command-contract.ts
- src/control-server/workflow/task-workflow-production-input.ts
- tests/unit/awop-04-06-d0-validation-command-contract.test.ts

## 検証

- ./node_modules/.bin/tsc -p [local path omitted] 成功。レビュー済みローカル Protocol の型を使用。
- JITI_TSCONFIG_PATHS=false node --import ./node_modules/jiti/lib/jiti-register.mjs --import [local path omitted] --test tests/unit/awop-04-06-d0-validation-command-contract.test.ts tests/unit/awop-04-06-d1-validation-result-gate.test.ts tests/unit/awop-04-06-d2-verifier-integration.test.ts tests/unit/awop-04-13-result-continuation.test.ts: 65 件成功、失敗・skip なし。
- node --import [local path omitted] --test tests/unit/awop-04-06-d0-validation-command-contract.test.ts tests/unit/awop-04-06-d1-validation-result-gate.test.ts tests/unit/awop-04-06-d2-verifier-integration.test.ts tests/unit/awop-04-13-result-continuation.test.ts: 28 件成功、1 ファイルの読み込みに失敗。Node の型削除だけでは既存の型専用 import を処理できず、その後 jiti を併用した実行では全件成功。
- git diff --check: 成功。

## Findings

- 報告（未検証）: ValidationCommandFailure を Error.cause に入れる既存の境界と、transport の cause デコーダーは残っています。偽装された ok:false/code 形状を正規の検証結果と区別できない問題は未解決です。
- 報告（未検証）: 正規の診断コードを維持したままデコーダーを削除するには、Workflow のトランザクション境界を越えて信頼できる結果を明示的に運び、失敗時のロールバックを維持する変更が必要です。
- 報告（未検証）: 偽装された許可済みコードの cause に対する期待動作は未検証です。今回の成功テストは、その問題の解消を示すものではありません。

## Follow-up

- Workflow と transport の残りの結果伝播を実装し、Error.cause とデコーダーを除去したうえで、偽装 cause、正規診断、トランザクションのロールバックを検証する必要があります。
