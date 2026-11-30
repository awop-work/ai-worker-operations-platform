# request-plan-historical-duplicate-replay-fix-20261101 実行Summary

- Task: request-plan-historical-duplicate-replay-fix-20261101
- Worker: slot-1
- Attempt: 650c0412-1461-4b3f-85c3-649219c52fe5
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-01T00:47:10.014Z

## 実行結果

ローカルと永続化の replay 照合で、依存先の対応が確定している場合に依存関係を使って同一属性の旧 Task ID を区別するよう修正した。既存の ID 優先、1 対 1 対応、グラフ全体の最終検証を維持した。

## 変更Path

- src/control-server/persistence/task-plan-repository-storage.ts
- src/control-server/request/request-plan-control.ts
- tests/unit/awop-09-21-c2-request-plan-control.test.ts
- tests/integration/awop-09-21-c2/request-plan-control.test.ts

## 検証

- JITI_TSCONFIG_PATHS=false node --import ./node_modules/jiti/lib/jiti-register.mjs --test [local path omitted] 一時ディレクトリにコンパイルし import alias を変換した対象単体テストは 67 件成功、失敗・skip なし。
- ./node_modules/.bin/tsc -p [local path omitted] --noEmit: 変更した単体・統合テストとその依存を対象とする限定型検査に成功。
- npx eslint src/control-server/persistence/task-plan-repository-storage.ts src/control-server/request/request-plan-control.ts tests/unit/awop-09-21-c2-request-plan-control.test.ts tests/integration/awop-09-21-c2/request-plan-control.test.ts: 成功。
- git diff --check: 成功。
- node --import ./node_modules/jiti/lib/jiti-register.mjs --test tests/unit/awop-09-21-c2-request-plan-control.test.ts: 直接実行は @/ import alias を解決できず失敗。その後、コンパイル済みテストで成功を確認。
- npm run typecheck:control-plane-tests: 同時実行の負荷を避けるため中断。限定型検査は成功。

## Findings

- 報告（未検証）: 変更依存関係の拒否を新規テストで確認し、既存の生成 ID と明示 ID の衝突テストも成功した。候補探索は確定済み依存先による絞り込みで、組合せ探索を導入していない。
- 報告（未検証）: 入力検証は依存先を現提案の明示 ID に制限する。永続化照合には別の呼び出し元があるため、依存先が未確定の場合は従来の安全側の照合を維持した。
- 報告（未検証）: 既存ファイルへの局所変更と分割を比較し、同じ照合判断を離さないため分割しなかった。変更で不要になった旧経路は確認済みで削除対象なし。開始時から存在した他の変更は保持した。

## Follow-up

- 指定に従い PostgreSQL テストは実行していない。追加した永続化ケースを含め、Coordinator による分離 DB 検証と全体型検査を実施してほしい。
