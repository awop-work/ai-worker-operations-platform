# AWOP-08-04-R27: ViewerのBaseline Draft読取権限修正

- 状態：DONE
- 優先度：P1
- 見積もり：0.5人日
- 種別：PRレビュー追補
- 対応要件：`requirements/02-project-access.md` §4.3、`requirements/08-maps.md` §13.8〜§13.9
- 対応AC：AWOP-08-04親TicketのAC-09、`PROJECT_VIEW` read境界
- 親チケット：AWOP-08-04
- 対象PR：#78
- 依存：AWOP-08-04-R25

## 目的

`PROJECT_VIEW`を持つViewerがBaseline Draftの内容と履歴を閲覧できるようにし、編集・提出・確定などのMutation権限は従来どおり拒否する。

## Group実装境界

Group IDは`AWOP-08-04-PR78-FOLLOWUP`、Integration targetは`main`、Group BranchはPR #78 Source Branchの`codex/awop-08-04-pr`とする。開始Base commitはCoordinatorがDispatch直前に再確認する。R25が同じLifecycle Testを変更したため、R25受入後に開始し、同一Fileを他の未完了Ticketと同時に変更しない。

## Write Scope

- `src/control-server/analysis/baseline-draft-lifecycle.ts`
- `tests/unit/awop-08-04-baseline-draft-lifecycle.test.ts`
- `implementation-tasks/summaries/tickets/08-maps/AWOP-08-04-R27/`（新規Summaryのみ）

Project permission matrix、Map／Draft persistence、API Route、画面、他Ticket、`implementation-tasks/EXECUTION_ORDER.md`、Commit／Pushは変更しない。

## 対象

- [x] `read()`と`history()`は有効なProject Membershipと`PROJECT_VIEW`認可結果を正本とし、ViewerというRoleだけを理由に拒否しない
- [x] Viewerの`save()`／`edit()`／`submit()`／`confirm()`拒否を維持する
- [x] Viewerのread／history許可とMutation拒否をUnit Testで固定する

## 対象外

- `PROJECT_VIEW`や標準Roleの権限Matrix変更
- 解析担当者のDraft edit／submit主体境界（既存R17〜R19）
- Project Adminのconfirm、Map Version反映、Audit、Schema／Migration
- Draft内容の表示項目やAPI responseの新規追加

## 受け入れ条件

- [x] Viewerが`PROJECT_VIEW`認可済みの場合、Baseline Draftの`read()`と`history()`がRepositoryへ到達し、結果を取得できる
- [x] ViewerがBaseline Draftの`save()`／`edit()`／`submit()`／`confirm()`を実行できず、拒否前にPersistence副作用がない
- [x] Member／Project Adminの既存Lifecycle、Audit、Version、Role境界を回帰させない
- [x] 実差分がWrite Scope内に限定され、Ticket固有Test、対象Typecheck／Lint、`git diff --check`が成功する

## 検証

- [x] `npm run build:spikes`
- [x] `node --test dist/spikes/tests/unit/awop-08-04-baseline-draft-lifecycle.test.js`
- [x] R22〜R26の関連Baseline／Runner focused regression
- [x] `npm run typecheck:spikes`
- [x] 対象ESLint
- [x] `git diff --check`

## 実装メモ

`PROJECT_VIEW`の認可結果をread境界の正本とし、Mutation側のRole制限は変更しない。Viewerの閲覧を許可するためにPermission MatrixやDraft persistenceへ後方互換層を追加しない。

## Coordinator受入記録（2026-09-05）

WorkerのSummary、実差分、Write Scope、Acceptance Criteriaを突合した。`BaselineDraftLifecycle.read()`／`history()`では`PROJECT_VIEW`認可後のViewer追加拒否を除去し、`save()`／`edit()`／`submit()`／`confirm()`の拒否とPersistence／binding副作用なしを維持している。Viewerのread／history成功、Mutation拒否、既存Lifecycle境界をUnit Testで確認した。

Coordinator側で`npm run build:spikes`、R27 Lifecycle Unit 7件、R22〜R26関連Focused Test 39件、`npm run typecheck:spikes`、`npm run typecheck:web`、対象ESLint、`git diff --check`が成功したため、R27を`DONE`として受け入れた。変更後HeadのPR CI、main統合後の親AC-09再確認は継続Gateとする。
