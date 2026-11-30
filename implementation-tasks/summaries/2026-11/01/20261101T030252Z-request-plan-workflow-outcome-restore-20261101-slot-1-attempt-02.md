# request-plan-workflow-outcome-restore-20261101 実行Summary

- Task: request-plan-workflow-outcome-restore-20261101
- Worker: slot-1
- Attempt: 254296c6-0e81-4f38-af05-aea1558bfed7
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-01T03:02:52.979Z

## 実行結果

指定パッチを適用し、workflow 由来の初期 Task Plan 作成を既存の create ポートへ戻した。初回と再送の成功結果は CREATED とし、不要な createWithReplay API を削除した。実 DB での replay 検証は最終共有実行に残る。

## 変更Path

- src/control-server/request/request-plan-control.ts
- src/control-server/persistence/task-plan-repository-contract.ts
- src/control-server/persistence/task-plan-repository.ts
- src/control-server/persistence/task-plan-repository-storage.ts
- tests/unit/awop-09-21-c2-request-plan-control.test.ts
- tests/integration/awop-04-03-r9-task-plan-proposal-graph.test.ts

## 検証

- SHA-256 manifest and patch verification: 指定されたパッチと manifest の SHA-256、および6ファイルすべての適用前・適用後ハッシュが一致。
- JITI_TSCONFIG_PATHS=true node --import ./node_modules/jiti/lib/jiti-register.mjs --test tests/unit/awop-09-21-c2-request-plan-control.test.ts: 修正前の実装と更新済みテストで実行。追加回帰ケース4件が REQUEST_PLAN_CONTROL_UNAVAILABLE で失敗し、欠けたポート経路を再現。
- JITI_TSCONFIG_PATHS=true node --import ./node_modules/jiti/lib/jiti-register.mjs --test tests/unit/awop-09-21-c2-request-plan-control.test.ts tests/integration/awop-04-03-r9-task-plan-proposal-graph.test.ts: 修正後は67件成功、失敗0件。実 DB 統合の2件は skip。
- npm run typecheck:repository-remaining: 成功。
- npm run typecheck:control-plane-tests: 成功。
- npx eslint src/control-server/request/request-plan-control.ts src/control-server/persistence/task-plan-repository-contract.ts src/control-server/persistence/task-plan-repository.ts src/control-server/persistence/task-plan-repository-storage.ts tests/unit/awop-09-21-c2-request-plan-control.test.ts tests/integration/awop-04-03-r9-task-plan-proposal-graph.test.ts: 成功。
- git diff --check: 成功。
- rg -n 'createWithReplay|\bonReplay\b' src/control-server tests: 対象範囲に該当参照なし。

## Findings

- 報告（未検証）: 既存テストに workflowSource の伝播と初回・再送の結果を追加した。既存ファイルの関連ケースに収まる変更のため分割しなかった。
- 報告（未検証）: Repository の transaction 内 graph matching と admission 処理は維持し、再送通知用の未使用 API と callback を削除した。
- 報告（未検証）: 実 DB の skip は成功として扱っていない。

## Follow-up

- 最終共有実行で専用テスト DB を使い、必須の実 DB replay・graph・認可境界の検証を実施する。
