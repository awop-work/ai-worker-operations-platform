# AWOP-05-10-R47: Webの未反映画面差分を既存PRへ統合

- 状態：DONE
- 所有Repository：awop-web
- Environment Profile：none
- 優先度：P1
- 見積もり：4人日
- Group Branch：coordination/runner-setup-copy-20261002
- Integration target：develop
- 対応要件：requirements/02-project-access.md、requirements/05-local-runner.md、requirements/09-interface-and-artifacts.md、利用者の「全てPRに反映」依頼
- 依存：AWOP-05-10-R42、R43、R44（DONE）。保存候補のAPI Contractで並行統合可
- 受入Gate：各境界の必要な実DB／結合検証はCoordinatorが最終Snapshotで実施

## 目的

通常Checkoutに残る既存変更を保全して既存Group PRへ統合し、既受入機能の安全条件と必要な検証を維持する。新機能の推測追加や無関係なRefactorを行わない。

Repository登録と解除、Taskコメント表示名、Dashboard／Request／Approval／Finalizer／Map／招待の既存表示と操作変更、Loading／Skeleton、Runner設定UIとTestを統合する。既存R37の更新・停止再開・削除の相互排他、最新Version、focusと遅延応答の安全条件を維持する。Control Planeの保存済み候補ContractでMock先行可能だが、R45の最終APIとの差分をCoordinatorが照合する。AGENTSの開発ガイド変更も確認し、ポータブルな文書変更として妥当なら含める。next-env.d.tsのローカル生成差分は外部向けSource成果と区別する。

## 入力と統合方法

仕様RepositoryのGit対象外 `implementation-tasks/acceptance-artifacts/pr-all-deltas-20261004/web/manifest.tsv` と同じDirectoryの `working/`、`base/`、`source-head.txt` が固定入力。これらは進捗を持たないソース保全Snapshotであり、正式Ticketが正本。全Pathについて、PRへ追加、既存PRと同等、最新PRの修正を優先して統合、生成物として除外、のいずれかをReportで説明する。

Source HEADからの差分とGroup HEADの双方を照合し、全ファイル上書きでPR専用の受入済み修正を失わない。新規扱いのPathもGroup側にある場合は比較する。Scope内の不足Test・型・Production配線は必要最小限に修正する。入力snapshotは読取り専用。通常Checkoutを編集・Stage・Commitせず、Host指定Worktreeだけを変更する。不足PathはCoordinatorへ返す。

## Write Scope

