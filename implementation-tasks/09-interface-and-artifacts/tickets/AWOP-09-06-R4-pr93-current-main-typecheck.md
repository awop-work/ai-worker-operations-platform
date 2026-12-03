# AWOP-09-06-R4: PR #93 current main Typecheck／Unit Test整合

- 状態：DONE
- 優先度：P0
- 見積もり：1人日
- 対応要件：`requirements/09-interface-and-artifacts.md` 15.4、`requirements/10-deployment-and-quality.md` 18.1
- 親チケット：AWOP-09-06
- 依存：C0、C1、R1、R2、R3、現行`origin/main`、PR #93 CI失敗

## 目的

PR #93のcurrent main統合CIで検出された09-06 Unit Testの型不整合を、Project-scoped Provider Permission契約を弱めずに解消する。現行`origin/main`をPR Branchへ統合し、Project Context／`projectId`を既存Fixtureと呼出しへ明示的に接続する。

## Write Scope

- `tests/unit/awop-09-06-policy-version-revocation-audit.test.ts`
- `tests/unit/awop-09-06-provider-permission-records.test.ts`
- `implementation-tasks/summaries/tickets/09-interface-and-artifacts/AWOP-09-06-R4/` のうち担当Workerが本Ticket用に新規作成するSummaryだけ

`src/**`、`prisma/**`、Migration、Provider Permission実装、他TicketのTest、Ticket状態、`implementation-tasks/README.md`、`implementation-tasks/EXECUTION_ORDER.md`は変更しない。Project Context／`projectId`をoptionalへ戻す、型検査を無効化する、テストだけで認可経路を迂回する変更は禁止する。Token、Credential、環境値、Raw Log、ローカル絶対Pathを結果へ出さない。

## 対象

- [x] 現行`origin/main`をPR #93のBranchへ統合し、統合後の失敗箇所を再現する。
- [x] current mainで必須化されたProject ContextをPolicy／Audit Unit Fixtureの正本入力へ反映し、Project-scoped Provider Permissionの型と期待結果を維持する。
- [x] 変更後のUnit TestとTypecheckが、Project A／B境界およびContext欠落時の拒否契約を弱めずに通ることを確認する。

## 受け入れ条件

- [x] 現行`origin/main`統合がConflictなしで完了し、PR Branchの既存R1〜R3差分を失わない。
- [x] `tests/unit/awop-09-06-policy-version-revocation-audit.test.ts` と `tests/unit/awop-09-06-provider-permission-records.test.ts` のFixture／呼出しが、必須`projectContext`と`projectId`をProject-scoped契約どおり渡す。
- [x] Project Contextを省略可能にする変更、Provider／Account境界を外す変更、独立Principal発行で下流を迂回する変更がない。
- [x] 対象Unit Testが非Skipで成功し、`npx tsc -p tsconfig.spikes.json --noEmit --pretty false` が成功する。
- [x] `git diff --check`と対象Lintが成功し、変更後PR #93のBuild／Lint／Typecheck／Unit Testがすべて成功する（Coordinatorが確認）。

## 検証

- [x] `git merge-tree`または同等のConflict確認、対象Unit Test、`npx tsc -p tsconfig.spikes.json --noEmit --pretty false`、対象ESLint、`git diff --check`。
- [x] Repository全体Full Checkは変更後PR CIを正本とし、同一SnapshotでWorkerが重複実行しない。

## 実装メモ

これはPR #93 current main統合で露呈したTest契約追随のFollow-upであり、製品コードやSchemaを変更しない。CIが要求するProject-scoped型をFixtureへ反映し、要件どおりの拒否境界を保つ。

## Coordinator受入記録（2026-09-08）

- attempt-02のReport、Summary、実差分を突合し、変更が2つの対象Unit Testと本Ticket用Summaryに限定され、製品コード・Schema・Migrationを変更していないことを確認した。
- 対象Unit 13/13（非Skip）、Spikes Typecheck、対象ESLint、`git diff --check`の成功を確認した。
- 修正後Head `ca647b2` のPR #93でBuild／Lint／Typecheck／Unit Testがすべて成功し、merge stateが`CLEAN`であることを確認したため、R4の受入条件を満たした。親AWOP-09-06の未完了ACは別途確認する。
