# request-plan-replay-dependency-fix-20261031 実行Summary

- Task: request-plan-replay-dependency-fix-20261031
- Worker: slot-1
- Attempt: ce018777-bfd6-4677-8cfb-b6edc5873688
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-10-31T15:17:26.145Z

## 実行結果

永続化済み Task の内容と依存関係を単一クエリで照合し、省略された Task ID を一意に対応付ける処理を追加しました。作成競合後にグラフが異なる場合は Request Plan の conflict を返し、その他のエラーは伝播するようにしました。ただし、並行作成の実 DB 回帰ケースと実行検証が残っています。

## 変更Path

- src/control-server/persistence/task-plan-repository-contract.ts
- src/control-server/persistence/task-plan-repository.ts
- src/control-server/request/request-plan-control.ts
- tests/unit/awop-09-21-c2-request-plan-control.test.ts
- tests/integration/awop-09-21-c2/request-plan-control.test.ts

## 検証

- git diff --check -- src/control-server/request/request-plan-control.ts src/control-server/persistence/task-plan-repository.ts src/control-server/persistence/task-plan-repository-contract.ts tests/unit/awop-09-21-c2-request-plan-control.test.ts tests/integration/awop-09-21-c2/request-plan-control.test.ts: 成功
- テスト・型検査・Lint・実 DB 検証: タスク契約に従い未実行。Coordinator が実行予定。

## Findings

- 報告（未検証）: 開始時の request-plan-control.ts の SHA-256 は指定値と異なり、作業領域には多数の既存差分がありました。既存差分を保持して対象範囲のみ編集しました。
- 報告（未検証）: 省略 ID の一致・依存関係変更について実 DB 回帰ケースを追加しましたが、未実行です。
- 報告（未検証）: 同一・異なるグラフの並行作成と部分書き込みなしを検証する実 DB ケースは未追加です。

## Follow-up

- 並行作成の実 DB 回帰ケースを追加し、同一・異なるグラフの結果と部分書き込みがないことを確認してください。
- Coordinator は変更後の grouped unit、型検査、Lint、および専用の分離 DB integration を実行してください。
