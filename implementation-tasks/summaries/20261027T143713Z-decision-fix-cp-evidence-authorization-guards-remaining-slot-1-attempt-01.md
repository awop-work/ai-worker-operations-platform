# decision-fix-cp-evidence-authorization-guards-remaining 実行Summary

- Task: decision-fix-cp-evidence-authorization-guards-remaining
- Worker: slot-1
- Attempt: 6f888d32-c4f0-4b00-9c00-c6bd396bd264
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-10-27T14:37:13.037Z

## 実行結果

Claim と最新 Execution のガードを identity、eligibility、binding、generation／attempt のまとまりに整理しました。条件の評価順と拒否理由を維持しています。対象スイートは成功しましたが、scratch 内の git diff --check は Git リポジトリがないため実行できず、検証条件を完全には満たしていません。

## 変更Path

- src/control-server/persistence/command-outbox/command-result-authorization.ts

## 検証

- npm run build: 隔離 scratch の現在の Protocol で成功。
- ./node_modules/.bin/tsc -p tsconfig.result-authorization-scratch.json && npm run rewrite:imports -- --root-dir . --out-dir dist/control-plane-tests && JITI_TSCONFIG_PATHS=false node --import ./node_modules/jiti/lib/jiti-register.mjs --test dist/control-plane-tests/tests/unit/awop-09-02-C1-result-replay-stale-guard.test.js: 隔離 scratch で strict compile と対象スイートが成功。12 passed、0 failed、0 skipped。
- ./node_modules/.bin/eslint src/control-server/persistence/command-outbox/command-result-authorization.ts tests/unit/awop-09-02-C1-result-replay-stale-guard.test.ts: 隔離 scratch で成功。
- git diff --check: 実行リポジトリでは成功。隔離 scratch では Git メタデータがないため失敗（exit 129）。

## Findings

- 報告（未検証）: 対象ファイル SHA-256: 変更前 e5d4aba2a23c6a0594ac88a00456f8a3595e17c04fe38544a3497e187b8a8b82、変更後 b6331937e3908ca6c39ddccaee272a68a8edc725bb083dfeb51cdc4019ddeb51。
- 報告（未検証）: 既存テスト SHA-256: 38132792597cbe714bef088ccae0d3819e8ce3c65873bbe51e543e17c6b17cfc。追加テストなし。既存スイートは replay、stale generation、最新 Claim／Execution を検証している。
- 報告（未検証）: scratch の Protocol common、browser-api、runner-api 配下の TypeScript ファイルについて、パス順の個別 SHA-256 一覧をさらに SHA-256 した値: 018cbce52b486667c6ae4960fc00a89fbf0d3eec6a37901e8ec0a3a782772ba0。
- 報告（未検証）: ファイル全体と呼び出し元を確認し、transaction-bound authorization の同一箇所にガードを残した。分割なし。置換により不要になったコードはない。

## Follow-up

- Coordinator で専用実 DB の result authorization と browser の検証を実施する。
- scratch 内での git diff --check 要件を満たすため、Git メタデータを備えた隔離環境で再確認する。
