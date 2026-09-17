# AWOP-04-11-D0: Integration EvidenceとRemote内容照合

- 状態：DONE
- 優先度：P0
- 見積もり：5人日
- 対応要件：`requirements/04-workflow.md` 7.9、`requirements/13-decisions.md` A-06、A-14
- 対応AC：AC-02、AC-14
- 親チケット：AWOP-04-11
- 依存：AWOP-04-08、AWOP-04-10
- 所有Repository：`awop-control-plane`

## Write Scope

- `src/control-server/persistence/task-impact-workflow-repository.ts`（既存`TaskImpactRemoteIntegrationEvidence`の保存・読取と、SnapshotのProject／Task Impact／Repository／基準Branch／内容Digest照合に必要な範囲だけを扱う。新しいEvidence種類やSchema／Migrationは追加しない）
- `src/control-server/workflow/verification-snapshot/verification-snapshot-content-contract.ts`（既存のSnapshot／Commit／Remote manifest比較契約を再利用し、不足する内容一致判定だけを補う。Git process、Worktree、Remote取得は扱わない）
- `src/control-server/analysis/incremental-analysis.ts`（既存Integration Evidence consumerの型・入力検証をD0契約に合わせる必要がある場合だけ。Baseline／Map更新／Gate／WAITING遷移は扱わない）
- `src/control-server/analysis/incremental-consistency.ts`（既存Integration Evidence consumerの型・入力検証をD0契約に合わせる必要がある場合だけ。Baseline／Map更新／Gate／WAITING遷移は扱わない）
- `tests/integration/awop-04-11-d0-integration-evidence-content.test.ts`
- `tests/unit/awop-04-11-d0-integration-evidence-content.test.ts`

上記Pathだけを変更する。EvidenceのRepository／基準Branch／Remote Commit SHA／実装CommitまたはPRを追跡できる保存境界と、Snapshot・Commit対象・Remote変更の内容一致だけを検証する。Draft PR／Local mergeを統合完了とみなさず、不一致を再検証へ戻す。RunnerのGit／GitHub CLI process、Remote接続、D1のDONE条件・Gate結合、D2のIntegration Confirmation／WAITING、D3の横断否定Test、Baseline Map、Human Gate、UI、Schema／Migration、汎用Evidence契約は変更しない。

## Coordinator開始確認（2026-09-17）

AWOP-04-08とAWOP-04-10の`DONE`、Write Scope、既存の`TaskImpactRemoteIntegrationEvidence`／Snapshot内容比較契約を確認した。Group Branch `coordination/awop-04-11-20260917`は04-10 Group Branchの受入済みHead `0746f0f193af590f4a58cdf66696bb7904310f29`をBaseとし、統合先は`coordination/awop-04-10-20260917`としている。D0を`READY`へ昇格後、`none`／`control-plane`でworker-1へDispatchし、attempt-01を実装・検証中である。D1〜D3のGate判定、Integration Confirmation、横断否定TestはD0受入後に扱う。

## 目的

Remote基準Branch統合のEvidenceを保存し、Snapshot、Commit対象、Remote変更内容の一致を判定する。

## 対象

- [x] Repository、基準Branch、Remote Commit SHA、PR/Commit、統合方法、確認結果を保存する
- [x] Snapshot、Commit対象、Remote変更を比較する
- [x] Squash／Cherry-pick後の内容一致と未Revertを確認する

## 受け入れ条件

- [x] Draft PR／Local mergeだけを統合Evidenceにしない
- [x] Remote変更不一致を再検証へ戻す
- [x] Integration EvidenceからRemote Commitを追跡できる

## 検証

- [x] Git内容照合Integration Test

## Coordinator Review（2026-09-17、Attempt 1）

