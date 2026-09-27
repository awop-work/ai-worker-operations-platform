# AWOP-05-11-PR3: Runner の最新 main への統合

- 状態：DONE
- 優先度：P0
- 見積もり：4人日
- 親チケット：AWOP-05-11
- Execution Repository：`awop-runner`
- 対応要件：[05 Local Runner](../../../requirements/05-local-runner.md) 節8.4、8.6、8.7
- 対応AC：AWOP-05-11-C2／C5／C6-R2／R3／R5／R10／R11／R12／R13の受入条件
- 依存：上記子Ticket（DONE）、最新 main の取得、既存 Worker 差分の安全な引継ぎ
- Environment Profile：`none`

## 目的

受入済み AWOP-05-11 の Runner 差分を最新 main の `src/` 構成へ移し、既存PR #37を競合なしで提出可能にする。R11の受入済みResource実適用Evidenceも同じRunner差分に含める。通常Runnerの一般Task受領は`DISABLED`のままとする。

## 今回のWorker作業（2026-09-27）

固定Workerの割当Worktreeには別Ticketの未Commit差分があるため、Branch／Worktreeを切り替えず、その差分を保護する。最新`main`（`05f0d6867cc13bf14b81102b66ca996e5b745cfb`）と既存PR #37 Head（`943ace8e6202aa392af4e5b26033d17692bc8eda`）のWorktreeを読取参照し、受入済みAWOP-05-11差分を新しい`src/`配置へ移す。実装は本TicketのWrite Scope内だけに置き、旧rootの別Ticket差分、PROP、12-05を変更しない。9競合Pathと依存するimport／型／Testを一括で確認する。WorkerはBranch切替、stash、commit、pushを行わない。Coordinatorが検証済み差分をPR Worktreeへ反映し、最新mainとの統合と最終Build／対象Testを確認して既存PR #37へPushする。

## attempt-01回収後の作業

`src/`に12 Fileを置いたが、Runner entrypoint／Task ingress／Session／VM Hostの統合は部分的である。旧rootの`npm run typecheck`は新規`src/`を検査しないため、成功を受入Evidenceに数えない。次は今回追加した`src/`と最新mainの同名Fileをまとめて照合し、C2／C5／C6-R2／R3／R5／R10／R11／R12／R13に必要な呼出しとimportを移植し終える。対象は本TicketのWrite Scopeに限る。旧rootの別Ticket差分を変更せず、CoordinatorがPR Worktreeへ反映した後に最新mainのTypecheck、対象Test、Native／配布Buildを実施する。Workerは旧rootの全体Testを繰り返さない。具体的な残件があればFile／関数と理由をReportに示す。

## attempt-02回収後の作業

最新mainの検証SnapshotでTypecheck、Native Build、unsigned配布Build、対象Unit 14件は成功した。ただし`src/execution/task-execution-lifecycle.ts`はVM Hostの開始確認、認証済みResult、Guest停止、共有解除EvidenceをExecution Resultへまだ接続していない。`src/runtime/remote-cancel-production-host.ts`と`src/runtime/main.ts`には固定Fixture IDと明示試験引数でVM境界を作る経路がない。旧rootの受入済み同名Fileに実装されたこの2経路を、最新mainで分割された`src/`の呼出しに合わせてまとめて移植する。通常起動の`DISABLED`を維持する。先に実装を完結し、成功済みBuild／14 Unitを同じ部分Snapshotで繰り返さない。最終Snapshotで対象Unit／Integration、Typecheck、Native／配布Buildを一度確認し、変更Fileと残るGateをReportする。CoordinatorはPR用Worktreeで9競合Pathを統合して最終確認する。

## attempt-03回収後の作業

