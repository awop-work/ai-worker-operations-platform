# AWOP-08-03-C1-R1: Analyzer Draftの参照整合性・Map Version競合境界補正

- 状態：DONE
- 優先度：P0
- 見積もり：2人日（レビュー修正追補。C1の当初見積もりには追加計上しない）
- 種別：PRレビュー修正Follow-up
- 対応要件：[08 MapとRepository解析](../../../requirements/08-maps.md) 節13.5、13.8、13.9、13.11、13.12
- 親チケット：AWOP-08-03-C1
- 依存：AWOP-08-03-C1、AWOP-05-05
- 関連PR：#74

## 目的

PR #74の受入レビューで確認された、Change Set Draftの保存前検証と永続化境界の不足を補正する。古いMap Version、別Repositoryを対象とするTask、基準Commit不一致のDraftが保存されないことを、Server-ownedの検証とPrisma永続化経路で保証する。

## 仕様上の根拠

- 要件08 §13.5は各Mapを基準Commit SHAへ対応付け、Git差分・検証記録・Verified Impactの不一致時にBaseline Mapを更新しないことを定める。
- 要件08 §13.8は初期解析結果をBaseline Mapへ直接反映せずDraftとして保存することを定める。
- 要件08 §13.9は古いMap Versionを基準にした変更案を適用せず、最新Versionを確認することを定める。
- 要件08 §13.11／§13.12とAWOP-08-03親／C1のAcceptance Criteriaは、Project、Repository、参照先、Map Version、基準CommitをServer側で検証し、stale／cross-Repository Draftを保存しないことを求める。

## Write Scope

- `src/control-server/analysis/change-set-draft-ingress.ts`
- `src/control-server/persistence/map-change-set-draft.ts`
- `src/control-server/persistence/map-constraints/contracts.ts`
- `src/control-server/persistence/map-constraints/input.ts`
- `src/control-server/persistence/map-constraints/version.ts`
- `tests/unit/awop-08-03-analyzer-privacy-server-validation.test.ts`
- `tests/integration/awop-08-03-analyzer-draft-ingress.test.ts`
- `implementation-tasks/summaries/tickets/08-maps/AWOP-08-03-C1-R1/`のうち担当Workerが本Ticket用に新規作成するSummaryだけ

`prisma/schema.prisma`、`prisma/models/`、Migration、`src/local-runner/analysis-draft-transport.ts`、既存のAWOP-08-03親／C0／C1 Ticket、既存Summary、`package.json`、新しいTicket固有`tsconfig`は読み取り専用とする。既存Schemaで表現できるためSchema／Migrationは追加しない。上記Scope外の新規Port／Layerが必要になった場合は実装せず、CoordinatorへFollow-up要求を返す。

## 対象

- [x] Prisma Draft保存時に、current Map Versionの確認とMapChangeSet insertを同じDB整合境界で実行し、確認後のVersion遷移競合でstale Draftを保存しない
- [x] DraftのTaskが同一Projectかつ対象Repositoryに紐づく`TaskRepository`正本であることをServer-owned DB境界で確認し、wrong-TaskRepositoryを拒否する
- [x] Draftの`baseCommitSha`とcurrent Map Versionの永続化された基準Commitが一致することを検証し、不一致を拒否する
- [x] 既存のProject／Repository／Map Version／allowlist／認可／Map Change Setの安全なエラー契約を維持する

## 対象外

- Map Schema／Migrationの変更
- Baseline Mapへの適用、Map Change Approval、Task状態変更
- Runnerの送信allowlist、Source本文・完全Diff・Raw Logの扱いの再設計
- 初期解析で`taskId`を持たないDraft lifecycle（AWOP-08-04の責務）
- 外部DB、staging、production、実データ、Credentialの利用

## 受け入れ条件