- Attempt 1のReportは`partial`だったため、実装と受入Evidenceを確認済みだが、正式な`_accept`は実行していない。DB起動後の再検証で未完了項目を解消したため、コード変更を追加せずcompleted outcomeを記録する再確認Attemptを行う。
- 変更PathはWrite Scope内の実装4件と専用Test 2件に限定され、Integration EvidenceのRepository／基準Branch／Remote Commit SHA／統合方法を既存保存境界から読取できることを確認した。
- Snapshot、実装Commit、Remote変更のmanifestを比較し、Remote内容不一致を`null`（再検証候補）へ戻すこと、`remoteCommitSha`／`integratedCommitSha`を追跡できること、legacy scalar Evidenceを維持しつつDraft／partial Evidenceを拒否することをUnit Testで確認した。
- 専用DB `awop_test` によるD0 Integration Testは1 pass、関連Unit／回帰Testは23 pass、対象ESLintは成功した。
- `npm run typecheck:control-plane-tests`、`npm run check:architecture`、`npm run check:file-size`、`git diff --check`は成功した。File-sizeは既存`package-lock.json`のwarning 1件のみでfailureは0件だった。
- Worker report: `implementation-tasks/runtime/worker-host/worker-1/AWOP-04-11-D0/attempt-01/coordination-report.json`。DB検証前に発生していたgenerated Prisma Clientの差分は検証環境で再生成して解消し、製品Schema／Migrationは変更していない。

## Coordinator Review（2026-09-17、Attempt 2）

Attempt 2のReportを確認して`_collect AWOP-04-11-D0`を実行した。Attempt 1の実装差分に追加変更はなく、Unit 43件、型検査、compiled build、対象Lint、Architecture、File-size、`git diff --check`は成功した。Worker Hostから専用PostgreSQLへのTCP接続だけが実行環境により拒否され、D0 Prisma Integration Testは`DATABASE_CONNECTION_FAILED`となったが、これは継続可能な実行条件であり外部／先行依存Blockerにはしない。Coordinator環境では同じSnapshotの専用`awop_test` Integration Test 1件を既にskipなしで成功させている。`partial` outcomeを維持し、`local-test-db`プロファイルでcompleted outcomeの再確認Attemptを行う。

## Coordinator Review（2026-09-17、Attempt 3）

Attempt 3のReportを確認して`_collect AWOP-04-11-D0`を実行した。`local-test-db`環境プロファイルがCodex exec開始前に`local-test-db source is unavailable or unsafe`で停止し、変更およびTicket固有の検証はない。これはWorker Hostの再試行可能な実行条件であり、Coordinator環境で既に取得した専用`awop_test` Integration Evidenceを無効にするTicket Blockerではない。`blocked` outcomeはそのまま記録し、`none`プロファイルで既存差分のcompleted outcome再確認を行う。

## Coordinator Acceptance（2026-09-17、Attempt 4）

Attempt 4のReportを確認して`_collect AWOP-04-11-D0`を実行した。Attempt 1の実装差分に追加変更はなく、6つの変更PathはすべてWrite Scope内である。Worker側では型検査、compiled build、関連Test 32 pass／1 skip、対象Lint、Architecture、File-size（warning 1件、failure 0件）、全体Test 996 pass／170 skip、`db:validate`、`git diff --check`が成功した。専用Prisma Integration TestはWorker環境でskipされたが、Coordinatorが同じRuntime snapshotの専用`awop_test`へ接続して1 passを確認し、関連Unit／回帰Test 23 pass、対象Lint、`db:validate`、`git diff --check`も再確認した。

Integration EvidenceのRepository／基準Branch／Remote Commit SHA／統合方法の保存読取、Snapshot・実装Commit・Remote manifestの内容一致、Remote不一致時の再検証候補化、Remote Commit追跡、legacy scalar互換、Draft／partial拒否を確認した。Schema／Migration、RunnerのGit／GitHub CLI process、Remote接続、D1以降のDONE条件／Gate、Baseline Map、UIは変更していない。Attempt 2のWorker TCP制限とAttempt 3の環境Profile停止は解消済みの実行条件であり、Ticket Blockerには分類しない。

Worker report: `implementation-tasks/runtime/worker-host/worker-1/AWOP-04-11-D0/attempt-04/coordination-report.json`。D0の受入Evidenceと実差分を確認したため、`_accept AWOP-04-11-D0`を実行する。