`src/execution/task-execution-lifecycle.ts`と`src/execution/task-execution-process.ts`へVM開始・認証済みResult・停止・解放Evidenceの接続を移した。残る実装は`src/runtime/main.ts`の固定Fixtureと明示引数の厳密な解析、および`src/runtime/remote-cancel-production-host.ts`から試験専用VM Boundaryを組み立ててTask側へ渡す接続である。旧rootの`main.ts`と`remote-cancel-production-host.ts`に受入済み実装があるため、対応関数を最新mainの分割構成へ移す。通常起動は`DISABLED`を維持する。attempt-03の旧root`npm run typecheck`失敗は`native/keychain-bridge.ts`が最新mainの`src/credentials`を指す一方、旧root HEADにそのDirectoryがないためで、統合Snapshotの失敗とは判定しない。実装完了まで旧root TypecheckとBuildを繰り返さず、最終統合Snapshotで対象検証を一度行う。今回のWorker Reportは変更したSourceとTest、未確認Gateを具体的に示す。

## attempt-04回収後の最新main統合診断

Workerの12個の`src/`Fileを、Coordinatorが最新mainとの独立した未Commit統合Copyへ機械的に重ね、最新mainの`tsconfig.json`で型検査した。`src/execution/task-execution-lifecycle.ts`の449／450行に関数内の`this`参照2件、`src/execution/task-execution-process.ts`の52／113行に`isPlainRecord`重複宣言2件がある。今回のWorker作業はこの4件を修正し、固定FixtureのCLI引数から実Task Hostへ渡る接続を対象Testで確認すること。同時に`package.json`の旧root用`dist/main.js`を最新mainの`dist/src/runtime/main.js`へ合わせ、Native VM Host Build設定を維持する。`packaging/release.ts`と対象Unit Testも最新mainの配置・既存変更と照合し、未移植箇所をまとめて報告する。旧rootのTypecheck／Buildを実施せず、最新mainの統合Snapshotで対象Typecheck・Test・Native／配布Buildを確認する。成功済み実Guest Gateは再実行しない。

## attempt-05回収後の作業

Workerは上記4 TypeScriptエラーを修正し、`package.json`の`start`先を`dist/src/runtime/main.js`に合わせた。Coordinatorがその3 Fileを最新mainの独立統合Copyへ重ねた`tsc -p tsconfig.json --noEmit`は成功。残る機能欠落は試験専用CLIのFixture設定が実Task Hostに届かないこと。旧root`remote-cancel-production-host.ts`の`runInstalledRunnerService`（概ね1148〜1339行）は`options.task`なしでも登録State、Task Transport、Session、WorktreeからTask Hostを構成する。一方、移植先`src/runtime/remote-cancel-production-host.ts`は`options.task`がなければRemote Cancelだけを返す。旧rootのこの受入済みTask Host組立経路と関連する依存を最新mainの分割配置へ移し、固定Fixture＋明示引数でのみVM Boundaryを付け、通常起動の`DISABLED`を保つ。既存`tests/unit/awop-05-11-c2-production-host.test.ts`の`main service entrypoint reaches the installed Task claim loop`と`registered installed service resolves a claimed Task through Worktree and Result`を最新配置で対象検証する。旧rootのTypecheckを再実行せず、完成後に最新main統合Copyの対象TestとBuildを確認する。関連する`packaging/release.ts`とRemote Cancel対象Testの競合も同時に照合し、Coordinatorへ解決版を渡す。

## attempt-06回収後の作業

Task Host自動構成、固定VM Fixtureの引数接続、Remote Cancelの分離はWorker差分を統合Copyへ反映した製品`tsc -p tsconfig.json --noEmit`で成功した。`tsconfig.test.json --noEmit`は、mainで旧rootを削除した後の最終PR Snapshotで、05-11のTest importが旧rootを参照するため失敗した。対象は`tests/integration/awop-05-11-c2-task-transport.test.ts`、`awop-05-11-c6-r10-vm-task-boundary.test.ts`、`tests/unit/awop-05-11-c2-runtime-configuration.test.ts`、`awop-05-11-c2-task-transport.test.ts`、`awop-05-11-c6-r10-vm-task-host.test.ts`、`awop-05-11-c6-r10-vm-task-os-boundary.test.ts`の6 File。旧root importを最新mainの`src/`配置へ移し、型エラーを一括解消する。旧root Sourceを復活させない。Workerの別統合Copyで成功した18 Unit／2 skip、Native／配布Buildは同じSource Snapshotで繰り返さず、変更したTestのcompileと該当局所Testを確認する。Coordinatorが最終PR Snapshotを再確認する。

