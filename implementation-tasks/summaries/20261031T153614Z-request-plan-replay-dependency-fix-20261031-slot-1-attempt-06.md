# request-plan-replay-dependency-fix-20261031 実行Summary

- Task: request-plan-replay-dependency-fix-20261031
- Worker: slot-1
- Attempt: 518872a4-1184-4904-83fe-2a142771978d
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-10-31T15:36:14.714Z

## 実行結果

既存差分を保持し、同内容のTaskが複数ある場合に生成IDの一致を優先して永続Taskへ一対一に対応付けるよう修正した。ID省略時の再送・依存変更と、workflowSourceを伴う永続グラフ再送の実DB回帰ケースを追加した。

## 変更Path

- src/control-server/persistence/task-plan-repository-contract.ts
- src/control-server/persistence/task-plan-repository-storage.ts
- src/control-server/persistence/task-plan-repository.ts
- src/control-server/request/request-plan-control.ts
- tests/integration/awop-04-03-r9-task-plan-proposal-graph.test.ts
- tests/integration/awop-09-21-c2/request-plan-control.test.ts
- tests/unit/awop-09-21-c2-request-plan-control.test.ts

## 検証

- git diff --check -- src/control-server/request/request-plan-control.ts src/control-server/persistence/task-plan-repository-contract.ts src/control-server/persistence/task-plan-repository.ts src/control-server/persistence/task-plan-repository-input.ts src/control-server/persistence/task-plan-repository-storage.ts tests/unit/awop-09-21-c2-request-plan-control.test.ts tests/integration/awop-09-21-c2/request-plan-control.test.ts tests/unit/awop-04-03-r9-task-plan-proposal-graph.test.ts tests/integration/awop-04-03-r9-task-plan-proposal-graph.test.ts: 成功。
- 単体テスト、型検査、Lint、実DB統合テスト: 実行していない。タスク契約によりCoordinatorがまとめて実行する。

## Findings

- 報告（未検証）: 既存のworkflow統合テストには、実際のAdmissionによる同一Planの再送と、古いrestoreGenerationを含む拒否・ロールバックのケースがある。今回追加したworkflowSourceのグラフ比較ケースはAdmission自体をスタブ化しており、実DBでの実行は未確認。
- 報告（未検証）: 変更した処理とテストは既存ファイル内に配置した。今回の変更で不要になったコードの削除はない。

## Follow-up

- Coordinatorは指定のグループ化された単体テスト、型検査、Lint、および隔離された実DB統合テストを実行し、追加ケースを含む結果を確認してください。
