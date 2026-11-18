# request-plan-replay-dependency-fix-20261031 実行Summary

- Task: request-plan-replay-dependency-fix-20261031
- Worker: slot-1
- Attempt: 641b1db4-b450-47cc-8466-8948f955f096
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-10-31T16:45:20.787Z

## 実行結果

正規化後の Task ID 衝突を Plan 照合・作成前に拒否し、永続グラフ照合も重複 ID と不完全な一対一対応を拒否するようにした。ローカル、永続 Repository、再起動後の回帰ケースと、Project ロック上の待機を確認する Runner 結果の並行ケースを追加した。

## 変更Path

- src/control-server/request/request-plan-control.ts
- src/control-server/persistence/task-plan-repository-storage.ts
- tests/unit/awop-09-21-c2-request-plan-control.test.ts
- tests/integration/awop-09-21-c2/request-plan-control.test.ts
- tests/integration/request-intake-conversation.test.ts

## 検証

- git diff --check -- src/control-server/request/request-plan-control.ts src/control-server/persistence/task-plan-repository-storage.ts tests/unit/awop-09-21-c2-request-plan-control.test.ts tests/integration/awop-09-21-c2/request-plan-control.test.ts tests/integration/request-intake-conversation.test.ts: 成功

## Findings

- 報告（未検証）: 既存の変更と Runner 結果テストを維持した。変更は既存の判断箇所とテストに収め、ファイル分割は行っていない。
- 報告（未検証）: 型検査、Lint、Unit Test、実 DB Integration Test は契約に従い実行していない。追加した並行テストを含む実行結果は未確認。

## Follow-up

- Coordinator が指定されたグループ検証と分離された実 DB Integration Test を実行する。