## attempt-07回収後の作業

6 Test Fileの修正を最終PR統合Copyへ反映した`tsc -p tsconfig.test.json --noEmit`では、残り10件は3 Fileの旧root importのみ。`tests/integration/awop-05-11-c2-task-transport.test.ts`の`transport-session-contract`、`runner-registration-state`、`tests/integration/awop-05-11-c6-r10-vm-task-boundary.test.ts`の`transport-session`2件、`egress-policy`、`resource-limits`、`operation-journal`、`tests/unit/awop-05-11-c2-task-transport.test.ts`の`transport-session-contract`2件、`transport-session`を修正する。参照先は順に`src/transport/transport-session-contract.ts`、`src/credentials/runner-registration-state.ts`、`src/transport/transport-session.ts`、`src/security/egress-policy.ts`、`src/security/resource-limits.ts`、`src/journal/operation-journal.ts`。この3 Fileだけ更新し、旧root Sourceを戻さない。Worker割当Worktreeに最新main依存がないため、Coordinatorの完全な統合CopyでTest compileと局所Testを確認する。成功済み製品Build等を旧rootで繰り返さない。

## attempt-08回収後の作業

旧root import 10件は解消した。最終PR統合Copyの`tsc -p tsconfig.test.json --noEmit`で残る3件はFactoryを`new`で呼ぶTS7009のみ。`tests/integration/awop-05-11-c6-r10-vm-task-boundary.test.ts:499`の`new OperationJournal(...)`をFactory呼出しへ、`tests/unit/awop-05-11-c2-task-transport.test.ts:412,523`の`new RunnerTransportSession(...)`をFactory呼出しへ直す。対象2 Test Fileの他の同種呼出しも確認する。旧root割当Worktreeでの再compileを繰り返さず、Coordinatorの完全な統合Copyでcompileと対象Testを確認する。

## attempt-09回収後の局所Test診断と作業

最終PR統合Copyの製品・Test TypeScript compileは成功。関連8 Test Fileの局所実行は39件中36成功、3失敗。原因を分けて一括修正する。

1. `tests/integration/awop-05-11-c2-task-transport.test.ts`のloopback Testは1つの`activeSessionId`に後から接続したSessionを上書きし、独立したTask／Remote Cancel Sessionの一方を誤ってSTALE扱いする。成功済み`tests/unit/awop-05-11-c2-production-host.test.ts`の独立Session契約と同じく、接続済みSessionを別々に認証し、Task ResultとRemote Cancel pullを検証する。旧「同一Session」期待値を持ち越さず、無限poll／大量診断を避けるため完了・停止条件を確定する。
2. `tests/unit/awop-05-11-c2-production-host.test.ts`は`RunnerExecutionSlotsQueue`を`instanceof`で検証するが、最新mainのQueueはFactoryがplain objectを返す。Queueの`startHeavyExecution`動作と必要Gateで検証し、constructor identityを要件にしない。
3. `tests/integration/awop-05-11-c6-r10-vm-task-boundary.test.ts`はTask正常Caseが`DISABLED/os-boundary-unavailable`。生成物だけに診断を入れた局所再現で、`assertFixedRepositoryPolicy`が`vm-task-binding-unavailable`を返すと確認した。`src/repository/task-worktree-lifecycle.ts`の`getExecutionBoundary`は確認済み`record.repositoryRunnerBindingId`を持つOpaque Boundaryを返すが、同Fileの`readTaskWorktreeRepositoryRunnerBindingId`が参照するWeakMapへそのBoundaryを登録していない。`issueTaskWorktreeHandle`では登録している。実行境界の確認済みBinding IDを同じ安全な手段で引き継ぎ、偽造値は受け付けない。Test期待値だけを書き換えない。

対象Source／Testに限定して修正し、Coordinatorの完全な統合Copyで上記3局所Testと関連の成功済み契約を確認する。旧rootのcompileや全Suite、実Guest Gateを繰り返さない。診断は`.test-dist`生成物だけで、Commit対象に含めない。

## attempt-10回収後の残件

