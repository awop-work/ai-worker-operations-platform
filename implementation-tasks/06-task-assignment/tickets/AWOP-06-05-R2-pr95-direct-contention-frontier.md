# AWOP-06-05-R2: PR #95 直接競合frontierの修正

- 状態：DONE
- 優先度：P0
- 見積もり：3人日（PRレビュー修正。親Ticketの標準工数へ二重計上しない）
- 種別：PRレビュー修正Follow-up
- 対応要件：[06 Task受領とTask Group](../../../requirements/06-task-assignment.md) §9.1、[07 ConflictとGate](../../../requirements/07-conflict-and-gates.md) §10.3、§10.4、§10.7、[10 DeploymentとQuality](../../../requirements/10-deployment-and-quality.md) §18.2
- 対応AC：AWOP-06-05のQueue／FIFO／依存再評価AC、20.1共通安全確認
- 親チケット：AWOP-06-05
- 対象Ticket：AWOP-06-05
- 対象PR：#95
- 依存：AWOP-06-05-R1、AWOP-06-02、AWOP-07-03

## Group実行Context

- Canonical Group：`AWOP-06-05`
- Integration target：`main`
- 現main SHA：`112b709694222152ccfe82639e12470c005b8ec9`
- Group Branch：`coordination/awop-06-05`
- Group Worktree：`/private/tmp/awop-06-05-group`
- Branch owner：Coordinator
- レビュー対象PR Head：`8416ec50dcb393e33d839414d90e08dbe3a30196`
- 再レビューコメント：`5139572629`
- PR：[#95](https://github.com/ka-akehi/ai-worker-operations-platform/pull/95)

## 目的

直接競合しないTaskを、別のTaskを介したconnected componentだけを理由に待たせない。Queue順は同じ対象を直接共有するTask間でだけFIFOとして適用し、直接競合のないfrontierを同時に受領可能にする。

## レビュー指摘と仕様突合

- 要件§10.3はREAD×READと物理的・意味的に独立したTaskを実行可能とし、§10.4のFIFO待機は同じ対象を順番に変更する場合に限定する。
- 要件§10.7は受領・再開時に最新のQueueと競合を再確認することを要求する。
- 現実装の`contentionSets()`は直接競合のconnected componentを一つのFIFO列にし、橋渡しTaskがあるだけで独立Taskを直列化している。

## Write Scope

- `src/control-server/task-assignment/queue/queue-ordering.ts`
- `tests/unit/awop-06-05-queue-ordering.test.ts`
- `tests/integration/awop-06-05-queue-ordering.test.ts`
- `implementation-tasks/summaries/tickets/06-task-assignment/AWOP-06-05-R2/`（担当Workerが本Ticket用に新規作成するSummaryだけ）

`queue-repository.ts`、`queue-contract.ts`、Prisma Schema／Migration、既存Task／Eligibility／Conflict／Claim／Lease／Reservation／Execution、公開API、UI、package設定、tsconfig、既存Summary、親Ticket、Area README、`EXECUTION_ORDER.md`、`main`は変更しない。R1で確定した信頼Clockとactive Queue制約を維持する。追加Pathが必要な場合は実装を広げず、必要最小Pathと理由を`partial` ReportでCoordinatorへ返す。

## 対象

- [x] connected componentを単一FIFO列へ変換せず、各Taskについて自分より前の直接contenderまたは同等のpartial-order frontierだけを使ってHeadを決める
- [x] 同じ対象を直接共有しないREAD×READ、対象の異なるWRITE×WRITEは後続Taskの存在にかかわらず同時に`receivable: true`／`isNext: true`とする
- [x] 同一対象WRITE×WRITEではQueue順の先行直接contenderだけを待たせ、依存未完了・Conflict再確認待ち・手動保留の安全停止を維持する
- [x] 次の回帰を追加する：Queue順 A → C → B、A=WRITE `node-a`、C=WRITE `node-b`、B=WRITE `node-a`+`node-b` のとき、AとCは同時Head、BだけがA/Cを先行Taskとして待機する

## 対象外

- Conflict Engineの判定規則、Human Gate、TaskのClaim／Lease／Reservation本体
- Queue timestamp、active Queue一意制約、Schema／Migrationの変更
- Queue公開API、UI、外部Service
- Queue全体のRepository-wide Full Check（最終SnapshotのPR CIへ委譲）

## 受け入れ条件

- [x] A/C/Bの橋渡しケースでAとCが同時に`receivable`かつ`isNext`、Bが`WAITING_FOR_TURN`となり、BがA/Cの直接先行Taskを待つことが既存Read Modelで確認できる
- [x] 独立READ×READ、独立WRITE×WRITE、targetless Taskが後続Taskによって一件へ直列化されない
- [x] 同一対象の直接競合では最古TaskだけがHeadとなり、後続は先行直接Taskを示して待機する
- [x] 既存の依存、Conflict再確認、手動保留、Queue順、R1の信頼Clock／重複active行の契約を壊さない
- [x] Write Scope内で対象Unit／必要なDB Integration、Typecheck、ESLint、`git diff --check`が成功する

## 検証

- [x] A/C/B connected-component回帰Unit Test
- [x] 独立READ×READと独立WRITE×WRITEの同時受領回帰Unit Test
- [x] 同一target直接競合と依存／Conflict待機の既存回帰
- [x] 必要な専用`awop_test` Queue Integration Test
- [x] 変更対象Typecheck、ESLint
- [x] `git diff --check`

## 実装メモ

`queuePosition`はProject全体の順位ではなく、各Taskの直接競合frontier内の位置として定義する。複数の直接先行TaskをRead Modelへ表現する必要がある場合も、既存契約を不必要に広げず、少なくとも直接先行Taskを待つ判定と安全な待機理由を維持する。後続Taskが先行Taskの対象を橋渡ししていても、直接競合がないTaskのHeadを奪わない。

## Coordinator補足検証（2026-09-09）

Worker実行環境で未接続だった専用loopback `awop_test` を、既存の承認済み `awop-local-postgres` に限定してCoordinatorが確認した。R2変更後SnapshotでQueue Integration 3件（同時Queue投入、依存再判定、重複active Queue拒否）を非Skipで実行し、3 passed／0 failed／0 skippedを確認した。Credential値、接続文字列、実データは記録していない。Reset、外部Resource操作、Repository-wide Full Checkは実行していない。

## Coordinator受入判定（2026-09-09）

attempt-04のReport／Summary、Group差分、受け入れ条件および検証結果を突合した。`d0927be`の直接競合frontier実装とA/C/B回帰、独立READ／WRITE・targetless・既存安全停止のTestを確認し、専用Queue Integration 3/3、Unit 10/10、対象TypeScript、ESLint、`git diff --check`が成功している。Write Scope外のProduct変更と未解決Blockerはなく、R2を受入可能と判定する。Repository-wide Full Checkは本Ticketの対象外としてIntegration Gate／PR CIへ委譲する。
