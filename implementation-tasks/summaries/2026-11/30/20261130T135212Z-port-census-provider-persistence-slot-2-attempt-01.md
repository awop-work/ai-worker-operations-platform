# port-census-provider-persistence 実行Summary

- Task: port-census-provider-persistence
- Worker: slot-2
- Attempt: fcde3db2-479c-4402-94cf-539a34b572a1
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-30T13:52:12.778Z

## 実行結果

指定された2版の実装を読み取り専用で照合した。26d9455では対象3表の保存リポジトリは存在するが、設定HTTP APIやworker結果受領への接続は確認できない。81a55d6のRust設定APIも対象データを返さず、worker結果受領は別の監査表を使用する。

## 変更Path

- なし

## 検証

- git grep / git show 26d9455 81a55d6 -- src crates/awop-control-plane prisma tests: 対象版のソースと既存テストを静的に確認。テストは実行していない。Gitは一時キャッシュ作成不可の警告を出したが、参照結果は取得できた。

## Findings

- 報告（未検証）: project_provider_permissions: 26d9455の src/control-server/persistence/provider-permission-repository.ts:859,892,1231 にはauthorize、read、revokeの保存処理があるが、対象srcとtestsでcreateProviderPermissionRepositoryの呼び出しは見つからなかった。設定read repositoryは同表をfindManyし内部providersを組み立てる（src/control-server/persistence/project-settings-read-repository.ts:594,737）が、設定HTTP serializerはprovidersを受け入れても出力しない（src/app/api/projects/[projectId]/settings/route-serialization.ts:358）。したがって旧設定APIでこの表の新規作成や既存行の表示はできない。81a55d6のRust設定readも同表を問い合わせず、providers自体を返さない（crates/awop-control-plane/src/browser_project_settings.rs:63,101,134）。空配列の固定応答ではなくフィールド省略である。
- 報告（未検証）: runner_provider_account_permissions: 26d9455の同permission repositoryにはauthorizeRunnerOwner、read、revokeがあるが、前記factoryの利用箇所は見つからなかった。設定read repositoryはactive runner bindingのownerに限定して同表を読み、providerごとにALL/SOME/NONEを内部集計する（src/control-server/persistence/project-settings-read-repository.ts:600,634,731）。ただしHTTP serializerはprovidersを落とすため、旧設定APIで新規作成や既存行の表示はできない。81a55d6のRust設定APIも同表を参照せずprovidersを省略する（crates/awop-control-plane/src/browser_project_settings.rs:115,134）。
- 報告（未検証）: execution_policy_snapshots: 26d9455の src/control-server/persistence/provider-permission/execution-policy-snapshot-repository.ts:518,554,617 に既存行のreadと、同一executionの既存値を照合したうえでのcapture/createがある。しかしcreateExecutionPolicySnapshotRepositoryの呼び出しは対象srcとtestsで見つからず、設定APIやworker結果受領に接続された保存・読出しとは言えない。81a55d6のRustには対象表の実行時read/captureは見つからず、project_deletion.rs:455の削除対象としての参照はある。旧APIでsnapshotを新規作成または表示できる根拠もない。
- 報告（未検証）: worker結果受領の実経路: 26d9455は src/control-server/runner-transport/task-transport.ts:1842,1849,2810 で対象AI_CLI結果のprovider/adapter等を検証し、対象3表とは別のexecution_provider_auditsに固定policy version PROJECT_PROVIDER_PERMISSION_NOT_REQUIRED_V1を保存する。81a55d6も crates/awop-control-plane/src/runner_task_plain_result.rs:168 と runner_task_provider_audit.rs:9,36,71,89 で同種の結果を検証し、同じ固定versionを別の監査表へ保存する。固定値は監査policy versionであり、対象3表の空配列応答ではない。
- 報告（未検証）: 既存試験の具体例: 26d9455の tests/integration/awop-09-04-c2-i1-project-runner-settings-read-api.test.ts:204,218 は両permission表にSQLで行を挿入し、:361,376 で設定routeを呼びHTTP bodyにprovidersがないことを検証する。:406は内部repositoryのprovidersを直接確認する。tests/integration/awop-09-06-provider-permission-records.test.ts:91 と awop-09-06-policy-version-revocation-audit.test.ts:88 の該当テストは専用DB設定の検査であり、表の保存操作を検証していない。

## Follow-up

- なし