最終PR統合Copyで前回失敗3件を局所再実行し、独立HTTPS SessionとQueue動作の2件は成功。R10 VM TestもTask正常Caseを通過し、後半のGuest cleanup Timeoutで`RELEASE_BLOCKER`だが`heldResources`が`undefined`となる。原因は旧rootの受入済み`runner-task-ingress.ts`の`DURABLE_TASK_RESULT_FIELDS`、`taskExecutionResultToJson`、`parseDurableTaskExecutionResult`にある保持資源の保存・検証・復元が、最新mainの分割先`src/execution/runner-task-ingress-durable.ts`へ移っていないこと。同Fileへ旧実装と同じ許可値・`RELEASE_BLOCKER`限定・重複拒否・Sortを移す。既存VM Test内の4箇所の`heldResources`期待を維持し、結果だけを書き換えない。Coordinatorが完全な統合CopyでR10 VM Testだけを再実行する。成功済み2局所Test、全Suite、Native／配布Build、実Guest Gateは再実施しない。

## attempt-11回収後のGitHub CI残件

最新main統合後のRunner PR #37は`MERGEABLE`。最終Snapshotで対象39局所Test、製品・Test TypeScript compile、macOS Native Build、unsigned Bundle作成とVerifyが成功。GitHub CIのUnitは351件中350成功、1失敗。失敗は最新mainで追加された`tests/unit/runner-release-entrypoint.test.ts`のlegacy `dist/main.js`拒否Test。`origin/main:packaging/release.ts`の`verifyRunnerDistribution`はHost executable検査の前に`Contents/Resources/app/dist/src/runtime/main.js`がFileか確認し、不在なら固定文言`Runner release application is unavailable.`で拒否する。統合後の`packaging/release.ts`にはこの確認が欠落し、代わりに存在しないHost executableのENOENTが出た。Workerは`packaging/release.ts`にmainのentrypoint確認を移し、既存Keychain Bridge／VM Host Verifyを維持する。対象UnitをCoordinatorが局所確認し、必要なら同じ最終Snapshotのunsigned Bundle Verifyを一度確認する。成功済み350 Unit、実Guest Gateは繰り返さない。

## attempt-13回収後のGitHub CI統合残件

Runner PR #37のHead `6d7902b`は`MERGEABLE`。配布entrypoint確認を統合後、対象Unit、unsigned Bundle Verify、ローカルUnit（349成功／2 skip／失敗0）は成功した。GitHub CI再実行のTypecheck、Test compile、Unit、C2 Git通知Integrationは成功し、全Integration 85件中82成功／3失敗。3件をまとめて修正する。

1. `tests/integration/awop-05-10-c0-distribution-signing.test.ts`の合成配布Fixtureは`runner-host`と`keychain-bridge`を用意するが、現在の配布Buildが必須とする`dist/native/vm-task-host`を欠く。Fixtureに実行可能な合成VM Hostを追加する。さらにBundle Verifyは`dist/src/runtime/main.js`を通常Fileとして要求するため、この合成entrypointもFixtureへ用意し、Bundle生成とVerifyの既存主張を維持する。
2. `tests/integration/awop-05-11-c6-macos-task-boundary.test.ts`のSource静的検査は削除済み旧root `task-execution-contract.ts`を読む。最新mainの実配置`src/execution/task-execution-contract.ts`に合わせ、断言内容は維持する。
3. `tests/integration/awop-05-11-c6-vm-task-boundary.test.ts`のR9構成確認はCIにR8 Guest Bundleがなく、HostがVirtualizationをサポートする場合を無条件失敗にしている。Guest Bundleがない場合、Swift Hostの確定Contractどおり`SUPPORTED`／`NOT_MEASURED`／`R8_GUEST_CONFIGURATION_REQUIRED`／`NOT_MEASURED`を明示検証する。Guest Bundleがある場合の`PASS`／`BOTH_PASS`条件、`FAILED`拒否、通常Runnerの`DISABLED`は維持し、実Guest GateをCIへ追加しない。

Workerはこの3 Test Fileだけを修正し、旧rootや他Ticket差分を変更しない。対象3 Testの局所確認とTest compileだけを行い、全Integration、Unit、Native／配布Build、実Guest Gateは繰り返さない。Coordinatorが最新main統合Snapshotへ反映し、GitHub CIの全Gateを確認する。

