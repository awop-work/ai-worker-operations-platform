# AWOP-04-03-R13: PR #18 direct Integration Test compilation

- 状態：DONE
- 優先度：P0
- 見積もり：1人日（PR検証修正。親Ticketの標準工数へ二重計上しない）
- 種別：PR検証Follow-up（Integration Test typecheck／compiled CI collection）
- 対応要件：`requirements/04-workflow.md` §7.8、`requirements/10-deployment-and-quality.md` §18.2
- 対応AC：AWOP-04-03 AC-19
- 親チケット：AWOP-04-03
- 対象PR：[Control Plane #18](https://github.com/awop-work/awop-control-plane/pull/18)
- 対象Head Branch：`codex/awop-04-03-parent-pr`
- 所有Repository：`awop-control-plane`
- 依存：AWOP-04-03-D0、D1、D2、R4、R5、R6、R7、R8（すべてDONE）
- 受入Evidence依存：AWOP-04-03-R9（R9 Integration Testの型修正）、AWOP-04-03-R14（D2 Integration Test import修正）。R10／R11のTestは本Ticketでcompiler input／fresh artifactを確認し、専用DB／CI Gateは各所有Ticketで受け入れる

## 目的

Control Plane TypeScript test buildへAWOP-04-03直下のIntegration Testを含め、R3／R4既存GateおよびR5／R6／R7必須DB Gateがfresh buildからcompiled Testを実行できるようにする。R9 Integration Testも同じ対象へ含め、変更対象TypeScript検査と専用DB受入を成立させる。

## 修正判断

現行`tsconfig.control-plane-tests.json`の`tests/integration/awop-*/**/*.test.ts`は、直下にある`awop-04-03-*.test.ts`をcompiler inputへ含めていない。`tsc --listFilesOnly`にもこれらのsourceが現れず、fresh buildではR5 compiled Integration Testが生成されない一方、R3／R4／R5／R6／R7 CI Gateはそのcompiled pathを必須としている。R13のinclude追加で、既存D2 Integration Testの旧module pathとR9 Integration Testのproposal union narrowing不足も検出された。これらはconfig TicketのScope外であり、D2 importはR14、R9 Test型はR9で修正する。現在の`dist`に残る古いArtifactはfresh buildのEvidenceに使わない。

## Write Scope

- `tsconfig.control-plane-tests.json`

このRepository相対Pathだけを変更する。CI Workflow、製品Source、Prisma Schema／Migration、既存Test本体、Runner／Protocol、UI、main、PR Merge／Pushは変更しない。

## 対象

- [x] `tests/integration/awop-04-03-*.test.ts`をTypeScript test projectへ明示的に含める
- [x] D0／D1／D2、R4〜R9の直接配置Integration Testがfresh test buildで出力されることを確認する
- [x] R3／R4／R5／R6／R7 CI Gateが参照するcompiled pathを保つ

## 対象外

- Test内容／期待値、CI commandやGate counterの変更
- R9／R10製品挙動、R11 Schema／Migrationの変更
- 全Integration Testの一括収集や無関係なTypeScript config整理

## 受け入れ条件

- [x] TypeScript file listにD0／D1／D2、R4〜R9の直接配置Integration Testが含まれる
- [x] test buildが各sourceに対応する`dist/control-plane-tests/tests/integration/*.test.js`をfresh outputへ生成する
- [x] R3／R4／R5／R6／R7 Gate対象Artifactが存在し、変更対象TypeScript／compiled buildが成功する
- [x] 通常のcompiled test collection、対象Lint、`git diff --check`が成功する

## 検証

- [x] `npx tsc -p tsconfig.control-plane-tests.json --listFilesOnly`で対象sourceを確認
- [x] cleanな一時`outDir`へのTypeScript emitとcompiled path確認
- [x] `npm run typecheck:control-plane-tests`、`npm run build:control-plane-tests`
- [x] `npm run test`（通常の`RUN_DATABASE_INTEGRATION=0`）
- [x] 対象Lint、`git diff --check`
