# request-plan-replay-dependency-fix-20261031 実行Summary

- Task: request-plan-replay-dependency-fix-20261031
- Worker: slot-1
- Attempt: fe1642c6-360f-4c93-885f-4da30c08ec5b
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-10-31T15:48:41.148Z

## 実行結果

Runner 結果のトランザクション経路を調査しましたが、修正と必要な回帰テストは未実装です。既存差分を保護し、ファイルは変更していません。

## 変更Path

- なし

## 検証

- git diff --check -- src/control-server/request/request-plan-control.ts src/control-server/persistence/task-plan-repository-contract.ts src/control-server/persistence/task-plan-repository.ts src/control-server/persistence/task-plan-repository-storage.ts tests/integration/request-intake-conversation.test.ts: 成功。対象の既存差分に空白エラーはありません。
- grouped unit/type/lint および実 DB integration: 未実行。タスク契約では Coordinator が編集後に実行する指定です。

## Findings

- 報告（未検証）: restoreGeneration を伴う Runner 結果はトランザクション内の createInitialTaskPlan を通り、通常経路の matchesDependencyGraph を使用しません。
- 報告（未検証）: persistPlan の既存 Plan 分岐は Task ID を厳密に照合するため、過去に受理した省略 ID の Task と今回の生成 ID が異なる場合を扱えません。
- 報告（未検証）: 既存 Plan に対しても workflow admission を同じトランザクション内で実行する必要があります。現在の create 戻り値だけでは、呼び出し元が作成と再送を区別できません。

## Follow-up

- 共有グラフ照合から proposal 順の永続 Task ID を取得し、既存の workflow admission に渡す実装と、作成・再送の内部結果および競合変換を追加してください。
- 実際の Runner admission を通る同一・変更グラフ、過去の省略 ID、並行作成と部分書き込み防止の回帰テストを追加し、Coordinator が指定の grouped checks と専用 DB integration を実行してください。
