# AWOP-03-03-D0: Clarifying質問Schema・状態Gate

- 状態：DONE
- 優先度：P0
- 見積もり：3人日
- 対応要件：`requirements/03-request-contract.md` 6.1〜6.2、`requirements/07-conflict-and-gates.md` 10.2
- 対応AC：AC-01、AC-15のTask化前条件
- 親チケット：AWOP-03-03
- 依存：AWOP-03-01、AWOP-03-02

## Write Scope

- `src/control-server/request/request-state.ts`
- `src/control-server/request/clarifying-contract.ts`（新規。質問候補、回答方法、確定対象、Clarifying理由の契約）
- `src/control-server/persistence/clarifying-question-repository.ts`（新規。Clarifying項目の最小永続化境界）
- `src/control-server/persistence/request-repository.ts`（未解決Clarifying項目を検査するGate接続の最小変更だけ）
- `prisma/models/request-contract.prisma`（Clarifying項目とRequestへの関係だけ）
- `prisma/migrations/00000000000027_awop_03_03_clarifying_state_guard/`（新規前方Migrationだけ。既存Migrationは変更しない）
- `tests/unit/awop-03-03-D0-clarifying-schema-state-guard.test.ts`
- `tests/unit/request-repository.test.ts`（既存Request状態Fixtureの最小回帰更新だけ）
- `tests/integration/awop-03-03-D0-clarifying-state-guard.test.ts`
- `tests/integration/awop-03-01-request-persistence.test.ts`（既存Request状態Fixtureの最小回帰更新だけ）
- `implementation-tasks/summaries/tickets/03-request-contract/AWOP-03-03-D0/`のうち担当Workerが本Ticket用に新規作成するSummaryだけ

既存の`requester-runner-supervisor-contract.ts`／`requester-runner-supervisor.ts`、Contract Draft lifecycle、API Route、Approval、既存Migration、`package.json`、tsconfig、Ticket状態、`EXECUTION_ORDER.md`、領域READMEは変更しない。Supervisor Mockとの接続、Draft保存・差し戻し、会話Rule EngineはD1または後続Ticketの責務とし、D0は質問／理由SchemaとServer側の未解決項目Gateに閉じる。

## Group実行Context（2026-09-11）

- Canonical Group：`AWOP-03-03`
- Integration target：`awop-control-plane:main`（開始Base SHA：`b32fc9eff6fea139efd9586fff047f86758ab2e1`）
- Group Branch：`coordination/awop-03-03-04-01-09-02`（同一control-plane Session Worktreeで、他GroupとはWrite Scopeを分離）
- Branch owner：Coordinator
- Group Worktree：Agent Tooling管理のcontrol-plane Session Worktree
- Child Task：`AWOP-03-03-D0`。D0受入後に同一GroupのD1へ進む
- 並行境界：本Groupは`request`／Request Contract領域とMigration `00000000000027`だけを予約し、Task状態およびCommand Outboxの領域とMigration `00000000000028`／`00000000000029`には書き込まない

## Coordinator Review（2026-09-11、Attempt 1）

Worker-1のReportを確認して`_collect`を実行した。Clarifying質問Schema、理由分類、Project Scope付き永続化、Version付き解決、`CONTRACT_DRAFT`遷移Gateの実差分はWrite Scope内で、対象Lint、Schema検証、変更Sourceのstandalone TypeScript、Migration差分、`git diff --check`は成功している。固定`@awop/protocol`依存不足と共有`node_modules`の権限エラーにより対象TypeScript全体検査、専用Unit／DB Integration Testが未実行だが、これは再試行可能な実行環境条件であり、Ticket固有の外部／先行依存Blockerではない。Ticketは`IN_PROGRESS`を維持し、依存取得可能な環境で不足検証を同じSnapshotへ再実行する。

## Coordinator Review（2026-09-11、Attempt 2）

Worker-1のReportを確認して`_collect`を実行した。変更は既存のWrite Scope内で、Schema検証、型検査、Build、対象Lint、D0 Unit 4件、既存Request Repository Unit 8件、API target closure check、`git diff --check`が成功している。Worker実行時は専用`awop_test`が利用できずD0 Database Integrationを完了できなかったが、Coordinatorが同一Group Snapshotへ専用`awop_test`を適用してD0 Database Integration 1件を成功させた。受入対象の実装と検証Evidenceは揃っているものの、Runtime attemptの結果は`partial`のため、コード変更を追加せずcompleted outcomeを記録する再確認Attemptを要求する。Ticketは`IN_PROGRESS`を維持し、外部／先行依存Blockerにはしない。

## 目的

Supervisor提案をClarifying質問として安全に保存し、回答方法、確定対象、未解決理由がそろうまでCONTRACT_DRAFTへ進めない状態Gateを固定する。

## 対象

- [x] Supervisor提案を質問候補Schemaとして検証する
- [x] 質問へ具体的な選択肢または入力手順を持たせる
- [x] 回答後に確定する項目を質問へ記録する
- [x] 不足、曖昧さ、矛盾、優先順位未確定をClarifying理由として保存する
- [x] 未解決Clarifying項目がある間はCONTRACT_DRAFT遷移を拒否する
- [x] Server側の状態遷移検査を実装する

## 対象外

- Contract Draft本文の保存・差し戻し
- Explore Task、意味上のConflict Review、Supervisor本体
- 画面、Runner、Map、Human Gate、Cancel、横断E2E

## 受け入れ条件

- [x] 未解決のClarifying項目があるRequestからDraftを確定できない
- [x] 質問ごとに回答方法と確定対象が分かる
- [x] 不足・曖昧・矛盾・優先順位未確定を区別して保存できる
- [x] Supervisor出力だけで状態を変更せずServerが遷移を検査する

## 検証

- [x] Unit Test：質問Schema、Clarifying理由、状態Gate
- [x] 不完全回答、矛盾回答、Schema不正の否定Test

## Coordinator Acceptance（2026-09-11、Attempt 3）

Attempt 3のReport、Summary、実差分を突合した。Attempt 1／2で実装されたClarifying質問Schema、理由分類、Project Scope付き永続化、Version付き解決、`CONTRACT_DRAFT`遷移Gateの9Pathに追加変更はなく、すべてWrite Scope内である。質問ごとの回答方法と解決対象、4種類のClarifying理由、未解決項目がある場合のServer側遷移拒否を確認した。

`npm run db:validate`、`npm run db:generate`、対象ESLint、`npm run typecheck:control-plane-tests -- --pretty false`、`npm run build:control-plane-tests:compiled`、D0専用Unit 4件、既存Request Repository Unit 8件、Repository remaining Build、Coordinator専用`awop_test` Database Integration 1件、`git diff --check`が成功した。共有WorktreeのTask状態／Command Outbox差分は変更されておらず、Repository全体回帰は同一Groupの統合Snapshot／PR CIへ委譲する。

## 実装メモ

質問とClarifying理由の要件Schemaだけを実装し、会話用Rule Engineを作らない。D1がDraft lifecycleとSupervisor Mockを接続する。
