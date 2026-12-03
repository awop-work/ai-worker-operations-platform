# AWOP-03-02-R2: PR #5 Result再認可とCLARIFY契約分離

- 状態：DONE
- 優先度：P0
- 見積もり：3人日（PRレビュー修正。親Ticketの標準工数へ二重計上しない）
- 種別：PRレビュー修正Follow-up
- 対応要件：[03 RequestとTask Contract](../../../requirements/03-request-contract.md) §6.1、§6.2、§6.5、[05 Local Runner](../../../requirements/05-local-runner.md) §8.6、[04 Workflow](../../../requirements/04-workflow.md) §7.3
- 対応AC：AWOP-03-02 AC-19、Requester／Runner境界、Result重複・古い世代拒否、20.1共通安全確認
- 親チケット：AWOP-03-02
- 先行Follow-up：AWOP-03-02-R1（DONE）
- 対象PR：#5
- 依存：AWOP-03-02-R1、AWOP-03-01、AWOP-03-04

## PR実行Context

- Runtime Repository：`control-plane`
- Integration target：`main`
- Runtime base SHA：`dd4a3339b317c17567fd62015d300e7a489f6a18`
- 対象PR Head：`9c3a26cd718b5827fe2820cc55541e9176988455`
- PR Head Branch：`handoff/awop-03-02`
- PR：[ #5](https://github.com/awop-work/awop-control-plane/pull/5)
- 先行修正Commit：`9c3a26c`（restore generation fail-closed）

このFollow-upは#5のSupervisor契約とResult受入境界だけを対象にする。#3のProject Access composition、#4のContract Version／Approval実装、Runner process、Protocol Repositoryへ変更を重複させない。元PRのsource branchへ反映する前に、Coordinatorが差分、PR Head、Acceptance Criteriaを再確認する。

## レビュー指摘と仕様突合

- High指摘：`acceptResult()`はrestore generationだけを再読し、保存済みCommandに対応するRequester ownership、Project Binding、Runner identity／owner／revocation、current permissionをResult受信時に再認可していない。同じ世代のままRunnerまたはBindingが失効してもResultが`ACCEPTED`になり得る。
- `requirements/05-local-runner.md` §8.6はRunnerから指示・結果を受け取るたびにUser／Project／Repository／Task／Executionの対応と最新権限を確認し、失効Runnerや切断Executionの更新を反映せず、再送を重複処理しないことを要求する。これは必須修正である。
- Medium指摘：現在の`CLARIFY`が`contractVersionId`を必須とし、初回Requestに存在しないVersionをFake IDで埋めている。
- `requirements/03-request-contract.md` §6.1〜§6.2は不足・曖昧なRequestではTask Contract Draft／Taskを作成せず、RequestをCLARIFYINGとして質問する状態を定義する。`AWOP-03-03`も`AWOP-03-02`へ依存するため、初回CLARIFYはRequest／Request revisionに結び付け、Contract VersionはDRAFTなどContract-backed commandだけに要求する必要がある。

## 目的

Result受信を保存済みCommandのServer-owned contextへ再接続し、受信時点の認可失効をfail-closedで拒否する。また、Commandをdiscriminated unionとして整理し、Contract Version未作成の新規Requestでも偽IDなしにCLARIFYを発行できるようにする。

## Write Scope

- `src/control-server/request/supervisor/requester-runner-supervisor.ts`
- `src/control-server/request/supervisor/requester-runner-supervisor-contract.ts`
- `tests/unit/awop-03-02-requester-runner-supervisor-contract.test.ts`
- `tests/integration/awop-03-02-requester-runner-supervisor-contract.test.ts`
- `implementation-tasks/summaries/tickets/03-request-contract/AWOP-03-02-R2/`（CoordinatorがReportからmaterializeするSummary）

Result payloadのidentityを認可入力へ昇格させず、既存のServer-owned authorization Port／Snapshotを再利用する。Runner process、Protocol、Prisma Schema／Migration、Request永続化、UI、#3／#4のPath、既存Summary、親Ticket、Area README、`EXECUTION_ORDER.md`、`main`は変更しない。追加Pathが必要ならWorkerは実装を広げず、理由をReportで返す。

## 対象

- [x] `acceptResult()`が保存済みCommandからServer-owned authorization contextを組み立て、Result受信ごとにRequester ownership、Project Binding、Runner identity／owner／status／revocation、current permission、restore generationを再確認する
- [x] RunnerまたはProject Bindingが同じrestore generationのまま失効した場合、Resultを拒否し、`acceptedResults`／`acceptedResultIds`および後続Replay状態を変更しない
- [x] CLARIFYはRequest／Request revisionへ結び付き、`contractVersionId`を要求しないdiscriminated unionになる
- [x] DRAFTなどContract-backed commandは`contractVersionId`を要求し、CLARIFYでContract VersionのFake IDを受け入れない
- [x] R1のrestore generation、payload／identity、owner、offline、duplicate／different operationの安全境界を維持する

## 対象外

- Restore処理、Runnerの失効処理、Runner process、Operation Journal、Protocol Repository
- Request／Contract VersionのDB／API実装、Task状態機械、AWOP-03-03本体、UI、横断E2E
- Project Access composition、Contract Version／Approval Workflow、Schema／Migration

## 受け入れ条件

- [x] 保存済みCommandのServer-owned contextを使い、Result payloadのUser／Project／Runner／Request identityを認可根拠にしない
- [x] dispatch時にACTIVE／許可だったCommandについて、同一generationでRunnerまたはBindingをREVOKEDに変更してからotherwise-valid Resultを受け取ると、`REJECTED`になり、Accepted／Replay／後続副作用が残らない
- [x] Result受信ごとに最新のRequester ownership、Project Binding、Runner状態・所有者・identity、current permission、restore generationを再読する
- [x] 新規RequestにContract Versionがない状態で、Fake IDなしのCLARIFYを発行できる。DRAFTはVersionなしを拒否する
- [x] 既存のstale generation、payload／operation mismatch、duplicate／replay、Runner offline境界を壊さない
- [x] 変更がWrite Scope内で、対象Unit／Integration、関連Typecheck、ESLint、`git diff --check`に成功する

## 検証

- [x] Result受信時のRunner失効、Project Binding失効、必要なpermission／ownership失効の否定Unit／Integration Test
- [x] 失効後にAccepted／Replay mapと後続副作用が変化しないことの確認
- [x] Contract VersionなしのCLARIFY、およびVersion必須のDRAFTの契約Test
- [x] restore generation／payload／operation／duplicateのR1回帰Test
- [x] 変更対象Typecheck、ESLint
- [x] `git diff --check`
- [x] Repository全体のFull Checkは、修正後PR HeadのPR CIへ委譲する

## Evidence

- PR #5最新レビュー：Result受信時のRunner／Binding／permission再認可不足（High）と、CLARIFYへの存在しないContract Version要求（Medium）。
- AWOP-03-02-R1：current restore generationのServer-owned再読とfail-closedは受入済み。R2はその境界に認可再確認とCommand種別ごとのContract Version条件を追加する。
- Worker-3 attempt-01：保存済みCommand contextによる再認可、Runner／Binding／permission／ownership／restore-generationのfail-closed、CLARIFY／DRAFT分離を実装し、対象Unit 11件、Integration 4件、ESLint、`git diff --check`が成功した。
- Worker-1 attempt-02：PR #5 CIのTS2322を特定し、ParserのCLARIFY／DRAFT返却Unionを分岐で型 narrowing。対象Unit／Integration 15件、Scoped TypeScript、ESLint、`git diff --check`が成功した。
- PR #5へ修正Commit `990706a`および型修正Commit `2b7d869`をsource branchへforceなしでPush済み。最終Head `2b7d86919dc6e85ba672d6505e80cfcf0474d4ea`のControl Plane CI run `34513320371`は依存インストール、Typecheckを含む`npm run check`全体が成功した。
