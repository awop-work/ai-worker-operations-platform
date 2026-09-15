# AWOP-04-03-R12: PR #18 D2 test module resolution repair

- 状態：DONE
- 優先度：P0
- 見積もり：1人日（PR検証修正。親Ticketの標準工数へ二重計上しない）
- 種別：PR検証Follow-up（Control Plane test typecheck／build）
- 対応要件：`requirements/04-workflow.md` §7.3、§7.8、`requirements/10-deployment-and-quality.md` §18.2
- 対応AC：AWOP-04-03 AC-16、AC-19
- 親チケット：AWOP-04-03
- 対象PR：[Control Plane #18](https://github.com/awop-work/awop-control-plane/pull/18)
- 対象Head Branch：`codex/awop-04-03-parent-pr`
- 所有Repository：`awop-control-plane`
- 依存：AWOP-04-03-D2（DONE）
- 受入Evidence依存：AWOP-04-03-R11の全体TypeScript／Build Gate

## 目的

AWOP-04-03-D2のUnit Testに残っている旧`workflow/worker-launch-gate.js` importを、D2で定義済みのcanonical `run-controller/worker-launch/worker-launch-gate.js`へ合わせ、Control Plane test typecheck／buildを通す。Testの振る舞いと製品コードは変更しない。

## 修正判断

R10のimport修正後、`npm run typecheck:control-plane-tests`は`tests/unit/awop-04-03-d2-worker-task-proposal-integration.test.ts`の旧module path 1件だけで失敗する。canonical moduleはAWOP-04-03-D2のWrite Scope内に存在し、必要なconstantとtypeをexportしている。R9〜R11のWrite ScopeにD2 Unit Testは含まれないため、R11の通常TypeScript／Build Gateを成立させる修正を本Follow-upへ分離する。

## Write Scope

- `tests/unit/awop-04-03-d2-worker-task-proposal-integration.test.ts`

このRepository相対Pathだけを変更する。Run Controller／Worker Proposal実装、他のTest、Prisma Schema／Migration、CI Workflow、Runner／Protocol、UI、main、PR Merge／Pushは変更しない。

## 対象

- [x] Worker Launch Gateのconstant／type importを既存canonical module pathへ合わせる
- [x] 既存D2 Unit Testの期待値と実行内容を維持し、旧module path参照を残さない

## 対象外

- D2の製品挙動や公開Contractの変更
- R9／R10のTask Plan／Reconciliation実装
- R11のPrisma Schema、Migration、CI Workflow
- Unit Testの仕様追加・削除、依存Package追加

## 受け入れ条件

- [x] D2 Unit Testがcanonical Worker Launch Gate moduleをimportし、全Caseが成功する（6/6）
- [x] `npm run typecheck:control-plane-tests`と`npm run build:control-plane-tests`が成功する
- [x] 対象Lintと`git diff --check`が成功し、Test／製品挙動に無関係な変更がない

## 検証

- [x] `JITI_TSCONFIG_PATHS=true node --import ./node_modules/jiti/lib/jiti-register.mjs --test tests/unit/awop-04-03-d2-worker-task-proposal-integration.test.ts`（6/6）
- [x] `npm run typecheck:control-plane-tests`
- [x] `npm run build:control-plane-tests`
- [x] 対象ESLint、`git diff --check`
