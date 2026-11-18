# native-error-map-fixture-digest-20261102 実行Summary

- Task: native-error-map-fixture-digest-20261102
- Worker: slot-1
- Attempt: 4b166b4d-fe21-487e-a26c-07147d38d834
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-01T19:23:38.235Z

## 実行結果

正の統合テストで、seeded contract と verification snapshot に同じ有効な SHA-256 形式の digest を設定しました。既存の差分、content evidence、セキュリティチェック、アサーションは保持しました。

## 変更Path

- tests/integration/awop-08-07-c1-baseline-apply.test.ts

## 検証

- shasum -a 256 tests/integration/awop-08-07-c1-baseline-apply.test.ts: 変更前のハッシュが指定値 e14fc98191b98655d0eb4990f3b54454929c5bf120eaaeef8b4b85fc3bd40074 と一致。
- npx eslint tests/integration/awop-08-07-c1-baseline-apply.test.ts: 成功。
- git diff --check: 成功。

## Findings

- 報告（未検証）: 実DBでのワークフロー到達と成功は未検証です。契約に従い DB コマンドは実行していません。

## Follow-up

- Coordinator が指定の grouped isolated database suite を再実行してください。
