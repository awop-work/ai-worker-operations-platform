# AWOP-01-06-PROP-PR2: Runner PRを最新mainへ移植

- 状態：DONE
- 優先度：P0
- 見積もり：1人日
- 関連チケット：AWOP-01-06-PROP（受入済み実装のPR統合Follow-up）
- Execution Repository：`awop-runner`
- 依存：AWOP-01-06-PROP `DONE`、Runner PR #36作成済み、最新`origin/main`取得済み
- Environment Profile：`none`

## 目的

PR #36の既存PROP差分を最新`origin/main`の`src/execution/runner-task-ingress.ts`へ移植するため、CoordinatorがPR Branchへ適用できる限定Patchを作る。削除済みのRoot直下`runner-task-ingress.ts`を復活させず、Browser入口のCorrelation `requestId`や新Wire Fieldを追加しない。

## 作業境界

Host指定のRunner Worktreeでは既存Sourceを変更しない。`origin/main`とPR Head `draft/awop-01-06-prop-20260925`を読み、`origin/main`に適用可能なunified Patchを下記Write Scopeへ作成する。Patchは移動後のingressとそのOption契約・Parse、既存PRのtest-only Fixtureと対象Testだけを含む。Coordinatorが隔離したPR WorktreeでMerge、適用、局所検証、Commit、Pushする。WorkerはPR WorktreeやRemoteを変更しない。R8のactive attemptとはWrite Scopeを共有しない。

## Write Scope

### Runner

- `.awop-port-proposals/AWOP-01-06-PROP-PR2.patch`（`origin/main`からの限定差分）

## 受け入れ条件

- [x] 検証済み`taskId`、`executionId`、`operationId`、`sessionId`だけを移動後のTask ingressで安全なローカル追跡Projectionへ渡す
- [x] 対象Unit／Integration TestとLoopback Fixtureは最新mainのPath・Importに整合する
- [x] Root直下の旧Ingressを復活させず、Browser用`requestId`、新Wire Field、Protocol変更を含めない
- [x] Patchの適用先と未実施の検証をReportに明記し、秘密値・Raw Log・ローカル絶対Pathを含めない

## 検証

- [x] Patch対象Path、適用可否、Whitespaceを局所確認する。実行できないCheckはReportに明記する
- [x] CoordinatorがPR Branchに適用した最終差分、対象Typecheck／TestとGitHubの競合解消を確認する

## READY Gate

PROPの元Ticketは`DONE`。PR #36はOpenだが、最新mainがTask ingressを`src/execution`へ移したため旧Fileとのmodify/delete競合がある。Worker-2とWorker-3はIDLEで、R8とは独立の提案Patchのみを作る。既存Runtime Worktreeの未Commit実装には触れない。GitHubのBranch更新は利用者が承認済みで、Workerは外部接続しない。

## Coordinator Review（attempt-01・受入）

Worker-3の`completed` Reportと8 PathのPatchを確認して回収した。最新mainではIngressのOption型とParseが別Fileに分かれるため、その2 Pathを含めて追跡Projectionを移した。Coordinatorは隔離した最新main WorktreeへPatchを適用し、Runner Typecheck、Test Typecheck、対象Unit／Integration 7 Case、`git diff --check`を確認した。旧Root Ingress、Browser `requestId`の伝播、新Wire Field、Protocol変更はPR差分にない。PR #36へmainを含むMerge Commit `7aed628`を通常Pushし、GitHubの`MERGEABLE`／CI `validate`成功を確認した。Production HTTPS／WSS経路やStructured Log Sinkは元Ticketの対象外であり、今回の受入へ含めない。