- [x] current Map Versionの読取後に同Versionを`SUPERSEDED`等へ遷移させる競合を含むDB Integration Testで、古い`baseMapVersionId`のDraftが保存されず、安定したMap Version Conflictへ収束する
- [x] same-ProjectでもTaskRepositoryが別Repositoryまたは存在しないTaskのDraftを、MapChangeSet保存前に拒否する
- [x] current Map Versionの`baseCommitSha`とDraftの`baseCommitSha`が異なるDraftを保存前に拒否し、一致するDraftだけを通す
- [x] 既存のRunner送信→Server検証→Draft保存の正常系、cross-Project、cross-Repository、stale Map Version、allowlist外、認可拒否の契約を維持する
- [x] Prisma経路のDB Integrationは専用loopback `awop_test`（Container `awop-local-postgres`）だけで実行し、Credential値・接続文字列・実データを出力またはSummaryへ記録しない

## 検証

- [x] `tests/unit/awop-08-03-analyzer-privacy-server-validation.test.ts`の既存allowlist／path／Source否定系と追加の基準Commit／参照整合性Unit Test
- [x] `tests/integration/awop-08-03-analyzer-draft-ingress.test.ts`の既存正常系／否定系と、同一Projectのwrong-TaskRepository／baseCommit不一致／Version競合回帰
- [x] Prisma経路を専用loopback `awop_test`で実行する対象DB Integration Test。環境が安全に解決できない場合はDBへ接続せず未確認として報告する
- [x] 対象TypeScript、対象ESLint、`git diff --check`

## Coordinator受入Evidence（2026-09-03）

- 実差分をWrite Scopeと照合し、Source／Test 7ファイルと本Ticket用Summaryだけであることを確認した。Schema、Migration、Runner送信経路、Scope外Layerの変更はない。
- 専用Container `awop-local-postgres` がhealthyで、`awop_dev`と`awop_test`が分離していることを確認した。`awop_test`のみをresetし、既存Migration 00000000000000〜00000000000011を適用した。
- `tests/integration/awop-08-03-analyzer-draft-ingress.test.ts`を明示Opt-inで実行し、10 PASS、0 FAIL、0 SKIPを確認した。内訳は既存／in-memory 6件、Prisma DB 4件（正常系、TaskRepository不整合、基準Commit不一致、Version遷移競合）である。Fixture cleanupもTestの`after`処理で完了した。
- `tests/unit/awop-08-03-analyzer-privacy-server-validation.test.ts`は6 PASS、対象ESLint、`npx tsc -p tsconfig.spikes.json --noEmit --pretty false`、`npm run typecheck:web`、`git diff --check`は成功した。
- Repository全体Full Checkは既存のValidation ownershipに従いPR CIへ委譲する。上記のTicket固有Acceptance CriteriaとLocal DB Gateは充足したため、`_accept`を実行する。

## Coordinator開始ゲート（2026-09-03）

- PR #74（Head `88eb24660eb748785cd1837d64af7987e010091f`、Integration target `main`、merge base `64c646873e211b9a52491df79da401509669c2f7`）のレビューで、High 2件（current Map Version確認とDraft保存の非原子性、TaskとRepositoryの参照未検証）とMedium 1件（基準Commit同一性未検証）を確認した。
- レビュー内容を要件08 §13.5／§13.9、AWOP-08-03親／C1の「参照先・Map Version・基準Commitの検査」「別Repository・stale Draftを保存しない」と突合し、3件とも仕様上の修正が必要と判断した。
- Follow-upは完了済みC1へScopeを黙って追加せず、本Ticketへ分離する。Group BranchはPR #74の元Branch `codex/awop-08-03-c1`、所有者はCoordinator、Baseは上記merge base、source Headは上記PR Head、Integration targetは`main`とする。
- AWOP-07-01-C1-R1は別Worktree／別Write Scopeで進行中であり、本TicketのScopeと重複しない。
- DB Integrationは専用Local PostgreSQL Container `awop-local-postgres`内のloopback `awop_test`だけを対象とし、外部Resource、staging、production、Credential値、実データは使用しない。
