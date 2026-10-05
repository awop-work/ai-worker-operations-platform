# AWOP-05-10-R77-C: Control Plane未公開修正のPR検証

- 状態：IN_PROGRESS
- 所有Repository：awop-control-plane
- Environment Profile：none
- Group Branch：coordination/runner-setup-copy-20261002
- Base commit：89ad3090f6e0909e90addfba2f26cc9d5e6b2157
- Integration target：origin/develop
- 優先度：P1
- 見積もり：0.5人日
- 対応要件：親R77、requirements/02-project-access.md §4、requirements/03-request-contract.md、requirements/05-local-runner.md
- 依存：AWOP-05-10-R76-C（DONE）。DB processはR77-Rのbuild完了を待つ

## 目的

R76で残したControl Plane修正を最終Sourceの全体回帰と必須DB Gateで検証し、安全にPRへ引渡す。

## Write Scope

- `.github/workflows/ci.yml`（後続でCoordinator提示Runner fullSHAの固定入力だけ更新）
- `prisma/models/request-contract.prisma`
- `prisma/schema.prisma`
- `prisma/migrations/20261005143000_clarifying_question_answered_at/migration.sql`
- `prisma/migrations/20261005150000_conversation_application_notice/migration.sql`
- `src/app/api/projects/[projectId]/requests/route-implementation.ts`
- `src/app/api/projects/[projectId]/requests/[requestId]/conversation/route-implementation.ts`
- `src/control-server/persistence/clarifying-question-repository.ts`
- `src/control-server/persistence/request-conversation-operation-repository.ts`
- `src/control-server/request/request-api.ts`
- `src/control-server/request/request-conversation-store-contract.ts`
- `src/control-server/request/request-plan-control.ts`
- `src/control-server/request/request-conversation-history.ts`
- `src/control-server/request/request-intake-context.ts`
- `src/control-server/request/request-intake-result-ingress.ts`
- `src/control-server/runner-transport/request-conversation-transport.ts`
- `src/control-server/runner-transport/runner-availability.ts`
- `src/control-server/runner-transport/task-transport.ts`
- `src/control-server/runner-transport/transaction-retry.ts`
- `tests/integration/runner-availability.test.ts`
- `tests/integration/request-intake-conversation.test.ts`
- `tests/integration/awop-05-10-r72/question-read.test.ts`
- `tests/integration/awop-05-10-r72/response.fixture.json`
- `tests/unit/awop-05-10-r55-production-conversation.test.ts`
- `tests/unit/awop-05-10-r72-question-read.test.ts`
- `tests/unit/request-conversation-history.test.ts`
- `tests/unit/request-intake-context.test.ts`
- `dist/retained-source-pr-validation/`（sanitized検証handoff）

## 受け入れ条件

- [ ] 現在の採用差分26fileをレビューし、npm run check と残る正規Typecheckが成功。対象file以外の不具合は最小追加scopeを報告し、無断で広げない。
- [ ] 正規compiled DB入口を最終Sourceから準備し、2 migration/backfill、WAITING中回答済み、別Request拒否、部分仕様rollback/notice、最新Web replyのSession回収、owner/membership/binding/version/generation失効拒否、P2034 conflict retryの実DBGateをCoordinatorへ引渡す。
- [ ] DBを実行しない。Coordinatorが既存guarded helperでloopback awop_testの新しいowned schemaを使用し、SourceのGateを確認する。過去成功・skipは今回成功にしない。
- [ ] manual-only intake CI/正規test discovery、受入C14安全fixture、Error factory、安全停止/Path/秘密/認可/監査/明示承認を保持。CI Runner fullSHAは提示前に推測で変更しない。
- [ ] 既知R76局所成功を保持し、最終検証counts/skip理由、Source checksum、DB入口と不足をsanitized handoffに記録。

## Gateと制約

all Workers IDLE、current dirty26fileはR76採用Sourceとして所有既知、origin/develop更新なし、R63 attempt CLOSED/同時retryなし。CPだけ編集。入力はR76恒久handoffと現行Source。R77-W/Rは非重複Repo。DBGateはCoordinator-owned、Source失敗修正は本Ticketのretryで扱う。通常checkout、他Repo、credential/env secret、実AI/実Runnerアプリ、Session再起動、Commit/PushはWorker対象外。全体checkで不可逆な開発Data操作を行わない。

## Attempt 2 修正指示

Coordinator専用DB検証: intake45件中44成功、owner変更拒否の新規caseだけREQUEST_PLAN_CONTROL_RUNNER_UNAVAILABLE。現在の実装ではOwner変更をclaim入口で拒否するためEMPTYまで進まない。新規否定系Testの期待を実際の正しい拒否Contractへ合わせ、拒否後のresult0・execution0を保持する。Product Sourceを弱めない。DBをWorkerから実行しない。Testの型検査・compiled再生成（既存check:prepare経路）を行い、Source checksum/handoffを更新する。CI Runner pinはCoordinatorから確定SHAを渡すまで変更しない。

## 最新利用者指示

追加ローカル検証を待たずPRを作成し、CIで確認する。Source修正はowner拒否Testの期待整合で完了し、これ以上check/buildを繰り返さない。CI固定Runner commitは cc331eedc8344d5e670939fa88be90f311fef50a の1行だけ更新し、即時handoff。PR本文は変更内容・実施済み検証だけとし、未完了検証の説明を載せない。Source acceptanceの内部Evidenceは保持する。
