# runner-workflow-stale-safety-20261104 実行Summary

- Task: runner-workflow-stale-safety-20261104
- Worker: slot-2
- Attempt: fb444c8d-f258-4511-a9d4-788a95958389
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-11-04T01:25:46.224Z

## 実行結果

Workflow の結果読み取り中に Session または restore Generation が stale になった場合、読み取りの成功・失敗を問わず既存の明示的な拒否を返すようにしました。現在の読み取り失敗は従来どおり FAILED です。

## 変更Path

- src/runtime/task-workflow-dispatch.ts
- tests/unit/awop-04-13-runner-workflow.test.ts
- tests/unit/awop-05-06-idempotent-receive-replay.test.ts

## 検証

- npm run typecheck: 成功。
- ./node_modules/.bin/tsc -p tsconfig.test.json --outDir <一時ディレクトリ> && node --test <一時ディレクトリ>/tests/unit/awop-04-13-runner-workflow.test.js <一時ディレクトリ>/tests/unit/awop-05-06-idempotent-receive-replay.test.js: 成功。82 件成功、失敗・スキップなし。一時ディレクトリから既存依存を参照して実行。
- git diff --check -- src/runtime/task-workflow-dispatch.ts tests/unit/awop-04-13-runner-workflow.test.ts tests/unit/awop-05-06-idempotent-receive-replay.test.ts: 成功。

## Findings

- 報告（未検証）: 待機中の読み取りが成功または失敗した後に stale となる両ケースで、Session と Generation の拒否理由が維持され、Journal は結果を UNKNOWN・未通知として保存することを確認しました。
- 報告（未検証）: 既存の ingress は拒否を Journal の EFFECT_REJECTED に変換するため、Journal 実装の変更は不要でした。テストはこの変換を再現し、Journal への保存まで検証しています。
- 報告（未検証）: 変更箇所の配置と不要になった経路を確認しました。関連する局所処理と既存テストに収まるため分割せず、追加の削除対象もありませんでした。既存差分は保持しました。

## Follow-up

- 実ソケットと DB を使う最終検証は指定どおり実施していません。
