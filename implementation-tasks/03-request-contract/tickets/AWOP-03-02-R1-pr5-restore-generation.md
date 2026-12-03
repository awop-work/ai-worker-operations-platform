# AWOP-03-02-R1: PR #5 restore generationのfail-closed検証

- 状態：DONE
- 優先度：P0
- 見積もり：3人日（PRレビュー修正。親Ticketの標準工数へ二重計上しない）
- 種別：PRレビュー修正Follow-up
- 対応要件：[03 RequestとTask Contract](../../../requirements/03-request-contract.md) §6.1、[04 Workflow](../../../requirements/04-workflow.md) §7.3、[10 DeploymentとQuality](../../../requirements/10-deployment-and-quality.md) §18.3、[13 Decisions](../../../requirements/13-decisions.md) A-20
- 対応AC：AWOP-03-02 AC-19、restore generation mismatch拒否、Requester Runner境界、20.1共通安全確認
- 親チケット：AWOP-03-02
- 対象Ticket：AWOP-03-02
- 対象PR：#5
- 依存：AWOP-01-02、AWOP-02-01、AWOP-02-07

## Group実行Context

- Canonical Group：`AWOP-03-02`
- Integration target：`main`
- Runtime base SHA：`dd4a3339b317c17567fd62015d300e7a489f6a18`
- Handoff snapshot SHA：`b1bff15`（#3〜#5の既存HandoffをCoordinatorが同一Group Branchへ集約）
- Group Branch：`coordination/control-plane-pr3-pr5-review`
- Group Worktree：CoordinatorがRuntime Root配下に作成する専用Worktree
- Branch owner：Coordinator
- レビュー開始時点のPR Head：`383c42dcf1798b83306ae232edfc64cf2ecfa5e9`
- PR Head Branch：`handoff/awop-03-02`
- PR：[#5](https://github.com/awop-work/awop-control-plane/pull/5)

このFollow-upは#5のHandoff実装を基点にする。#3／#4のFollow-upとは同一のCoordinator管理Group Branchを使うが、SupervisorのSource／Testだけを変更し、Auth compositionの変更は#3へ重複させない。元PRのHead Branchへの外部Pushは、修正内容と対象をCoordinatorが確認した後に別途判断する。

## 目的

Requester Runner SupervisorがResult受信のたびにServer所有のcurrent restore generationを取得し、未設定時もfail-closedで、restore前の古いGenerationのResultを受入・Replayしない状態にする。

## レビュー指摘と仕様突合

- PR #5の`acceptResult()`は`currentRestoreGeneration`が未設定の場合に`command.restoreGeneration`へfallbackするため、ServerがNからN+1へ復元Generationを進めても、形式上validなNのResultを受入できる。
- `requirements/04-workflow.md` §7.3とDecision A-20はRequester／Assignee Runnerの選択と無断転送禁止を要求し、`requirements/10-deployment-and-quality.md` §18.3は異なるrestore generationのCommand／Result／Event／Artifactを拒否することを要求する。このfallbackは仕様違反なので修正が必要である。

## Write Scope

- `src/control-server/request/supervisor/requester-runner-supervisor.ts`
- `src/control-server/request/supervisor/requester-runner-supervisor-contract.ts`
- `src/control-server/request/supervisor/index.ts`
- `tests/unit/awop-03-02-requester-runner-supervisor-contract.test.ts`
- `tests/integration/awop-03-02-requester-runner-supervisor-contract.test.ts`
- `implementation-tasks/summaries/tickets/03-request-contract/AWOP-03-02-R1/`（CoordinatorがReportからmaterializeするSummary）

実装時に追加Pathが必要な場合は、Workerは実装を広げず、理由を`partial` Reportで返す。Auth／Web／Runner／Protocolの別Repository、Task状態機械、UI、既存Summary、親Ticket、Area README、`EXECUTION_ORDER.md`、`main`は変更しない。#3のproduction Auth compositionと同じファイルを変更しない。

## 対象

- [x] `currentRestoreGeneration`をoptional fallbackから必須のServer-owned reader／authorization Portへ変更し、未設定または不正値をfail-closedで拒否する
- [x] Result受信ごとにcurrent generationを再取得し、Commandのgenerationをcurrent値の代替に使わない
- [x] dispatch時N、Server restore後N+1、otherwise-validなNのResult受信を再現し、受入・Replay・副作用が起きないことを回帰する
- [x] 既存のRequester ownership、Runner availability、duplicate／different operation、payload／identity検証を維持する

## 対象外

- Restore処理、Session／Credential invalidation、Runner process、Protocol Repositoryの実装
- Requester／AssigneeのTask状態機械、UI、外部Service
- Control Plane Repository全体のFull Check（変更後PR CIへ委譲）

## 受け入れ条件

- [x] `currentRestoreGeneration`の未設定・欠落・不正値で、Command generation fallbackを行わずResultをfail-closedに拒否する
- [x] dispatch N後にcurrent generationをN+1へ進めた場合、形式上validなNのResultが受入・Replay・後続副作用されない
- [x] current generationはResult受信ごとにServer-owned state／authorization Portから検証され、古いSnapshotを使い回さない
- [x] owner mismatch、Runner offline、duplicate／different operation、payload／identity不一致の既存安全境界を壊さない
- [x] default／production composition相当の回帰Testがあり、stale Resultの拒否をcallback注入だけに依存しない
- [x] 変更がWrite Scope内で、対象Unit／Integration、Typecheck、ESLint、`git diff --check`に成功する

## 検証

- [x] current generation reader必須化、欠落／不正値のUnit Test
- [x] dispatch N→restore N+1→old N ResultのIntegration／契約Test
- [x] owner mismatch、offline、duplicate／different operation、stale／payload不一致の否定系
- [x] 変更対象Typecheck、ESLint
- [x] `git diff --check`

## Evidence

- Coordinator確認済みのUnit／Integration契約Test：12件成功、失敗0件、Skip 0件
- 変更対象Typecheck 2種、ESLint、`git diff --check`：成功
- 修正Commit：Control Plane PR #5 のHeadへ `9c3a26c` をforceなしでPush済み

## 実装メモ

Server-owned authorization Portまたは既存のcurrent state readerを再利用し、Commandの値を権威値に昇格させない。Production composition相当のdefault経路でreaderが未接続にならないことを確認する。Resultのgeneration不一致は既存のOperation identity／Replay安全性と同じ拒否境界へ収束させる。
