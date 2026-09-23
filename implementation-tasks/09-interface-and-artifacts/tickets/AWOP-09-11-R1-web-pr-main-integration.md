# AWOP-09-11-R1: Web PRの現行main統合

- 状態：DONE
- 種別：PR統合追補
- 優先度：P1
- 見積もり：2人日
- 対応要件：[09](../../../requirements/09-interface-and-artifacts.md) 14.1、14.2
- 対応AC：AWOP-09-11の画面状態・Accessibility・Error回復・Role別不可視性
- 依存：AWOP-09-11-C0、AWOP-09-11-C1、Web PR #8、Web PR #9
- 関連親チケット：AWOP-09-11
- 所有Repository：`awop-web`

## 目的

受入済みAWOP-09-11-C0／C1のWeb成果を現行`main`へ重複・巻き戻しなく統合できる差分に整え、親単位の実装PRを作成可能にする。

## Write Scope

- `src/app/globals.css`
- `src/app/layout.tsx`
- `src/app/human-gates/HumanGates.tsx`
- `src/app/human-gates/human-gates-api.ts`
- `src/app/human-gates/human-gates-logic.ts`
- `src/app/human-gates/human-gates.module.css`
- `src/app/project-dashboard/project-dashboard-api.ts`
- `src/app/project-dashboard/project-dashboard-logic.ts`
- `src/app/project-dashboard/project-dashboard.module.css`
- `src/app/project-dashboard/project-dashboard.tsx`
- `src/app/project-settings/project-settings.tsx`
- `src/app/request-contract-approval.tsx`
- `src/app/runner-settings/runner-settings.tsx`
- `tests/human-gates/render.integration.test.ts`
- `tests/project-dashboard/api.test.ts`
- `tests/project-dashboard/browser-api-stub.ts`
- `tests/project-dashboard/fixtures.ts`
- `tests/project-dashboard/immediate-promise.ts`
- `tests/project-dashboard/logic.test.ts`
- `tests/project-dashboard/render-loader.ts`
- `tests/project-dashboard/render-react-shim.ts`
- `tests/project-dashboard/render.integration.test.tsx`
- `tests/project-settings/render.integration.test.ts`
- `tests/runner-settings/render.integration.test.ts`

WorkerはHost指定Worktreeの上記Pathだけを変更し、Branch切替、全体Stage、Commit、Push、PR作成は行わない。`.github/workflows/ci.yml`、Package、Lockfile、生成`dist-test`、`tsconfig.tsbuildinfo`、Control Plane／Runner／Protocolは変更しない。

## 対象

- [x] 現行`origin/main`のWeb PR #8のDashboard契約・認可表示とPR #9のHuman Gate operation shapeを保持し、C0／C1の状態表示・Error回復・Role別不可視性・Accessibility差分だけを統合する
- [x] Host Worktreeに残る既存差分を消さず、PRに含めるPathと除外する既存／生成Pathを明示する
- [x] Coordinatorが現行`main`基点のGroup PR Branchへ機械的に移せるよう、最終差分と検証EvidenceをReportに記録する

## 対象外

- 既受入の09-05／09-11要件を超えるUI・API・Domain変更、CI Runnerの変更、手動ブラウザ試験の代替主張
- 旧`main`との差分全体をそのままPRへ入れること

## 受け入れ条件

- [x] 現行`main`との差分にWeb PR #8／#9の巻き戻し、削除されたTest、CI設定変更が含まれない
- [x] AWOP-09-11の親ACとC0／C1の対象状態・否定系Testが統合後も成立する
- [x] 対象Typecheck、Lint、Test、Buildと`git diff --check`が成功し、未実施の実ブラウザ操作は区別して記録する

## 検証

- [x] 現行`main`を基点にしたPR差分のScope／契約確認
- [x] 対象render／logic Test、Typecheck、Lint、Build
- [x] `git diff --check`

## Coordinator開始ゲート（2026-09-23）

- C0／C1と親Ticketは`DONE`、Web PR #8／#9は`main`へmerge済みである。Host Worktreeの旧Head `76be53b`に残る09-11成果と、現行`origin/main` `5b3b3dd`の差分を確認した。
- 旧Headとの差分には09-05成果が混在し、現行mainとの差分にはPR #9のHuman Gate operation shapeの巻き戻し、PR #8由来Testの削除、self-hosted CI設定の巻き戻しが見える。これは外部Blockerではなく統合作業であり、既存差分を保護したままWorkerへ割り当てる。

## Coordinator受入記録（2026-09-23）

- Worker attempt-01の`completed` Reportを回収した。Typecheck、Lint、Test、Build、対象non-render 47件、render 21件、`git diff --check`の成功を確認した。
- 現行`main` `5b3b3dd`から作成したWeb PR #10のHead `4d19581e9c94823053b6f535b2742110f85c2fcd`は、Worker最終成果と対象15ファイルの内容が一致する。PR差分にCI設定、Package、API契約、PR #8由来Test削除、PR #9のHuman Gate operation shape巻き戻し、生成物は含まれない。
- 同Headのself-hosted CI run `35853438909`で`check`（Lint、Typecheck、Test、Build）が成功した。実ブラウザのKeyboard／Focus・モバイル幅手動操作は未実施で、既受入の静的CSS／ARIAとrender Evidenceから区別する。
