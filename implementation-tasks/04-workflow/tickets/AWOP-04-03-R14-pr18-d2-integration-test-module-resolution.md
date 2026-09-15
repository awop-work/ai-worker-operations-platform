# AWOP-04-03-R14: PR #18 D2 Integration Test module resolution repair

- 状態：DONE
- 優先度：P0
- 見積もり：1人日（PR検証修正。親Ticketの標準工数へ二重計上しない）
- 種別：PR検証Follow-up（D2 Integration Test module resolution）
- 対応要件：`requirements/04-workflow.md` §7.8、`requirements/10-deployment-and-quality.md` §18.2
- 対応AC：AWOP-04-03 AC-19
- 親チケット：AWOP-04-03
- 対象PR：[Control Plane #18](https://github.com/awop-work/awop-control-plane/pull/18)
- 対象Head Branch：`codex/awop-04-03-parent-pr`
- 所有Repository：`awop-control-plane`
- 依存：AWOP-04-03-D2（DONE）

## 目的

D2の直接配置Integration Testに残る旧Worker Launch Gate importを既存canonical moduleへ合わせ、AWOP-04-03 Integration Test群のTypeScript検査を通せる状態にする。Testの挙動と製品Sourceは変更しない。

## 修正判断

R13で直接配置Integration Testをcompiler inputへ追加した結果、`tests/integration/awop-04-03-d2-worker-task-proposal-integration.test.ts`が存在しない`workflow/worker-launch-gate.js`をimportしていることが判明した。R12はD2 Unit Testだけを修正しており、このIntegration Testは対象外だった。必要なexportは既存の`run-controller/worker-launch/worker-launch-gate.ts`にあるため、Test importだけを正規化する。

## Write Scope

- `tests/integration/awop-04-03-d2-worker-task-proposal-integration.test.ts`

このRepository相対Pathだけを変更する。製品Source、D2 Unit Test、R9 Test、TypeScript設定、CI Workflow、Prisma Schema／Migration、Runner／Protocol、UI、main、PR Merge／Pushは変更しない。

## 対象

- [x] Worker Launch Gateの3つのvalue importを既存canonical module pathへ合わせる
- [x] 既存D2 Integration Testの期待値、fixture、実行内容を維持する

## 対象外

- D2の製品挙動、公開Contract、Database fixtureの変更
- D2 Unit Test import（AWOP-04-03-R12で完了）
- R9のproposal union型絞り込み、TypeScript設定、CI Gateの変更
- Integration Testの仕様追加・削除、依存Package追加

## 受け入れ条件

- [x] D2 Integration Testが既存canonical Worker Launch Gate moduleをimportし、旧module pathを残さない
- [x] Databaseを要求しない直接Test実行でmodule resolutionを確認し、Test processが成功する（DB対象Caseの未実行はDB Evidenceとして扱わない）
- [x] 対象Lintと`git diff --check`が成功し、Test／製品挙動に無関係な変更がない

## 検証

- [x] `RUN_DATABASE_INTEGRATION=0 JITI_TSCONFIG_PATHS=true node --import ./node_modules/jiti/lib/jiti-register.mjs --test tests/integration/awop-04-03-d2-worker-task-proposal-integration.test.ts`（3 pass、DB対象2 skip、0 fail。skipはDB Evidenceに算入しない）
- [x] `npx eslint tests/integration/awop-04-03-d2-worker-task-proposal-integration.test.ts`
- [x] 対象Pathの`git diff --check`
