# AWOP-01-06-PROP-PR1: Control Plane PRを最新mainへ移植

- 状態：DONE
- 優先度：P0
- 見積もり：1人日
- 関連チケット：AWOP-01-06-PROP（受入済み実装のPR統合Follow-up）
- Execution Repository：`awop-control-plane`
- 依存：AWOP-01-06-PROP `DONE`、Control Plane PR #96作成済み、最新`origin/main`取得済み
- Environment Profile：`none`

## 目的

PR #96の既存PROP差分を最新`origin/main`のRequest Route／RequestApi構成へ移植するため、CoordinatorがPR Branchへ適用できる限定Patchを作る。最新mainでは`route.ts`は再Exportのみで、実処理は`route-implementation.ts`にある。新しい機能や未マージAWOP-05-11依存の持込みは行わない。Browser入口のCorrelation `requestId`はRunnerへ渡さない。

## 作業境界

Host指定のControl Plane Worktreeでは既存Sourceを変更しない。`origin/main`とPR Head `draft/awop-01-06-prop-20260925`を読み、`origin/main`に適用可能なunified Patchを下記Write Scopeへ作成する。Patchは既存PRの4 Pathと実処理の移動先`src/app/api/projects/[projectId]/requests/route-implementation.ts`だけを対象とし、Coordinatorが隔離したPR WorktreeでMerge、適用、局所検証、Commit、Pushする。WorkerはPR WorktreeやRemoteを変更しない。競合を避けるため、差分の意味を変える必要がある場合はReportで具体的に示す。

## Write Scope

### Control Plane

- `.awop-port-proposals/AWOP-01-06-PROP-PR1.patch`（`origin/main`からの限定差分）

## 受け入れ条件

- [x] Patchは`origin/main`上のRequest Route／RequestApiへPROPの内部Correlation引継ぎを移し、Browser用`requestId`をDomain Request ID・Runner Wireへ混入させない
- [x] 対象Unit／Integration Testは最新mainのAPIとImportに整合する
- [x] PatchはPR #96の4 Pathと実処理の移動先`route-implementation.ts`以外を変更しない。一般Task Result ingressなど未マージTransport依存を追加しない
- [x] Patchの適用先と未実施の検証をReportに明記し、秘密値・Raw Log・ローカル絶対Pathを含めない

## 検証

- [x] Patch対象Path、適用可否、Whitespaceを局所確認する。実行できないCheckはReportに明記する
- [x] CoordinatorがPR Branchに適用した最終差分、対象Typecheck／Test／LintとGitHubの競合解消を確認する

## READY Gate

PROPの元Ticketは`DONE`。PR #96はOpenだが、最新mainのRequest Route／RequestApiとの競合でMerge不可。Worker-2とWorker-3はIDLEで、Control Planeには同一Scopeのactive attemptがない。対象はPR移植Patch一つだけで、既存Runtime Worktreeの未Commit実装には触れない。GitHubのBranch更新は利用者が承認済みで、Workerは外部接続しない。

## Coordinator Review（attempt-01）

Worker-2の`partial` Reportと最新mainの`route.ts`を確認して回収した。`route.ts`は`POST`／`GET`の再Exportのみで、Request作成の実処理は`route-implementation.ts`に移っている。旧4 PathだけのPatchは機能を接続できない。上記の移動先1 Pathだけを追加し、同じTicketで再試行する。製品SourceやPR Branchはこのattemptで変更していない。

## Coordinator Review（attempt-02）

Worker-1の`completed` Reportと限定Patchの4 Pathを確認して回収した。最新mainの隔離WorktreeへPatchを適用し、Web SourceとControl Plane TestのTypecheck、対象4 PathのLintは成功。一方、対象Unit／Integrationの4 Case中1件がTest FixtureのProxy不変条件で失敗した。mainのRequestApi `create`は読み取り専用・再定義不可のPropertyであり、Proxyが異なる関数を返したため`isValidRequestApi`でTypeErrorになった。製品挙動の失敗とは判定しない。WorkerにFixtureを局所修正させ、対象4 Caseをまとめて確認してからPR #96へ統合する。

## Coordinator Review（attempt-03）

Worker-1の`completed` Reportと更新Patchを回収した。FixtureのProxyを既存APIに整合するSpyへ修正し、最新`origin/main`上の4 Pathだけを変更した。WorkerのTest Build、対象Unit／Integration 4 Case、Lintは成功。Coordinatorの隔離Worktreeでも4 CaseとWhitespaceを確認し、既存PR Branchに最新mainと移植Commitを通常Mergeした。PR #96への通常Push後、GitHubの競合判定は`MERGEABLE`。CI完了を最終受入のGateとする。

PR #96のHead `d262269`でGitHubは`MERGEABLE`／`CLEAN`、通常CheckとCritical database gatesは成功した。最終PR差分は上記の4 Pathだけで、Browser入口のCorrelation `requestId`をRunner Wireへ渡していない。PR Bodyも現状へ更新済み。Follow-upの受入条件を満たした。
