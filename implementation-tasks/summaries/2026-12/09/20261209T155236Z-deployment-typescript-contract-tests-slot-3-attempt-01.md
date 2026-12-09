# deployment-typescript-contract-tests 実行Summary

- Task: deployment-typescript-contract-tests
- Worker: slot-3
- Attempt: 4f863147-27ec-49e6-ae4c-c19bbc77297a
- Outcome: partial
- Execution Repository: spec
- Updated At: 2026-12-09T15:52:36.534Z

## 実行結果

対象5ファイルのうち2ファイルをRust統合テストへ移行しました。残る3ファイルの移行と削除は未完了です。コミットはしていません。

## 変更Path

- scripts/deployment/migration-verification.test.ts
- scripts/deployment/rollback-recovery-policy.test.ts
- tools/awop-ops/tests/deployment_contracts.rs

## 検証

- tools/awop-ops/cargo test --test deployment_contracts --test recovery_cli: 成功: deployment_contracts 2件、recovery_cli 2件
- git diff --check: 成功

## Findings

- 報告（未検証）: migration-verification.test.ts のStagingビルド方式、OAuth資格情報、成果物識別、検証とMigration計画の順序、Rust preflight、直接配布、Migrationディレクトリの検査をdeployment_contracts.rsへ移しました。
- 報告（未検証）: rollback-recovery-policy.test.ts のMigration宣言とSafety Worker設定の検査をdeployment_contracts.rsへ移しました。復旧判断とバックアップGateは既存recovery_cli.rsでも検証されています。
- 報告（未検証）: awop-runtime.test.ts、production-workflow.test.ts、workflow-runtime-package.test.ts は実行fixtureを含むため、同等のRust検査を作成できておらず残しています。起動、Production Gate、通知元と版、資格情報の利用順、Web成果物・記録の互換性について、今回の移行完了を主張できません。
- 報告（未検証）: 既存の別担当差分は保持しました。deployment_contracts.rsは新規統合テストとして配置し、既存recovery_cli.rsは変更していません。

## Follow-up

- 残る3ファイルの実行fixtureと静的検査をRustへ移し、同等性を確認してから削除してください。
- Coordinatorは担当範囲のCIとpackage.jsonの参照を集約してください。
