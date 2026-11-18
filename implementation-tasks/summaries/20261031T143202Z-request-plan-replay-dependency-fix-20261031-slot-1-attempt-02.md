# request-plan-replay-dependency-fix-20261031 実行Summary

- Task: request-plan-replay-dependency-fix-20261031
- Worker: slot-1
- Attempt: 2c6c98f5-78c4-4316-a953-41e469dd1ff7
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-10-31T14:32:02.757Z

## 実行結果

Request Plan再送時の依存グラフ照合を実装し、同一インスタンスと再起動後の回帰テストを追加した。永続グラフはProject・Request・Contractで限定した単一クエリで照合し、照合できない場合は再送を拒否する。実DB統合テストはCoordinatorによる実行待ち。

## 変更Path

- src/control-server/request/request-plan-control.ts
- src/control-server/persistence/task-plan-repository-contract.ts
- src/control-server/persistence/task-plan-repository.ts
- tests/unit/awop-09-21-c2-request-plan-control.test.ts
- tests/integration/awop-09-21-c2/request-plan-control.test.ts

## 検証

- npm run typecheck:control-plane-tests: 成功。実行中にローカルグラフ比較のソート処理を追加したため、その最終変更を含む再確認はCoordinatorに委ねる。
- node --import ./node_modules/jiti/lib/jiti-register.mjs --test tests/unit/awop-09-21-c2-request-plan-control.test.ts: 失敗。既存の@/ import aliasを解決できず、テスト本体の実行前に停止した。
- git diff --check -- src/control-server/request/request-plan-control.ts src/control-server/persistence/task-plan-repository-contract.ts src/control-server/persistence/task-plan-repository.ts tests/unit/awop-09-21-c2-request-plan-control.test.ts tests/integration/awop-09-21-c2/request-plan-control.test.ts: 成功。

## Findings

- 報告（未検証）: 実DBでのグラフ比較、再起動後の再送、重複副作用の防止は未検証。
- 報告（未検証）: 既存の多数の未コミット差分を保持した。

## Follow-up

- Coordinatorは最終差分に対して既存のグループ単体テスト・型検査・lint、および専用分離DBでの統合テストを実行してください。
