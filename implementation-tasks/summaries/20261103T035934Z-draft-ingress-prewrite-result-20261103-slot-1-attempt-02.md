# draft-ingress-prewrite-result-20261103 実行Summary

- Task: draft-ingress-prewrite-result-20261103
- Worker: slot-1
- Attempt: 0bb661cf-fef9-4dc5-b2cb-fd80d6d2a930
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-03T03:59:34.144Z

## 実行結果

Draft のトランザクション開始前の拒否を固定理由 INVALID・STALE・SCOPE で返し、修正済み Result の再送を可能にした。トランザクション開始後の不明な永続化失敗は従来どおり記録し、再実行を防ぐ。

## 変更Path

- src/control-server/request/supervisor/requester-runner-supervisor-result-ingress.ts
- src/control-server/persistence/contract-draft/contract-draft-contract.ts
- src/control-server/persistence/contract-draft/contract-draft-repository.ts
- tests/unit/awop-03-03-D1-contract-draft-lifecycle.test.ts

## 検証

- npm run typecheck:web:run: 成功。分離スナップショットで実行。
- npm run typecheck:repository-remaining: 成功。分離スナップショットで実行。
- npm run build:import-alias-tool && npm run build:control-plane-tests:compiled: 成功。分離スナップショットで実行。最後のテストケース拡充前に開始したビルド。
- JITI_TSCONFIG_PATHS=true node --import ./node_modules/jiti/lib/jiti-register.mjs --test tests/unit/awop-03-03-D1-contract-draft-lifecycle.test.ts tests/unit/awop-03-02-requester-runner-supervisor-contract.test.ts: 成功：30件、失敗・skip なし。修正済み再送、偽装例外と throwing getter、曖昧な永続化失敗を含む。
- npx eslint src/control-server/request/supervisor/requester-runner-supervisor-result-ingress.ts src/control-server/persistence/contract-draft/contract-draft-contract.ts src/control-server/persistence/contract-draft/contract-draft-repository.ts tests/unit/awop-03-03-D1-contract-draft-lifecycle.test.ts: 成功。
- git diff --check: 成功。
- npm run typecheck:control-plane-tests: 同じ対象をコンパイルするビルドと同時実行していたため中断。単独コマンドとしては未完了。
- node --import ./node_modules/jiti/lib/jiti-register.mjs --test tests/unit/awop-03-03-D1-contract-draft-lifecycle.test.ts tests/unit/awop-03-02-requester-runner-supervisor-contract.test.ts: 失敗：テスト用 import alias を解決できず実行前に終了。その後 JITI_TSCONFIG_PATHS=true で再実行し成功。

## Findings

- 報告（未検証）: SHA-256 ingress: 1a05aa9948e5858d61c69a0cf5675109ce9d1ef56a44f91d15bc5d8a0bebc9f7
- 報告（未検証）: SHA-256 draft contract: 5512ed5345c0d3184c62b622fe159804f84ab650812d29a55f8fdfe074158293
- 報告（未検証）: SHA-256 draft repository: cbea1c5054ccfd66af602b7635d36f1cd4ef5116bb325a330642a6035990a424
- 報告（未検証）: SHA-256 Draft unit test: f33421e70ffdc7df6f424cad4a7ac906a0a732d7596642cae098a0a8dbfef5ec
- 報告（未検証）: 実 DB・IPC 検証は指定どおり実行していない。

## Follow-up

- 最終バッチで実 DB・IPC 検証を実施する。
