# AWOP-06-09-R3: PR #17 最新mainコンフリクト解消

- 状態：DONE
- 優先度：P0
- 見積もり：1人日（PR統合修正。親Ticketの標準工数へ二重計上しない）
- 種別：PR統合Follow-up（main conflict resolution／test collection preservation）
- 対応要件：`requirements/06-task-assignment.md` §9.1、§9.4、`requirements/10-deployment-and-quality.md` §18.2、§18.6
- 対応AC：AWOP-06-09の公平Admission・安全処理予約・必須Integration Gate、20.1共通安全確認
- 親チケット：AWOP-06-09
- 先行Follow-up：AWOP-06-09-R1、AWOP-06-09-R2（いずれもDONE）
- 対象PR：[Control Plane #17](https://github.com/awop-work/awop-control-plane/pull/17)
- 対象Head Branch：`codex/awop-06-09-parent-pr`
- 対象Head（最終確認時）：`17e7c82`
- Base（最終確認時）：`2aefea2`
- 所有Repository：`awop-control-plane`
- 依存：`origin/main`最新化、AWOP-06-09-R1、AWOP-06-09-R2

## 目的

PR #17を最新の`main`へ取り込み、既存のAWOP-06-09必須Test収集とmain側で追加されたTest収集を両立させた状態でCIを再実行可能にする。

## 修正判断

PR #17は現在`mergeStateStatus=DIRTY`／`CONFLICTING`であり、Remote mainを取得して確認した競合は`tsconfig.control-plane-tests.json`の1ファイルだけである。main側のRepository Ownership、AWOP-03-08、AWOP-07-05、AWOP-12-02の収集Pathと、PR #17側のQueue UnitおよびAWOP-06-04 child receipt収集Pathをunionで保持する必要がある。これは既存のAdmission実装を変更する指摘ではなく、PRを最新mainへ統合する必須Gateである。

既存のAWOP-06-09-R1／R2のSource、Test、Migration、CI設定を再実装しない。競合解消以外の差分、mainへの直接変更、Force Pushは行わない。

## Write Scope

- `tsconfig.control-plane-tests.json`

実装時はこのRepository相対Pathだけを手動修正する。`main`の取り込みで生成されるMerge commit以外に、Source／Prisma／Migration／Testの挙動を変更しない。対象Head Branch以外へCommit・Pushしない。

## 対象

- [x] 最新Remote mainをPR #17へforceなしで統合し、`tsconfig.control-plane-tests.json`の競合を解消する
- [x] main側の`tests/unit/control-server/task-assignment/queue/**/*.test.ts`、`tests/unit/control-server/repository-ownership/**/*.test.ts`、AWOP-06-04 child receipt、AWOP-03-08、AWOP-07-05、AWOP-12-02の収集を保持する
- [x] PR #17側のAWOP-06-09／Queue追加Test収集を保持する
- [x] 解消後Headで`git diff --check`、Control Plane TypeScript／対象Test、PR CIを確認する

## 対象外

- AWOP-06-09のAdmission／Scheduler／Safety処理のSource変更
- Prisma Schema／Migration、Web、Runner、Protocol、mainへの直接Commit
- Force Push、Merge、PR #17以外のBranch変更

## 受け入れ条件

- [x] PR #17のMerge状態が`CLEAN`／`MERGEABLE`になり、Head Branchへforceなしで解消CommitをPushしている
- [x] `tsconfig.control-plane-tests.json`がmain側とPR #17側の必須Test収集をすべて保持し、収集漏れ・重複・skipを生じない
- [x] 変更後HeadのControl Plane CIが成功し、AWOP-06-09 mandatory DB／concurrency Gateを含む必須Checkに失敗・skipがない
- [x] 競合解消以外のRuntime Source挙動と既存AWOP-06-09レビュー修正を変更していない

## 検証

- [x] `git diff --check`
- [x] `npm run typecheck:control-plane-tests`またはCI相当の対象TypeScript検査
- [x] `tsconfig.control-plane-tests.json`のmain／PR双方の収集Path確認
- [x] PR #17最新HeadのControl Plane CI、Merge状態、Head SHA確認

## 実装メモ

競合解消はmainをPR Branchへ取り込むMerge commitで行い、既存PR履歴をRebase／Force Pushで書き換えない。`tsconfig.control-plane-tests.json`は両Branchのincludeを保持するunionを最小修正とし、Test名だけを根拠に不要な収集Pathを追加しない。

## Coordinator受入Evidence（2026-09-15）

- Attempt 03のSummaryとTicket Scopeを照合し、最終PR #17 Head `17e7c82`、Base `2aefea2`、Merge状態`CLEAN`を確認した。
- main側とPR #17側の必須Test収集を19項目のunionで保持し、重複・欠落なし。未解決Conflict／unmerged entryなし。
- Summaryに記録されたControl Plane CI成功（AWOP-06-09 mandatory DB／concurrency Gateを含む）と`git diff --check`成功を受入Evidenceとする。