## Write Scope

- `package.json`
- `package-lock.json`
- `packaging/release.ts`
- `native/keychain-bridge.ts`
- `native/vm-task-host.swift`
- `src/runtime/`
- `src/cancel/remote-cancel-http.ts`
- `src/execution/`
- `src/repository/task-worktree-lifecycle.ts`
- `src/security/vm-task-os-boundary.ts`
- `src/transport/task-transport-http.ts`
- `tests/integration/awop-05-10-c0-distribution-signing.test.ts`
- `tests/integration/awop-05-11-c2-task-transport.test.ts`
- `tests/integration/awop-05-11-c6-macos-task-boundary.test.ts`
- `tests/integration/awop-05-11-c6-r10-vm-task-boundary.test.ts`
- `tests/integration/awop-05-11-c6-vm-task-boundary.test.ts`
- `tests/unit/awop-05-10-c0-distribution-signing.test.ts`
- `tests/unit/awop-05-11-c2-production-host.test.ts`
- `tests/unit/awop-05-11-c2-runtime-configuration.test.ts`
- `tests/unit/awop-05-11-c2-task-transport.test.ts`
- `tests/unit/awop-05-11-c6-r10-vm-task-host.test.ts`
- `tests/unit/awop-05-11-c6-r10-vm-task-os-boundary.test.ts`
- `tests/unit/awop-07-12-r6-remote-cancel-http.test.ts`
- `tests/fixtures/awop-05-11-c6-macos-task-boundary/`
- `tests/fixtures/awop-05-11-c6-vm-task-boundary/`

FixtureはR11受入時の固定入力まで取り込む。別Taskの`AWOP-01-06-PROP`と`AWOP-12-05`差分は再移植しない。

## 対象

- [x] 最新 main で再配置された Runner entrypoint／Task ingress／Session／VM Host へ受入済み AWOP-05-11 差分をまとめて移す
- [x] 配布／Keychain／未構成 fail-closed と停止・再接続の既存契約を維持する
- [x] 対象局所検証で移植漏れを一括確認する

## 受け入れ条件

- [x] Typecheck、Native Build、配布 Build、対象 Unit／Integration が最新 main で成功する
- [x] 通常 Runner は `DISABLED`、試験専用固定 Fixture と明示引数のときだけ VM 境界を使う
- [x] 関係のない差分、Credential、生成物を PR に含めず `git diff --check` が成功する

## Coordinator Gate

2026-09-27、Runner PR #37 のHead `21e9b3b`は最新main統合済みで`MERGEABLE`。対象39 Unit／Integration、最終3 Integration File、製品・Test TypeScript compile、Native Build、unsigned Bundle作成・検証が統合Snapshotで成功した。GitHub CI [run 36290848414 attempt 2](https://github.com/awop-work/awop-runner/actions/runs/36290848414/attempts/2)でTypecheck、Unit、C2 Git通知Integration、全Integration、Runner Build、unsigned配布検証がすべて成功した。最終差分は本TicketのWrite Scope内、PR WorktreeはClean、`git diff --check origin/main...HEAD`は成功。通常Runnerは`DISABLED`であり、試験専用固定Fixtureと明示引数だけがVM境界を使用する。一般提供の`RELEASE_BLOCKER`は維持する。

2026-09-27に既存PR #37（Head `943ace8e6202aa392af4e5b26033d17692bc8eda`）はOpen／`CONFLICTING`と確認した。`main`は`05f0d6867cc13bf14b81102b66ca996e5b745cfb`で、旧root `main.ts`とTask／Cancel／Repositoryを`src/`以下へ移している。Gitの事前mergeでは`package.json`、`packaging/release.ts`、`runner-task-ingress.ts`、`task-worktree-lifecycle.ts`、`src/`の4 File、対象Unit Testの計9 Pathが競合する。PR HeadのR11 Fixture／Hostは受入前のSnapshotであり、最終差分を要する。元のWorker差分と別作業の未Commit差分を保持し、上記の読取参照と割当Worktree内の非重複Write Scopeで先行する。PR Worktreeでの最終統合・検証・Push／本文更新はCoordinatorが担当する。
