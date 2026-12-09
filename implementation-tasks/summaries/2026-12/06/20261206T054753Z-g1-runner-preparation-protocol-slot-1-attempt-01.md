# g1-runner-preparation-protocol 実行Summary

- Task: g1-runner-preparation-protocol
- Worker: slot-1
- Attempt: 4014dcfb-e348-4b4d-909a-7edb931a9427
- Outcome: partial
- Execution Repository: protocol
- Updated At: 2026-12-06T05:47:53.368Z

## 実行結果

準備専用要求をSchemaと仕様文書に追加しました。生成物への反映と対象validatorの検証は、既存の対象外変更を生成器が取り込むため保留しました。

## 変更Path

- schemas/runner/availability.schema.json
- spec/rules/runner-session.md

## 検証

- npm run typecheck: 成功。ただし生成物を更新していない現Snapshotの検証。
- git diff --check: 成功。
- 正式TypeScript・Rust生成器を一時ディレクトリで実行: 成功。Rustは対象DTOのみ差分。TypeScriptはrunner.ts、schemas.ts、validators.tsに差分が生じ、後二者には既存のfinalizer Schema変更も含まれる。

## Findings

- 報告（未検証）: 開始時のavailability.schema.jsonのblobは指定値e0ab5a713a97ce092742bf7b0567273f54648b9cと一致した。
- 報告（未検証）: 生成型とvalidatorは未反映であり、新規要求のTS・Rustでの受理と不正入力の拒否は未検証。

## Follow-up

- 既存のfinalizer変更と生成物の所有者が競合しない統合Snapshotを用意し、bindings/typescript/src/generated/runner.ts、schemas.ts、validators.tsとcrates/awop-protocol/src/wire/dto/runner_availability.rsを正式生成器で反映した上で、対象validatorを検証してください。
