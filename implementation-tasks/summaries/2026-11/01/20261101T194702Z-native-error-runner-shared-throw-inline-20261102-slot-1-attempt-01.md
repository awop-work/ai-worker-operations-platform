# native-error-runner-shared-throw-inline-20261102 実行Summary

- Task: native-error-runner-shared-throw-inline-20261102
- Worker: slot-1
- Attempt: b9f074f4-2ea4-46c6-9c6d-55c87162b0fa
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-11-01T19:47:02.656Z

## 実行結果

両ヘルパーの直接呼び出しを、同じ位置・例外型・固定メッセージのthrowに置換し、定義とインポートを削除した。既存差分を保持した。

## 変更Path

- src/runtime/task-checkpoint-command.ts
- src/execution/runner-task-ingress.ts
- src/execution/runner-task-ingress-durable.ts
- src/runtime/task-checkpoint-host.ts
- src/runtime/task-workflow-results.ts
- src/runtime/task-workflow-dispatch.ts

## 検証

- npm run typecheck: 成功。
- tsc -p tsconfig.test.json --outDir <一時ディレクトリ> と対象 checkpoint／workflow の unit・integration テスト: 114件成功、失敗・skipなし。一時ディレクトリにコンパイルして実行した。
- git diff --check: 成功。
- rg -n 'checkpointInvalid|workflowInvalid' --hidden --no-ignore src tests package.json: 一致なし。変更前の参照は定義、インポート、直接呼び出しのみで、動的参照は確認されなかった。

## Findings

- 報告（未検証）: 変更前の6ファイルのSHA256は指定値すべてと一致した。
- 報告（未検証）: 変更後SHA256: task-checkpoint-command.ts 60a50a12efad226a4ac503551e99d20c83faae95a6aec8a92756f3c4e713a9bf; runner-task-ingress.ts bce8adc5a20f7c235f92858d65769361416b34dd092f9af273addeaf536ea931; runner-task-ingress-durable.ts 823ce618b64c2046a5f8bb1aa23c156c7e0c8e4474f13fc08c4409ecac57b274; task-checkpoint-host.ts a7c1e43920839165ad6830d75cdb5973c57596b2da9c64217597609b8573efd9; task-workflow-results.ts 907a4b8935d39fc2388bc12f941a8fc27e2f339825d6995133c07f092178846a; task-workflow-dispatch.ts 4978e50f273890110fd7844f492d4521527dd3fbb0a17bf37394d6b0bd829825。
- 報告（未検証）: 旧定義と未使用インポートを削除し、追加のヘルパーやファイルは設けていない。全体テストとbuildは実行していない。

## Follow-up

- なし
