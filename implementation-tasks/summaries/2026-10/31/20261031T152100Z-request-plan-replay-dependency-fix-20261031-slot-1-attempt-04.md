# request-plan-replay-dependency-fix-20261031 実行Summary

- Task: request-plan-replay-dependency-fix-20261031
- Worker: slot-1
- Attempt: 2124e522-2056-4415-92cb-fc0cce40df16
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-10-31T15:21:00.377Z

## 実行結果

既存差分を維持し、競合作成時に公開済みRepository競合コードで再照合する処理と、同一・異なるグラフの並行作成テストを追加しました。省略IDの内容照合と依存辺の比較も維持しています。実行検証はCoordinatorへの指定に従い未実施のため、受け入れ条件の達成は未確認です。

## 変更Path

- src/control-server/request/request-plan-control.ts
- src/control-server/persistence/task-plan-repository-contract.ts
- src/control-server/persistence/task-plan-repository.ts
- src/control-server/persistence/task-plan-repository-storage.ts
- tests/unit/awop-09-21-c2-request-plan-control.test.ts
- tests/integration/awop-09-21-c2/request-plan-control.test.ts

## 検証

- git diff --check -- src/control-server/request/request-plan-control.ts src/control-server/persistence/task-plan-repository-contract.ts src/control-server/persistence/task-plan-repository.ts src/control-server/persistence/task-plan-repository-input.ts src/control-server/persistence/task-plan-repository-storage.ts tests/unit/awop-09-21-c2-request-plan-control.test.ts tests/integration/awop-09-21-c2/request-plan-control.test.ts tests/unit/awop-04-03-r9-task-plan-proposal-graph.test.ts tests/integration/awop-04-03-r9-task-plan-proposal-graph.test.ts: 成功。
- Unit・型検査・Lint・実DB Integration: タスク契約に従い未実行。Coordinatorによるまとめた検証が必要。

## Findings

- 報告（未検証）: 並行作成時にRepositoryが既存Planを返す経路ではCREATEDと誤分類されるため、Request Planからの作成では既存Planを競合として再読込・照合するようにしました。
- 報告（未検証）: 既存の省略ID実DB回帰ケースに加え、同一・異なる依存グラフの並行作成、重複・部分書き込み、および無関係なストレージ障害の伝播を確認するケースを追加しました。これらの実行結果は未確認です。

## Follow-up

- Coordinatorは指定されたgrouped unit・typecheck・lintと、専用の隔離DBを使うIntegration Gateを実行してください。
