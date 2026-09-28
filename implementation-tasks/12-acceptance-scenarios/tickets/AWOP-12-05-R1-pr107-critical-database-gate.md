# AWOP-12-05-R1: PR #107 Critical Database Gate登録

- 状態：DONE
- 優先度：P1
- 見積もり：1人日（PRレビュー修正。親Ticketの標準工数へ二重計上しない）
- 種別：PRレビュー修正Follow-up
- 対応要件：[12 受け入れシナリオ](../../../requirements/12-acceptance-scenarios.md) §20 AC-08
- 対応AC：AWOP-12-05-C0のAC-08 DB Integration Test
- 親チケット：AWOP-12-05
- 対象Ticket：[AWOP-12-05-C0](./AWOP-12-05-C0-offline-runner-binding.md)
- 対象PR：`awop-control-plane` #107
- 依存：AWOP-12-05-C0

## PR Snapshot

- Repository：`awop-control-plane`
- Base：`9f1a3156ee5920771f2bf21593c6e37d06d8793d`
- Source branch：`delivery/awop-12-05-control-plane-20260929`
- Review対象Head：`7721269fd9d97d99cd40d60adfae33f2e01fe11b`
- 指摘：Critical／scheduled Database GateがC0 Integration Testを実行しない
- 最初のGate実行：run `36456296748`。対象Testが22 pass／1 fail／0 skipとなり、Cleanupで`project_automation_settings`の外部キー制約に違反した
- 修正Head：`34a235d6505ef053595fb25279bb9654d6b20377`
- 更新後CI：run `36458106410`、Critical Database Gate job `109054113341`が成功。対象のoffline Runner Testを含む23 pass／0 fail／0 skip

## レビュー判定

AWOP-12-05-C0は専用Test DBで二Runner間の非移行を検証するが、PR #107のCI設定はTestを通常checkへ含めず、Critical Database Gateとscheduled Database Gateのどちらにも登録していない。PRのCIがこの受け入れTestを実行するとの記載も、現在のGate構成では成立しない。

既存Testを毎PRのCritical Database Gateへ登録したところ、専用DB実行でTest CleanupがProjectを`project_automation_settings`より先に削除し、外部キー制約に違反することも判明した。C0の既存Write Scope内でTest Cleanupの順序を直し、残存件数検査へ同Tableを加える。製品Sourceの変更は不要。

## 目的

AWOP-12-05-C0の二Runner非移行Integration Testを、`awop-control-plane`の毎PR Critical Database Gateから専用Test DB上で実行する。

## Write Scope

- `awop-control-plane/.github/workflows/ci.yml`
- `awop-control-plane/tests/integration/awop-12-05-c0/offline-runner-binding.test.ts`
- `implementation-tasks/12-acceptance-scenarios/tickets/AWOP-12-05-R1-pr107-critical-database-gate.md`
- `implementation-tasks/12-acceptance-scenarios/README.md`
- `implementation-tasks/EXECUTION_ORDER.md`

Scheduled Product Database Gateへの重複登録、他のTest／製品Source、Package設定、PRへの返信、Mergeは対象外とする。Critical Database Gateは毎PR実行されるため、このGateのみを対象とする。

## 対象

- [x] 既存のC0 Integration TestをCritical Database Gateの`test-files`へ追加する
- [x] 専用DB初期化、逐次実行、Test後Cleanupを既存Gateから引き継ぐ
- [x] CleanupでProject依存の`project_automation_settings`を先に削除し、残存件数を検査する
- [x] 更新後のPR CIで対象Testの実行結果とDatabase Gate完了を確認する

## 対象外

- Control Plane製品Source、Schema、Migration、他のTestの変更
- Scheduled Database Gateへの重複登録
- AWOP-12-05-C0の要件・受け入れ条件の変更
- PRへのレビュー返信、Merge

## 受け入れ条件

- [x] Critical Database Gateが`tests/integration/awop-12-05-c0/offline-runner-binding.test.ts`を毎PR実行する
- [x] PR #107更新後のCIで対象Testが専用DB上で非Skip成功し、Database Gate全体も成功する
- [x] C0 Testの生成Data（`project_automation_settings`を含む）がCleanupされ、Test DBに残存しない
- [x] 変更がWrite Scope内で、`git diff --check`が成功する

## 検証

- [x] CI YAML上のCritical Database Gate登録を確認
- [x] 更新後PR CIのC0 Integration Test pass／skip件数を確認（run `36458106410`：23 pass／0 fail／0 skip。C0対象caseもpass）
- [x] Database GateのReportでCleanup完了を確認（Testの`finally`でCleanupを実行し、`project_automation_settings`を含む残存行が0件）
- [x] `git diff --check`

## 実装メモ

`RUN_DATABASE_INTEGRATION=0`の通常checkを変更せず、既存Critical Database Gateの専用DB・reset・逐次実行経路を使った。run `36458106410`で対象Testの非Skip成功、Cleanup、Database Gate全体の成功を確認し、本Ticketを`DONE`とする。
