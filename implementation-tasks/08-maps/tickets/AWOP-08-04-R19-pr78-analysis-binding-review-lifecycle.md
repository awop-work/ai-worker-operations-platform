# AWOP-08-04-R19: PR #78 AnalysisBindingのDraft review lifecycle

- 状態：DONE
- 優先度：P1
- 見積もり：1人日
- 種別：PRレビュー追補
- 対応要件：`requirements/08-maps.md` §13.8〜§13.9、§13.11、`requirements/09-interface-and-artifacts.md` §16.4
- 対応AC：AWOP-08-04親TicketのAC-09
- 親チケット：AWOP-08-04
- 対象PR：#78
- 依存：AWOP-08-04-R18

## 目的

初期解析の短い取得用Binding TTLが、既にCLAIMEDされて保存されたDraftのレビュー時間まで制限しないようにする。新規Bindingの期限・Runner権限・Project／Repository／Task境界は維持し、既存Draftの編集・提出・確定だけを仕様に沿って終端まで継続できるようにする。

## Group実装境界

Group ID、Integration target、Group BranchはR9〜R18と同じ`AWOP-08-04-PR78-FOLLOWUP`／`main`／PR #78専用Branchとする。R18受入後にR19を単独dispatchする。

## Write Scope

- `src/control-server/persistence/baseline-draft-repository.ts`
- `src/control-server/analysis/initial-analysis.ts`（契約型／コメント／必要な最小変更だけ）
- `tests/integration/awop-08-04-baseline-draft-persistence.test.ts`
- `tests/unit/awop-08-04-baseline-draft-lifecycle.test.ts`
- `tests/unit/awop-08-04-initial-analysis-runner-binding.test.ts`
- `implementation-tasks/summaries/tickets/08-maps/AWOP-08-04-R19/`（新規Summaryのみ）

R17／R18のNode identity、Evidence／coverage Parser、Schema／Migration、増分解析、画面／Route、既存Ticket状態、親Ticket、`EXECUTION_ORDER.md`は変更しない。

## 対象

- [x] ACTIVE Bindingは期限前だけが新規Draft作成を許可し、期限後の新規作成・再利用を拒否する
- [x] BindingがDraft作成時にCLAIMEDとなった後は、`expiresAt`経過だけを理由に既存Draftのedit／submit／confirmを拒否しない
- [x] 既存Draft lifecycleでもProjectContext、analyst、Task／Repository／Runner binding、Map Version／commit stale guard、Project Admin confirm、Audit、Transaction rollbackを再検証する
- [x] Binding refresh、Runner再委任、権限拡張、無期限の新規Draft作成を追加しない

## 対象外

- Bindingの初期TTL値そのものの推測変更
- R17のRepository-scoped Node、R18のEvidence／coverage integrity
- Draft review UI、Supervisor Workflow、外部Git操作、PR自動Merge

## 受け入れ条件

- [x] controlled clockでACTIVE Bindingの期限後にDraft createが失敗する
- [x] 同じBindingで作成済みのDraftについて、期限経過後のedit／submit／Project Admin confirmが成功し、最終Map／Evidence／Auditが一度だけ反映される
- [x] 期限経過後も別Project、別Repository、別Task、別Runner、別analyst、stale Map Version、権限外Actorの操作は従来どおり拒否される
- [x] TTL lifecycleのFocused Unit／Integration、対象Typecheck／Lint、`git diff --check`が成功する

## 検証

- [x] controlled clockを使った期限前／期限後のBindingとDraft lifecycle Test
- [x] 既存のDraft lifecycle、stale拒否、Admin限定confirm、Audit／rollback回帰
- [x] 対象Typecheck、対象ESLint
- [x] `git diff --check`
- [x] 必要なDB IntegrationはCoordinatorがR19最終Snapshotで専用`awop_test`へ実行する

## 実装メモ

現行実装はDraft createだけでなく、CLAIMED Bindingを参照するedit／submit／confirmでも`expiresAt`を検査する。§13.8のDraft確認・修正・提出は初期解析取得の30分以内に完了することを要求していないため、期限は未CLAIMED Bindingの取得窓として扱い、CLAIMED後はDraftの所有者・状態・Scope・VersionをLifecycle fenceとして使う。新規Binding作成と既存Draft終端の信頼境界は混同しない。

## Coordinator受入記録

- [x] Worker Report、実差分、Acceptance Criteria、局所Validationを確認する
- [x] 期限後の既存Draft lifecycleと、期限後の新規create拒否を確認する

### Coordinator Evidence（2026-09-05）

- attempt-01の`completed` Reportと`implementation-tasks/summaries/tickets/08-maps/AWOP-08-04-R19/20260904T213028Z-worker-1.md`を確認し、`_collect AWOP-08-04-R19`を実行した。実差分はR19のWrite Scope内で、R18のParser／Node／Evidence境界、Schema／Migration、親Ticket、`EXECUTION_ORDER.md`に変更はない。
- R19のcontrolled-clock Unit／Integrationと既存境界回帰を確認した。Baseline Draft lifecycle Unitは6/6、Runner binding Unitは6/6、専用`awop_test`を有効化したPersistence Integrationはfake 17＋real 3の20/20で成功した。期限後のACTIVE新規create拒否、CLAIMED Draftのedit／submit／confirm、Map／Evidence／Audit一回反映、stale／権限／Scope／rollback境界を確認した。
- `npm run typecheck:web`、`npm run build:spikes`、R19対象5 PathのESLint、`git diff --check`が成功した。Repository-wide Full CheckとPR CIは最終R19 SnapshotのIntegration Gateへ委譲する。
