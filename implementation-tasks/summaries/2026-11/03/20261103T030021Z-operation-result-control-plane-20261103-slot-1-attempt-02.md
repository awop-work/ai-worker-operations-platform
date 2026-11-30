# operation-result-control-plane-20261103 実行Summary

- Task: operation-result-control-plane-20261103
- Worker: slot-1
- Attempt: 07bd0059-9518-4865-8869-4c4913eb2146
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-03T03:00:21.137Z

## 実行結果

Protocol の明示的な validation result への移行を確認し、コマンドの Digest 対象のプロパティ順序と Integration Test の区別可能な失敗判定を復元した。

## 変更Path

- src/control-server/request/supervisor/requester-runner-supervisor-dispatch.ts
- src/control-server/request/supervisor/requester-runner-supervisor-result-ingress.ts
- tests/unit/awop-03-02-requester-runner-supervisor-contract.test.ts
- tests/integration/awop-04-12/stale-duplicate-workflow-faults.test.ts

## 検証

- npm run typecheck:web:run: 指定された Protocol ビルドを使う隔離スナップショットで成功。
- 対象2テストの TypeScript コンパイルと import alias 変換、supervisor unit test: 成功。Unit test は13件すべて通過。Integration fixture もコンパイルを通過した。
- npx eslint src/control-server/request/supervisor/requester-runner-supervisor-dispatch.ts src/control-server/request/supervisor/requester-runner-supervisor-result-ingress.ts tests/unit/awop-03-02-requester-runner-supervisor-contract.test.ts tests/integration/awop-04-12/stale-duplicate-workflow-faults.test.ts: 成功。
- git diff --check: 成功。
- node --import ./node_modules/jiti/lib/jiti-register.mjs --test tests/unit/awop-03-02-requester-runner-supervisor-contract.test.ts: 直接実行は既存の import alias を解決できず失敗。その後、コンパイル済みテスト経路で成功。
- npm run typecheck:control-plane-tests / npm run build:control-plane-tests:compiled: 全対象の処理を中断し、対象2テストに絞ったコンパイルで検証した。

## Findings

- 報告（未検証）: 指定された4ファイル、Protocol ソース、および元の Integration fixture の SHA256 は指定値と一致した。
- 報告（未検証）: 既存のコマンド再送は、生成時と再構築後の payload のプロパティ順序が異なるため、同一入力でも Digest 不一致で拒否される。既存のハッシュ挙動は変更していない。
- 報告（未検証）: 実 DB Integration Test は実行していない。

## Follow-up

- 最終バッチで専用 Test DB を使い、CI の workflow database gate に含まれる stale-duplicate-workflow-faults Integration Test を実行する。
- 最終バッチで Protocol、Control Plane、Runner 間の結果・コマンド再送と互換性を検証し、既存のコマンド再送問題を別途判断する。
