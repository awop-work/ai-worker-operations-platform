# AWOP-05-08-I1-R2: OS境界所有Process Start

- 状態：DONE
- 優先度：P0
- 見積もり：4人日
- 対応要件：[05 Local Runner](../../../requirements/05-local-runner.md) 節8.7
- 対応AC：AC-21、20.1共通安全確認
- 親チケット：AWOP-05-08-I1
- 依存：AWOP-05-08-I1-R1、AWOP-05-01、AWOP-05-08-C0〜C3
- 発生元：PR #81 Review High 1

## Write Scope

- `src/local-runner/task-execution.ts`
- `tests/unit/awop-05-08-runner-boundary-composition.test.ts`
- `tests/integration/awop-05-08-runner-boundary-composition.test.ts`
- `implementation-tasks/summaries/tickets/05-local-runner/AWOP-05-08-I1-R2/`のうち担当Workerが本Ticket用に新規作成するSummaryだけ

新しいmacOS隔離方式、sandbox wrapper、privileged helper、Network Extension、署名／notarization、実Credential、外部接続は実装・実行しない。Transport／Session、Runner Main、既存C0〜C3 Source、Schema／Migration、Package、Ticket statusは変更しない。

## 目的

OS境界を検査用objectではなくprocess startを所有するCapabilityとして固定し、強制方式が未成立の現行macOS Runnerでは通常spawnへフォールバックせず`DISABLED`／`RELEASE_BLOCKER`を維持する。

## 対象

- [x] OS boundary capabilityがTask process startとchild／grandchildへの境界継承を所有する
- [x] `TaskExecutionBoundary`から未隔離の直接spawn経路を除く
- [x] file／credential／egressのいずれかを強制できないCapabilityを拒否する
- [x] 現行ADRどおり、実証済みOS強制方式がないproduction compositionはTaskを開始しない
- [x] Test fakeは単なる`ENFORCED`宣言だけで通常spawnを許可できない

## 受け入れ条件

- [x] OS capabilityを経由しないAI CLI／Repository Command process startが存在しない
- [x] Capability unavailable／invalid／inheritance不成立では`started: false`になる
- [x] unsupported現行macOSをOS境界成立済みとして扱わない
- [x] Worktree外File、Owner credential、許可外egressの拒否Evidenceがない限りProduction Runnerを有効化しない

## 検証

- [x] OS-owned start Unit Test
- [x] child／grandchild継承と未成立時のno-spawn Integration Test
- [x] `npm run typecheck:runner`
- [x] 対象ESLint
- [x] `git diff --check`

## Coordinator Review

2026-09-05にattempt 1のReport、Summary、実差分、Acceptance Criteriaを突合した。`TaskExecutionBoundary`内の直接process startを除去し、検証・継承済みの`TaskExecutionOsBoundary.start`だけへcommand、args、resource gate、isolationを渡す。`start`を持たない宣言だけのCapability、継承失敗、不正なChild返却はいずれもprocess開始済みとして扱わず`DISABLED`になる。実証済みproduction OS capabilityは追加していないため、ADR 0003の`RELEASE_BLOCKER`も維持している。

Coordinator独立確認はUnit 5件、macOS Integration 3件、`npm run typecheck:runner`、対象ESLint、`git diff --check`がすべて成功した。R3のauthenticated ingressは先取りしていない。
