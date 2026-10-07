# AWOP-09-19-C19-R14-R: runnerの受入済み残差分PR Snapshot

- 状態：DONE
- 所有Repository：awop-runner
- Environment Profile：none
- Group Branch：coordination/initial-analysis-progress-20261006
- PR Delivery Branch：delivery/accepted-local-changes-20261007
- 優先度：P1
- 見積もり：1人日
- 対応要件：親R14と該当DONE Ticket
- 対応AC：PR Snapshotの必要検証と依存固定
- 依存：AWOP-09-19-C19-R14-P

## 目的

受入済み差分を独立PR Snapshotで検証し、今回のPRだけを確実に引き渡せる状態にする。

## Write Scope

実作業先はSession内dist/r14-pr-integrationのlinked worktree。ReportはそのGit root相対Pathで記載する。以下はそのSnapshot内だけのScopeで、元Session/通常checkoutへの書込許可ではない。

- `package-lock.json`
- `package.json`
- `packaging/release.ts`
- `src/analysis/analysis-draft-message.ts`
- `src/analysis/analysis-draft-parser.ts`
- `src/analysis/analysis-draft-transport.ts`
- `src/initial-analysis/command.ts`
- `src/initial-analysis/generic-git-analyzer.ts`
- `src/initial-analysis/result-transport.ts`
- `src/initial-analysis/runner.ts`
- `src/initial-analysis/static-code-graph.ts`
- `src/runtime/cli-adapters/cli-adapter-contract.ts`
- `src/runtime/cli-adapters/cli-availability-report.ts`
- `src/runtime/cli-adapters/local-cli-adapter.ts`
- `src/runtime/initial-analysis-production-loop.ts`
- `src/runtime/remote-cancel-production-host.ts`
- `src/runtime/runner-conversation-production-host.ts`
- `src/transport/task-transport-http.ts`
- `tests/integration/awop-09-19-c26-initial-analysis-git.test.ts`
- `tests/integration/awop-09-21-c11/runner-owner-cli-composition.test.ts`
- `tests/integration/awop-09-21-c12/cli-availability-report.test.ts`
- `tests/unit/awop-09-21-c11-d0/cli-adapters.test.ts`
- `tests/unit/awop-09-21-c12/cli-availability-report.test.ts`
- `tests/unit/initial-analysis/runner.test.ts`
- `tests/unit/initial-analysis/static-code-graph.test.ts`
- `tests/unit/installed-conversation-cli-supervisor.test.ts`
- `dist/r14-pr-integration/` の生成物とローカル依存。

## 作業と制約

Base/Branchと今回の限定差分を確認する。Coordinatorの保存入力とSource比較を使い、作業中のContext 3/Repository Scope拡張を含めない。Source/Testの不具合があれば必要最小の修正と原因をReportへ記載する。仕様拡張や無関係なリファクタリングを追加しない。元Session・通常checkout・node_modulesを共有して書き換えず、Snapshot専用依存を使う。Commit/Push/PRと実DBはCoordinator工程。既存署名配布物・Installed App・登録・認証情報を操作しない。

供給されるProtocol公開Commitをpackage/lockへ固定し独立Installする。typecheck、Test/runtime compileと初期解析、静的Code Graph、.env除外、進捗transport、CLI Availability/production supervisorの変更境界を検証する。全体回帰はPR CIへ委譲可能。OwnerにLint設定がない場合は非適用と記録しpartialにしない。Native/署名公証は今回のSource PRに不要。

## 受け入れ条件

- [x] 所有Repositoryの必要型検査/compile/対象Test/Lint（設定がある場合）とdiff checkが成功し、限定Scope・未確認Gateを正確にReportへ示す。
- [x] Consumerの公開Protocol固定Commitを揃える。P/W先行検証時の依存待ちは明示し、Coordinator供給後に変更境界だけ確認する。
- [x] Sourceに秘密値/絶対Path/生ログ/環境/配布生成物を含めない。Actorの担当Source検証が済めばcompleted handoffとし、担当外CI/DBはその旨を記録する。

## 検証

- [x] 上記Snapshotの必要最小の局所検証。成功済み全体検証を担当交代だけで再実行しない。外部AIと実会話は送信しない。

## 固定Protocolと実CWD

公開Protocol固定Commitはd79d70e28a149ebc2180462d61dfdec7f1b596b3（github:awop-work/awop-protocol#d79d70e28a149ebc2180462d61dfdec7f1b596b3）。PのProducer検証は128件全成功、pack54項目で完了し、公開SHAをConsumer入力として使用可能。Pのcompleted handoff整理中も固定契約による先行が可能。

全Commandは cd dist/r14-pr-integration したlinked worktreeで実行する。SourceのBranchはdelivery/accepted-local-changes-20261007。元Session rootでnpm/Source/依存を書き換えない。package/lockへ公開SHAを固定して独立Install/prepareする。親の保存入力との比較とReportへ実CWDを明示する。既に成功した同じSourceのUI Test/Build等は反復せず、公開Protocolへの依存変更で影響する型検査/必要な境界だけ確認する。

## Coordinator受入

公開Protocol固定SHAをpackage/lockへ反映し、その他の保存入力Source/Testのchecksum一致と限定26 Pathを確認した。独立Install/prepare、typecheck、Runtime compile、737件中736成功・1 skip・失敗0、変更境界Integration11件全成功、diff checkを採用する。全体Testのskipを成功に含めず、Source PRに不要なNative署名/配布再実行は行わない。親の実DB Gateと最終PR CI確認はCoordinator工程。

## PR

https://github.com/awop-work/awop-runner/pull/52。Base main、Head 6517132、限定26ファイル。ローカル基準更新は親R14で完了。

## 最終引渡し

公開HeadのPR CIはSUCCESS。通常checkout/SessionのPR基準更新と追加Source保全を確認した。
