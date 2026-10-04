# AWOP-05-10-R46: RunnerのAI設定とCUIを既存PRへ統合

- 状態：DONE
- 所有Repository：awop-runner
- Environment Profile：none
- 優先度：P1
- 見積もり：4人日
- Group Branch：coordination/runner-setup-copy-20261002
- Integration target：main
- 対応要件：requirements/05-local-runner.md、requirements/09-interface-and-artifacts.md 13、requirements/12-acceptance-scenarios.md、利用者の「全てPRに反映」依頼
- 依存：AWOP-05-10-R42、R43、R44（DONE）。保存候補のAPI Contractで並行統合可
- 受入Gate：各境界の必要な実DB／結合検証はCoordinatorが最終Snapshotで実施

## 目的

通常Checkoutに残る既存変更を保全して既存Group PRへ統合し、既受入機能の安全条件と必要な検証を維持する。新機能の推測追加や無関係なRefactorを行わない。

Native AI Agent設定、CLIの検出・設定保存、CUIコマンド登録・起動停止・Task読取・chat、HTTP会話配線、packageと文書・Testを統合する。初回設定のAI入口とNative実行時PATHを含む既存差分を確認する。最新R43の自己登録解除・pending／receipt再試行、停止遷移、手動一時停止、Repository／Credential保持を後退させない。実AI Providerへ会話を送信せず既存Fixtureで確認する。配布生成・署名・公証・利用者App更新は行わない。

## 入力と統合方法

仕様RepositoryのGit対象外 `implementation-tasks/acceptance-artifacts/pr-all-deltas-20261004/runner/manifest.tsv` と同じDirectoryの `working/`、`base/`、`source-head.txt` が固定入力。これらは進捗を持たないソース保全Snapshotであり、正式Ticketが正本。全Pathについて、PRへ追加、既存PRと同等、最新PRの修正を優先して統合、生成物として除外、のいずれかをReportで説明する。

Source HEADからの差分とGroup HEADの双方を照合し、全ファイル上書きでPR専用の受入済み修正を失わない。新規扱いのPathもGroup側にある場合は比較する。Scope内の不足Test・型・Production配線は必要最小限に修正する。入力snapshotは読取り専用。通常Checkoutを編集・Stage・Commitせず、Host指定Worktreeだけを変更する。不足PathはCoordinatorへ返す。

## Write Scope

- `.github/workflows/ci.yml`
- `tests/fixtures/awop-05-10-c1-macos-installation/index.ts`
- `tests/integration/awop-05-10-c1-macos-installation.test.ts`
- `README.md`
- `docs/dev/initial-analysis-repository-binding.md`
- `docs/dev/runner-distribution.md`
- `native/runner-ai-agent.swift`
- `native/runner-host.swift`
- `native/runner-onboarding.swift`
- `package-lock.json`
- `package.json`
- `packaging/release.ts`
- `src/cancel/remote-cancel-http.ts`
- `src/cancel/remote-cancel-repository-binding-state.ts`
- `src/installation/installation-lifecycle.ts`
- `src/installation/launch-agent.ts`
- `src/installation/runner-command-registration.ts`
- `src/repository/repository-identity.ts`
- `src/runtime/cli-task-transport.ts`
- `src/runtime/installation-composition.ts`
- `src/runtime/main.ts`
- `src/runtime/remote-cancel-loop.ts`
- `src/runtime/remote-cancel-production-host.ts`
- `src/runtime/runner-ai-agent-settings.ts`
- `src/runtime/runner-app-uninstall.ts`
- `src/runtime/runner-availability-sync.ts`
- `src/runtime/runner-cli-bridge.ts`
- `src/runtime/runner-cli-chat.ts`
- `src/runtime/runner-conversation-production-host.ts`
- `src/runtime/runner-local-control.ts`
- `src/runtime/runner-repository-setup.ts`
- `src/runtime/runner-task-read-defaults.ts`
- `src/transport/conversation-transport-http.ts`
- `tests/fixtures/runner-ai-agent-settings.ts`
- `tests/fixtures/runner-start-transition-service.ts`
- `tests/fixtures/runner-start-transition.ts`
- `tests/integration/awop-09-21-c11/runner-owner-cli-composition.test.ts`
- `tests/integration/runner-availability-sync.test.ts`
- `tests/integration/runner-native-cli-path.test.ts`
- `tests/integration/runner-repository-setup.test.ts`
- `tests/unit/awop-05-04-launchagent.test.ts`
- `tests/unit/awop-05-08-runner-installation-lifecycle.test.ts`
- `tests/unit/awop-05-10-r7-app-onboarding.test.ts`
- `tests/unit/awop-05-10-r7-dmg-distribution.test.ts`
- `tests/unit/awop-09-22-c2-runner-cli-task-read.test.ts`
- `tests/unit/fixtures/runner-repository-setup-child.ts`
- `tests/unit/runner-ai-agent-ui.test.ts`
- `tests/unit/runner-app-removal.test.ts`
- `tests/unit/runner-app-uninstall.test.ts`
- `tests/unit/runner-availability-sync.test.ts`
- `tests/unit/runner-cli-bridge.test.ts`
- `tests/unit/runner-cli-chat.test.ts`
- `tests/unit/runner-command-registration.test.ts`
- `tests/unit/runner-first-setup-ai.test.ts`
- `tests/unit/runner-local-control.test.ts`
- `tests/unit/runner-onboarding-edit-menu.test.ts`
- `tests/unit/runner-onboarding-finish-button.test.ts`
- `tests/unit/runner-onboarding-start-button.test.ts`
- `tests/unit/runner-onboarding-uninstall.test.ts`
- `tests/unit/runner-repository-setup-ui.test.ts`
- `tests/unit/runner-repository-setup.test.ts`
- `tests/unit/runner-system-certificate-trust.test.ts`

