# AWOP-05-10-R76-C: Control Planeの必要な未公開差分を残す

- 状態：DONE
- 所有Repository：awop-control-plane
- Environment Profile：none
- Group Branch：coordination/runner-setup-copy-20261002
- Base commit：89ad3090f6e0909e90addfba2f26cc9d5e6b2157
- Integration target：origin/develop
- 優先度：P1
- 見積もり：0.5人日
- 対応要件：親R76のSource整理、requirements/03-request-contract.md、requirements/05-local-runner.md
- 依存：AWOP-05-10-R74-C、AWOP-05-10-R74-CI、AWOP-05-10-R74-DB、AWOP-05-10-R74-M（DONE）

## 目的

古いCI等を処分対象とし、必要な未公開Sourceを最新受入Sourceに重ねて作業ツリーへ戻す。

## Write Scope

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
- `tests/integration/awop-09-21-c14/conversation-delivery.test.ts`
- `tests/integration/runner-availability.test.ts`
- `tests/integration/awop-05-10-r72/question-read.test.ts`
- `tests/integration/awop-05-10-r72/response.fixture.json`
- `tests/integration/request-intake-conversation.test.ts`
- `tests/unit/awop-05-10-r55-production-conversation.test.ts`
- `tests/unit/awop-05-10-r72-question-read.test.ts`
- `tests/unit/request-conversation-history.test.ts`
- `tests/unit/request-intake-context.test.ts`
- `tests/unit/request-intake-result-ingress.test.ts`
- `dist/local-source-cleanup/`（sanitized handoffと判断表）

## 受け入れ条件

- [x] 34 review入力の個別残す／処分判断を理由と共に引渡す。回答済み質問、返答を残すnotice、同一Runner/current世代の再接続後返信、Serializable conflict retryの必要差分を既存要件と照合して残す。新仕様は足さない。
- [x] 現在のmanual-only CI、4専用DB bootstrap、正規test discovery/tsconfig、C14安全fixture、RequestIntakeRejectionのclass-free constructorを保持する。古い版を丸ごと戻さない。
- [x] 認可・Project/owner/Request/version/session/restore-generation、秘密・許可外Pathの保護、安全停止、監査、明示承認を緩めない。入力の認可差分も機械的に採用せず、採用／処分理由を示す。
- [x] 整理したSourceが作業ツリーに存在し、対象compile/typecheck、局所unit、diff checkを確認。DB/実連携未確認は未確認とする。既存DB成功を変更後の成功として使わない。
- [x] 取り込み済み差分や旧Sourceを引渡しに再複製しない。新Scope・外部前提が必要なら最小の未確定事項を返す。

## Coordinator確認

attempt1を回収し、26変更fileの実差分、34個別判断・最終checksum、受入済みCI/C14/正規test入口がHEADと同一であることを確認してSource整理として_accept。単独未公開機能の完成・配布受入ではない。84局所unit pass/0fail/0skip、Prisma validate/generate（移行適用なし）、対象compile/typecheck/lint/diff check成功。sanitized Reportと5handoffは acceptance-artifacts/local-source-cleanup-r76/control-plane/ に保持。

再接続回収は最新Web intake・同一Runner/current世代だけ、旧Session CLOSED・現Session CONNECTED、本人/Request version/ACTIVE membership/固定Role/lease/CASを再確認。失効・世代違い・別Requester/Projectを許可しない。無効仕様はsavepoint rollbackと2値notice、認可/staleエラーは成功へ変換しない。Error constructorは現行factory保持。固定Role要件とProjectAuthorizationに沿うcatalog存在条件を確認。Migration適用/backfill、実DB競合、実Runner連携、全体回帰は未確認で、次の機能受入・PR前に必要なGateとしてhandoffへ明記。過去DB Evidenceを新Sourceの成功として流用しない。

## 入力とGate

仕様rootの acceptance-artifacts/branch-refresh-20261006/2026-10-05T15-54-05.754Z/control-plane/files/ が元未CommitSource。review-diffs.jsonのminus側が入力。入力と現行を読み、既存受入fixを残して必要hunkだけ統合する。入力はread-only、削除はCoordinatorが全判断確認後に担当。

review対象のうち ci.yml、request-production-composition.tsのimport/整形、run-compiled-tests.test.ts、tsconfig.control-plane-tests.json、request-intake-runner-process.tsの文言、R72/database.tsの旧bootstrapは処分候補。currentを優先し、意味のある未公開差分が本当にないか確認する。

R63/R67 active attemptなし、全Worker IDLE、CP group Source cleanでorigin/develop tree一致。R63共有Pathは本整理中にretryしない。Web契約は入力既存answeredQuestions/createdAtの固定Contractを使いR76-Wと連携、別Repo編集は禁止。

本Ticketは未CommitSourceの選別・復元であり、新機能受入やDB移行実施ではない。DB実行はCoordinatorに必要な入口を引渡すだけ。普通のcheckout、DB、環境秘密、GitHub/AI、Commit/Push、Session起動停止、他Repo、Toolingには触れない。ReportのSource変更・テスト・判断結果を恒久handoffへ残す。
