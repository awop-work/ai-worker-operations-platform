# AWOP-08-04-R15: PR #78 初期解析Task／Evidence provenanceの永続化

- 状態：BACKLOG
- 優先度：P0
- 見積もり：3人日（PR再レビュー追補）
- 種別：PRレビュー追補
- 対応要件：`requirements/08-maps.md` §13.7〜13.12、`requirements/09-interface-and-artifacts.md` §16.4、`requirements/04-workflow.md` §7.3〜7.4、ADR 0002、ADR 0006 §2〜§3
- 対応AC：AWOP-08-04親TicketのAC-09
- 親チケット：AWOP-08-04
- 対象PR：#78
- 依存：AWOP-08-04-R13、AWOP-08-04-R14

## 目的

初期解析を明示的なControl Server-owned `EXPLORE` Taskへ結び付け、Runnerの解析結果と確定済みBaseline Versionを既存のTask必須Evidenceとして同じProject／Transaction境界で追跡できるようにする。

## Group実装境界

Group ID、Integration target、Group BranchはR9〜R14と同じ`AWOP-08-04-PR78-FOLLOWUP`／`main`／PR #78専用Branchとする。R13／R14が受入済みであることを確認してから、同じGroup Branch上で逐次実装する。既存のTask／Evidence契約を緩めず、初期解析の専用境界だけを追加する。

## Write Scope

- `src/control-server/analysis/initial-analysis.ts`
- `src/control-server/analysis/baseline-map-draft.ts`
- `src/control-server/persistence/baseline-draft-repository.ts`
- `src/local-runner/analysis-draft-transport.ts`（初期解析のTask／Evidence metadata伝播だけ）
- `prisma/schema.prisma`（AnalysisBindingと既存Taskの関係を表す最小変更だけ）
- `prisma/models/task-workflow.prisma`
- `prisma/migrations/00000000000017_awop_08_04_analysis_task_evidence/migration.sql`（Schema変更が必要な場合のみ）
- `tests/unit/awop-08-04-initial-analysis-runner-binding.test.ts`
- `tests/unit/awop-08-04-initial-baseline-contract.test.ts`
- `tests/integration/awop-08-04-version0-initial-analysis.test.ts`
- `tests/integration/awop-08-04-baseline-draft-persistence.test.ts`
- `tests/integration/prisma-baseline.test.ts`（Migration／Schema replayの回帰だけ）
- `implementation-tasks/summaries/AWOP-08-04-R15/`（新規Summaryのみ）

R13／R14受入後の契約を除くGeneric Analyzerの増分解析、Task-bound `MapChangeSet`、Task自動作成、Task表示状態の新設、EvidenceのTask必須制約緩和、EvidenceへのSource本文／Raw Log保存、画面／Route、既存Migrationの編集、既存Ticket状態、`EXECUTION_ORDER.md`は変更しない。

## 対象

- [ ] 初期解析開始時に、同じProjectに存在し対象Repositoryを`TaskRepository`で参照する既存`EXPLORE` Taskを必須入力として検証し、AnalysisBindingへ非NULLの関係として保存する。TaskをRunnerやRequesterの入力だけで作成・信頼しない
- [ ] AnalysisBinding、Runner delegation、Draft作成／confirmで同じTask／Project／Repositoryの関係を再検証し、Task未指定、別Project、対象Repository未関連、Bindingとの不一致をfail-closedで拒否する
- [ ] 初期Baseline Draftの`taskId`と解析Evidence metadataを必須化し、既存の増分Draftの任意Task契約は変更しない
- [ ] Project Adminのconfirm Transaction内で、既存`Evidence` schemaのTask必須・Project複合FK・許可済み`evidenceKind`／`sourceKind`を使って、初期解析結果を同じTaskと新MapVersionへ関連付ける。解析Runnerは`sourceKind = RUNNER`とし、MapVersionの`createdByRunnerId`はServer-owned bindingのRunnerへ設定する
- [ ] Evidence insert、Draft／History、MapVersion／Node／Edge、MapRoot、Auditのいずれかが失敗した場合は同じTransactionをrollbackし、tasklessまたはEvidenceなしのBaseline confirmを成立させない
- [ ] Evidenceの`safeSummary`／Digestは許可された解析metadataだけを保持し、Source本文、Credential、Raw Log、絶対Pathを保存・送信しない

## 対象外

- 初期解析Taskを自動生成するTaskPlan／TaskGroup Workflowの新設または既存Workflowの再設計
- 増分解析のTask必須化、Generic Analyzerの変更操作／範囲契約の変更、Task Impact／Map Change Approval
- Evidence schemaのTask nullable化、JSON配列へのEvidence ID埋め込み、Source本文の永続化
- Repository登録だけでの解析開始、Runner権限の拡張、画面／Route、PRの自動Merge

## 受け入れ条件

- [ ] 既存の同一Project・対象Repositoryに関連する`EXPLORE` Taskを指定した初期解析だけがBinding／Delegationを通過し、Runnerが別Task・別Project・未関連Repositoryを指定しても解析・Draft保存・confirmを実行できない
- [ ] confirm後にDB queryで、初期解析Evidenceが明示Task、同じProject、確定MapVersion、Runner provenance、許可済みsafe summaryと結び付いていることを確認できる
- [ ] `MapVersion.createdByRunnerId`がBindingで検証済みのRunnerを指し、入力JSONやRunnerが任意のCreatorを決められない
- [ ] taskId欠落／不一致、Evidence欠落／不正、Task越境、Evidence insert失敗の各否定系でDraft、History、Map、Auditに部分Commitが残らない
- [ ] 既存の初期解析認可、Runner委任、Draft状態遷移、stale／Project境界、R13の全Repository契約、R14の`ACTIVE` Node投影を回帰させない
- [ ] Schema／Migration、対象Unit／DB Integration、対象Typecheck／Lint、`git diff --check`が成功する

## 検証

- [ ] 初期解析Taskの同一Project／Repository関係、Task／Runner mismatch、taskless confirmを検証するUnit／Integration Test
- [ ] 専用loopback PostgreSQL `awop_test`でEvidence、Task、MapVersion、Runner provenanceのqueryとTransaction rollbackを確認する
- [ ] `npm run db:validate`、`npm run db:generate`、対象Migration replay
- [ ] `npm run typecheck:web`、`npm run typecheck:runner`、対象ESLint
- [ ] `git diff --check`

## 実装メモ

ADR 0006 §2の「Evidenceは既存どおりTaskを必須とするため、初期解析のEvidenceはAWOP-08-04で明示的な解析Taskに関連付ける」を実装する。Taskは既存のControl Server-owned Workflowで作成されたものを参照し、R15が暗黙にTaskを生成しない。初期解析のEvidence種別は既存DBの許可値へ明示的に写像し、既存の`RUNNER` source契約を使う。Parser、Binding、Evidence、Map Versionの順序とrollback境界はWorkerが実装前に既存Transactionを確認し、互換層や未定義のTask状態を追加しない。
