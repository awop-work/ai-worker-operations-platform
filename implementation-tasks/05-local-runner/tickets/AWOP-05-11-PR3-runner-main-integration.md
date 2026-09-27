# AWOP-05-11-PR3: Runner の最新 main への統合

- 状態：IN_PROGRESS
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

- [ ] 最新 main で再配置された Runner entrypoint／Task ingress／Session／VM Host へ受入済み AWOP-05-11 差分をまとめて移す
- [ ] 配布／Keychain／未構成 fail-closed と停止・再接続の既存契約を維持する
- [ ] 対象局所検証で移植漏れを一括確認する

## 受け入れ条件

- [ ] Typecheck、Native Build、配布 Build、対象 Unit／Integration が最新 main で成功する
- [ ] 通常 Runner は `DISABLED`、試験専用固定 Fixture と明示引数のときだけ VM 境界を使う
- [ ] 関係のない差分、Credential、生成物を PR に含めず `git diff --check` が成功する

## Coordinator Gate

2026-09-27に既存PR #37（Head `943ace8e6202aa392af4e5b26033d17692bc8eda`）はOpen／`CONFLICTING`と確認した。`main`は`05f0d6867cc13bf14b81102b66ca996e5b745cfb`で、旧root `main.ts`とTask／Cancel／Repositoryを`src/`以下へ移している。Gitの事前mergeでは`package.json`、`packaging/release.ts`、`runner-task-ingress.ts`、`task-worktree-lifecycle.ts`、`src/`の4 File、対象Unit Testの計9 Pathが競合する。PR HeadのR11 Fixture／Hostは受入前のSnapshotであり、最終差分を要する。元のWorker差分と別作業の未Commit差分を保持し、上記の読取参照と割当Worktree内の非重複Write Scopeで先行する。PR Worktreeでの最終統合・検証・Push／本文更新はCoordinatorが担当する。