- `.github/workflows/ci.yml`
- `tsconfig.test-render.json`
- `AGENTS.md`
- `next-env.d.ts`
- `src/app/current-user/CurrentUser.tsx`
- `src/app/current-user/CurrentUserMenu.tsx`
- `src/app/current-user/RunnerAvailabilityControl.tsx`
- `src/app/current-user/RunnerRegistrationRemoval.tsx`
- `src/app/current-user/current-user-api.ts`
- `src/app/globals.css`
- `src/app/human-gates/HumanGates.tsx`
- `src/app/invite-acceptance/InviteAcceptance.tsx`
- `src/app/loading.tsx`
- `src/app/project-dashboard/project-dashboard-api.ts`
- `src/app/project-dashboard/project-dashboard.module.css`
- `src/app/project-dashboard/project-dashboard.tsx`
- `src/app/project-dashboard/task-assignee.tsx`
- `src/app/project-entry/project-entry.tsx`
- `src/app/project-maps/project-maps.module.css`
- `src/app/project-maps/project-maps.tsx`
- `src/app/project-settings/project-removal.tsx`
- `src/app/project-settings/project-settings-api.ts`
- `src/app/project-settings/project-settings-logic.ts`
- `src/app/project-settings/project-settings.module.css`
- `src/app/project-settings/project-settings.tsx`
- `src/app/project-settings/repository-disconnection.tsx`
- `src/app/project-switcher/ProjectSwitcher.tsx`
- `src/app/projects/[projectId]/layout.tsx`
- `src/app/request-center/request-center-api.ts`
- `src/app/request-center/request-center.tsx`
- `src/app/request-contract-approval-api.ts`
- `src/app/request-contract-approval-logic.ts`
- `src/app/request-contract-approval.tsx`
- `src/app/runner-settings/runner-settings.module.css`
- `src/app/runner-settings/runner-settings.tsx`
- `src/app/runner/setup/RunnerSetupActions.tsx`
- `src/app/runner/setup/page.tsx`
- `src/app/runner/setup/runner-setup.module.css`
- `src/app/task-comments/TaskComments.tsx`
- `src/app/task-comments/task-comments-logic.ts`
- `src/app/task-finalizer/TaskFinalizerControls.tsx`
- `src/browser/api-client.ts`
- `src/components/ui/skeleton.tsx`
- `tests/api-client.test.ts`
- `tests/console-navigation/navigation.render.test.tsx`
- `tests/current-user/api.test.ts`
- `tests/current-user/interaction.integration.test.ts`
- `tests/current-user/render.integration.test.ts`
- `tests/fixtures/runner-availability-browser-build.ts`
- `tests/fixtures/runner-availability-browser.tsx`
- `tests/invite-acceptance/render.integration.test.ts`
- `tests/preview/fixtures.test.ts`
- `tests/preview/fixtures.ts`
- `tests/preview/server.ts`
- `tests/project-dashboard/render.integration.test.tsx`
- `tests/project-dashboard/task-assignee.render.test.tsx`
- `tests/project-settings/api.test.ts`
- `tests/project-settings/logic.test.ts`
- `tests/project-settings/render.integration.test.ts`
- `tests/project-switcher/render.integration.test.ts`
- `tests/request-center/api.test.ts`
- `tests/request-center/render.integration.test.ts`
- `tests/request-contract-approval.test.ts`
- `tests/request-contract-approval/scope.integration.test.ts`
- `tests/runner-settings/render.integration.test.ts`
- `tests/runner-setup/interaction.integration.test.ts`
- `tests/task-comments/api.test.ts`
- `tests/task-comments/interaction.integration.test.ts`
- `tests/task-comments/logic.test.ts`
- `tests/task-creation-access.test.ts`
- `tests/task-finalizer/interaction.integration.test.ts`
- `tests/task-finalizer/render.integration.test.ts`

必要なIntegration収集と必須DB TestのCI接続は既存 `.github/workflows/ci.yml` とTest型検査設定の最小変更に限り許可する。

## 対象外

秘密値・環境実値・Raw Log・署名素材・配布Binary・生成物のCommit、Main直接変更、Merge、Force Push、外部公開、実ユーザーRunner／Keychain／Applications／開発DB操作、WorkerによるCommit／Push／PR操作。

## 受け入れ条件

- [x] manifest全Pathを照合し、取り込み／同等／安全な統合／生成除外の根拠を示して取りこぼしをなくす
- [x] 既存機能とR35〜R44の安全条件・認可・復旧を維持し、Runtime間の公開ContractとSource境界を守る
- [x] 対象Test・型検査・LintまたはNative Build・diff check成功。DBや実結合が必要なPathと実行手順を列挙し、skipを成功としない
- [x] 秘密情報・生成物・Conflict marker・ローカル絶対Pathを成果へ含めず、通常Checkoutと入力Snapshotを保全する

## 検証分担

Workerは変更に対応する局所Testと通常型検査、対象Lint／Native Buildを実行。各Repoの全体回帰は最終統合Snapshot／PR CIへ委譲する。実DBは専用loopback awop_testのみCoordinatorが実行し、開発・本番をResetしない。署名や実AI接続は本統合の完了条件ではない。

## READY判定

利用者が全残差分の既存PRへの反映を明示許可。SourceとGroup Branch／HEAD、保存Snapshot、既存R42〜R44 DONE、3 Worker IDLE、Repository間の非重複Scopeを確認済み。APIは保存入力に存在しMock先行可能、Coordinatorの最終Contract照合とDBGateを受入条件として保持する。

## Coordinator受入

attempt-01と02を確認・回収。70元Pathのうち生成next-env一件を除いて追加／同等／安全統合を照合。Repository解除・コメント表示名・Request会話・Runner操作・その他画面とLoading変更を統合。API入力／DTO／拒否応答を最終Control Planeと照合。遅延応答・解除再送禁止・focus保持を対象422Testで確認。型検査・Lint・Production Build・diff成功。CIへ全48 UI Test収集を追加し、macOS bash3.2で全件収集と0件拒否を確認。実DBのRepository・コメント・会話・Runner拒否／復旧45件と自己解除実API結合4件を確認。全体回帰はPR CIへ委譲。