必要なIntegration収集と必須DB TestのCI接続は既存 `.github/workflows/ci.yml` とTest型検査設定の最小変更に限り許可する。

## 対象外

秘密値・環境実値・Raw Log・署名素材・配布Binary・生成物のCommit、Main直接変更、Merge、Force Push、外部公開、実ユーザーRunner／Keychain／Applications／開発DB操作、WorkerによるCommit／Push／PR操作。

## 受け入れ条件

- [x] manifest全Pathを照合し、取り込み／同等／安全な統合／生成除外の根拠を示して取りこぼしをなくす
- [x] 既存機能とR35〜R44の安全条件・認可・復旧を維持し、Runtime間の公開ContractとSource境界を守る
- [x] 対象Test・型検査・LintまたはNative Build・diff check成功。DBや実結合が必要なPathと実行手順を列挙し、skipを成功としない
- [x] 秘密情報・生成物・Conflict marker・ローカル絶対Pathを成果へ含めず、通常Checkoutと入力Snapshotを保全する

## 検証分担

### 保存後の5 Pathを同じTicketへ統合

R48の照合で、通常Checkoutに保存後変更の5 Pathを確認した。Runnerの入力Directory内 `followup/manifest.tsv` と `followup/working/` を追加の読取り専用固定入力として保存。package／lockの0.1.22整合、Native executableのrealpath正規化、PATH／system CA用Fixtureの実Path整合を統合する。R43・R46既存差分を保持し、Path起動とNode entrypointの標準化を確認。CoordinatorのIPC検証はpass5／fail0／skip0で完了しており再実行不要。

### 既存PR CIの失敗を統合時に修正

PR #48のIntegrationで、登録済み使い捨てFixtureのuninstallに自己登録解除のportが未注入のため、macOS Installation C1の正常cleanupとupdate rollbackの二件が失敗した。解除条件を緩めず、専用合成Fixtureを現在のLifecycleへ接続する最小修正を行う。追加Write Scopeは `tests/fixtures/awop-05-10-c1-macos-installation/index.ts` と `tests/integration/awop-05-10-c1-macos-installation.test.ts`。通常CLI／実ユーザーAppは操作しない。Fixture対象の成功・解除失敗時保持を検証する。

Workerは変更に対応する局所Testと通常型検査、対象Lint／Native Buildを実行。各Repoの全体回帰は最終統合Snapshot／PR CIへ委譲する。実DBは専用loopback awop_testのみCoordinatorが実行し、開発・本番をResetしない。署名や実AI接続は本統合の完了条件ではない。

## READY判定

利用者が全残差分の既存PRへの反映を明示許可。SourceとGroup Branch／HEAD、保存Snapshot、既存R42〜R44 DONE、3 Worker IDLE、Repository間の非重複Scopeを確認済み。APIは保存入力に存在しMock先行可能、Coordinatorの最終Contract照合とDBGateを受入条件として保持する。

## Coordinator受入

attempt-01〜03を確認・回収。59元Pathと保存後5Pathを保全し、AI設定／CUI／Native PATH／Version0.1.22を統合。R43の自己解除・pending／receipt再試行とCUI登録rollbackを保持。Native実Node entrypoint、型検査、Native Build、局所Test成功。IPCはsocket許可環境で5pass／fail0／skip0。既存CI失敗のC1を合成解除Portへ接続し11pass、関連51passを確認。最終Runner／Route／専用DBの正常・通信失敗・応答紛失・Local部分失敗4pass／fail0／skip0。署名Trash Fixtureは既存条件によるskipを区別し、正式新版配布・実ユーザーApp更新・実AI送信は未実施。全体回帰はPR CIへ委譲。
