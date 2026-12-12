# AWOP-05-10-R48 Local Delta Contract Audit

## 対象と判定方法

2026-10-04に保存された4つのmanifestを正本として照合した。Runner 59 Path、Control Plane 55 Path、Web 70 Path、Protocol 0 Path、合計184 Path。Protocol manifestはヘッダーのみ。分類はR45 attempt02、R46 attempt02/03、R47 attempt02のReportと固定 `base/`・`working/` Snapshotおよび現在のruntime Sourceで照合した。各一覧のPathは所有Repository相対。R49受入後の追補2 Pathはmanifest分類と分けて記録し、重複しない全体対象は186 Pathとなる。

分類は追加（保存差分をPRへ含める）、同等（既存PRと同内容）、安全統合（受入済み修正・最新PR側の安全条件を保って統合）、生成除外（生成物として成果に含めない）。184件すべてに下記のいずれか一つを割り当てた。保存SnapshotのSHA-256を全manifest Pathで再照合した。

## 全manifest Path分類

### runner (59 Path)

**追加: 15**

- `native/runner-ai-agent.swift`
- `src/installation/runner-command-registration.ts`
- `src/runtime/runner-ai-agent-settings.ts`
- `src/runtime/runner-cli-bridge.ts`
- `src/runtime/runner-cli-chat.ts`
- `src/runtime/runner-local-control.ts`
- `src/runtime/runner-task-read-defaults.ts`
- `tests/fixtures/runner-ai-agent-settings.ts`
- `tests/integration/runner-native-cli-path.test.ts`
- `tests/unit/runner-ai-agent-ui.test.ts`
- `tests/unit/runner-cli-bridge.test.ts`
- `tests/unit/runner-cli-chat.test.ts`
- `tests/unit/runner-command-registration.test.ts`
- `tests/unit/runner-first-setup-ai.test.ts`
- `tests/unit/runner-local-control.test.ts`

**同等: 19**

- `docs/dev/initial-analysis-repository-binding.md`
- `packaging/release.ts`
- `src/cancel/remote-cancel-repository-binding-state.ts`
- `src/installation/launch-agent.ts`
- `src/repository/repository-identity.ts`
- `src/runtime/installation-composition.ts`
- `src/runtime/remote-cancel-loop.ts`
- `src/runtime/runner-availability-sync.ts`
- `src/runtime/runner-repository-setup.ts`
- `tests/fixtures/runner-start-transition-service.ts`
- `tests/fixtures/runner-start-transition.ts`
- `tests/integration/runner-availability-sync.test.ts`
- `tests/integration/runner-repository-setup.test.ts`
- `tests/unit/awop-05-04-launchagent.test.ts`
- `tests/unit/awop-05-10-r7-app-onboarding.test.ts`
- `tests/unit/awop-05-10-r7-dmg-distribution.test.ts`
- `tests/unit/fixtures/runner-repository-setup-child.ts`
- `tests/unit/runner-availability-sync.test.ts`
- `tests/unit/runner-repository-setup.test.ts`

**安全統合: 25**

- `README.md`
- `docs/dev/runner-distribution.md`
- `native/runner-host.swift`
- `native/runner-onboarding.swift`
- `package-lock.json`
- `package.json`
- `src/cancel/remote-cancel-http.ts`
- `src/installation/installation-lifecycle.ts`
- `src/runtime/cli-task-transport.ts`
- `src/runtime/main.ts`
- `src/runtime/remote-cancel-production-host.ts`
- `src/runtime/runner-app-uninstall.ts`
- `src/runtime/runner-conversation-production-host.ts`
- `src/transport/conversation-transport-http.ts`
- `tests/integration/awop-09-21-c11/runner-owner-cli-composition.test.ts`
- `tests/unit/awop-05-08-runner-installation-lifecycle.test.ts`
- `tests/unit/awop-09-22-c2-runner-cli-task-read.test.ts`
- `tests/unit/runner-app-removal.test.ts`
- `tests/unit/runner-app-uninstall.test.ts`
- `tests/unit/runner-onboarding-edit-menu.test.ts`
- `tests/unit/runner-onboarding-finish-button.test.ts`
- `tests/unit/runner-onboarding-start-button.test.ts`
- `tests/unit/runner-onboarding-uninstall.test.ts`
- `tests/unit/runner-repository-setup-ui.test.ts`
- `tests/unit/runner-system-certificate-trust.test.ts`

**生成除外: 0**

-

### control-plane (55 Path)

**追加: 27**

- `.env.example`
- `README.md`
- `src/app/api/projects/[projectId]/settings/route-implementation.ts`
- `src/app/api/projects/[projectId]/settings/route.ts`
- `src/app/api/projects/[projectId]/tasks/[taskId]/comments/route-serialization.ts`
- `src/app/api/runner/v1/conversation/send/route.ts`
- `src/app/api/runner/v1/repository-bindings/route-implementation.ts`
- `src/auth/server-bootstrap.ts`
- `src/auth/server-production-runtime.ts`
- `src/auth/server-runtime-owner.ts`
- `src/control-server/persistence/repository-ownership/github-branch-verification.ts`
- `src/control-server/persistence/repository-ownership/index.ts`
- `src/control-server/persistence/task-comment-repository.ts`
- `src/control-server/request/request-production-composition.ts`
- `src/control-server/runner-transport/request-cli-conversation.ts`
- `src/control-server/runner-transport/request-conversation-transport.ts`
- `tests/integration/awop-02-09-repository-ownership/repository-ownership.test.ts`
- `tests/integration/awop-09-14-C0/task-comment-repository.test.ts`
- `tests/integration/awop-09-14-C1/task-comment-fixture.ts`
- `tests/integration/awop-09-21-c14/conversation-delivery.test.ts`
- `tests/integration/runner-repository-setup.test.ts`
- `tests/unit/awop-02-01-auth-server-production-runtime.test.ts`
- `tests/unit/awop-09-14-C0-task-comment-repository.test.ts`
- `tests/unit/awop-09-14-C1-task-comment-api.test.ts`
- `tests/unit/awop-09-19-c5-automation-settings-api.test.ts`
- `tests/unit/awop-repository-branch-verification.test.ts`
- `tests/unit/awop-runner-cli-chat.test.ts`

**同等: 19**

- `prisma/migrations/00000000000061_awop_05_10_r35_receipt_intent/migration.sql`
- `prisma/models/runner.prisma`
- `src/app/api/auth/me/runners/[runnerId]/availability/route-implementation.ts`
- `src/app/api/auth/me/runners/[runnerId]/availability/route.ts`
- `src/app/api/auth/me/runners/[runnerId]/route-implementation.ts`
- `src/app/api/auth/me/runners/[runnerId]/route.ts`
- `src/app/api/runner/v1/availability/route-implementation.ts`
- `src/app/api/runner/v1/availability/route.ts`
- `src/app/api/runner/v1/repository-bindings/route.ts`
- `src/control-server/authorization/project-authorization.ts`
- `src/control-server/persistence/project-settings-read-repository.ts`
- `src/control-server/persistence/repository-runner-binding.ts`
- `tests/integration/awop-07-12-r6-runner-authentication.test.ts`
- `tests/integration/runner-registration-removal.test.ts`
- `tests/unit/awop-05-02-pairing.test.ts`
- `tests/unit/awop-05-02-runner-registration.test.ts`
- `tests/unit/awop-07-12-r6-runner-authentication.test.ts`
- `tests/unit/awop-09-19-c8-personal-runner-contract.test.ts`
- `tests/unit/runner-registration-removal.test.ts`

**安全統合: 9**

- `.github/workflows/ci.yml`
- `src/control-server/runner-transport/runner-availability.ts`
- `tests/integration/runner-availability.test.ts`
- `tests/unit/runner-availability.test.ts`
- `src/control-server/runner-transport/runner-authentication.ts`
- `src/control-server/runner-transport/runner-registration-removal.ts`
- `src/control-server/runner-transport/runner-repository-setup.ts`
- `tests/unit/runner-repository-setup.test.ts`
- `tsconfig.control-plane-tests.json`

**生成除外: 0**

-

### web (70 Path)

**追加: 52**

- `AGENTS.md`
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
- `src/app/runner-settings/runner-settings.tsx`
- `src/app/task-comments/TaskComments.tsx`
- `src/app/task-comments/task-comments-logic.ts`
- `src/app/task-finalizer/TaskFinalizerControls.tsx`
- `tests/console-navigation/navigation.render.test.tsx`
- `tests/current-user/render.integration.test.ts`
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
- `tests/task-comments/api.test.ts`
- `tests/task-comments/interaction.integration.test.ts`
- `tests/task-comments/logic.test.ts`
- `tests/task-creation-access.test.ts`
- `tests/task-finalizer/interaction.integration.test.ts`
- `tests/task-finalizer/render.integration.test.ts`

**同等: 11**

- `src/app/current-user/CurrentUser.tsx`
- `src/app/current-user/RunnerAvailabilityControl.tsx`
- `src/app/current-user/RunnerRegistrationRemoval.tsx`
- `src/app/current-user/current-user-api.ts`
- `src/app/runner/setup/page.tsx`
- `src/browser/api-client.ts`
- `src/components/ui/skeleton.tsx`
- `tests/api-client.test.ts`
- `tests/current-user/api.test.ts`
- `tests/fixtures/runner-availability-browser-build.ts`
- `tests/fixtures/runner-availability-browser.tsx`

**安全統合: 6**

- `src/app/current-user/CurrentUserMenu.tsx`
- `src/app/runner-settings/runner-settings.module.css`
- `src/app/runner/setup/RunnerSetupActions.tsx`
- `src/app/runner/setup/runner-setup.module.css`
- `tests/current-user/interaction.integration.test.ts`
- `tests/runner-setup/interaction.integration.test.ts`

**生成除外: 1**

- `next-env.d.ts`

分類合計: manifest 184/184 Path。除外PathはWebの `next-env.d.ts` の1件。Runnerは15追加・19同等・21安全統合・4最新PR優先を安全統合に含む。Control Planeは27追加・19同等・9安全統合。Webは52追加・11同等・6安全統合・1生成除外。R49でmanifest後に統合された追加2 Pathは下記へ別記する。

## 通常Checkoutの保存後変更

通常Checkoutのstatus全Pathを184元Path、R46 attempt03の5入力、R49 attempt01と照合した。R46追補5入力は元manifest内の3 Pathと重複し、新しいPathを増やさない。R49の4変更Pathのうち `package.json` と `package-lock.json` は元manifest内のPathで、両方ともversion `0.1.23` を含むR49内容が統合済み。`native/runner-host.swift`、`tests/integration/runner-native-cli-path.test.ts`、`tests/unit/runner-system-certificate-trust.test.ts` はR46追補Hashと現在Checkoutが一致する。

R49 attempt01でmanifest外から追加されたRunner 2 Pathは `src/runtime/cli-task-coordinator-lock.ts` と `tests/unit/runner-help-output.test.ts`。CoordinatorはR49をDONE受入し、両Pathを統合済みと確認した。lock moduleはhelp起動時にSQLiteを遅延Importする既存実装と同じ動作を保ち、配置だけが異なる。help Testは新規Processでstderrが空で、SQLiteを読み込まずにhelpを表示する意味を保持する。R49はこの2 Pathを含む4 Pathの統合を報告し、上記package 2 Pathのversionを `0.1.23` に更新した。

Control Plane／Web／Protocolではmanifest外の通常Checkout status Pathを確認しなかった。固定Web WorktreeではR50が `tests/project-navigation-label.test.ts` の読込完了前後の期待を整合中である。これは通常Checkoutの追加変更ではなく、PR CI失敗に対する追補である。R50 attempt01を回収・受入し、対象Testと通常check（Lint・型検査・52件・Production Build）が成功。追補はPRへ反映済みで、最新HeadのCIは別途確認する。R49で特定されたRunner追加Pathとpackage更新は統合済みとして扱う。

## Runtime Source と保存Snapshotの差

固定runtime Sourceと `working/` をPath単位で比較すると、Runner 12、Control Plane 9、Web 7 Pathで同一ではない。これは通常Checkoutの保存後変更数とは別の比較である。R45〜R47 Reportとruntime Sourceの双方に変更があるため、Coordinatorは最終PR diffで下記Pathの採用内容を確定し、Snapshotの未統合差分と取り違えないこと。

Runner: `README.md`, `docs/dev/runner-distribution.md`, `native/runner-host.swift`, `native/runner-onboarding.swift`, `package.json`, `src/cancel/remote-cancel-http.ts`, `src/installation/installation-lifecycle.ts`, `src/runtime/runner-app-uninstall.ts`, `tests/unit/awop-05-08-runner-installation-lifecycle.test.ts`, `tests/unit/runner-app-removal.test.ts`, `tests/unit/runner-app-uninstall.test.ts`, `tests/unit/runner-onboarding-uninstall.test.ts`。

Control Plane: `.github/workflows/ci.yml`, `src/control-server/runner-transport/runner-authentication.ts`, `src/control-server/runner-transport/runner-availability.ts`, `src/control-server/runner-transport/runner-registration-removal.ts`, `src/control-server/runner-transport/runner-repository-setup.ts`, `tests/integration/runner-availability.test.ts`, `tests/unit/runner-availability.test.ts`, `tests/unit/runner-repository-setup.test.ts`, `tsconfig.control-plane-tests.json`。

Web: `AGENTS.md`, `next-env.d.ts`, `src/app/project-settings/repository-disconnection.tsx`, `src/app/runner/setup/RunnerSetupActions.tsx`, `tests/console-navigation/navigation.render.test.tsx`, `tests/project-settings/render.integration.test.ts`, `tests/runner-setup/interaction.integration.test.ts`。

## Repository間Contract照合

| Contract | Producer | Consumer | 結果 |
|---|---|---|---|
| Repository登録 | Web settings APIはPOST bodyを `{ repositoryUrl }` に限定。Control Plane settings routeがURLを正規化し、GitHub default branchとbranch endpointを確認後 `baseBranch` を保存・返却。 | Web登録画面はURLのみ送信し、Runner catalogはControl PlaneのrepositoryId、canonical remote、baseBranchを使う。 | 契約整合。branch not foundは422、remote非公開／未到達は検証エラーに分離。実GitHub応答未実施。 |
| Repository解除 | WebはDELETE bodyに `{ repositoryId }` を送信。Control Planeが操作主体・project・状態・安全条件を検査し、DISABLED結果を返す。 | Webは返却repositoryId一致とDISABLEDを検証し、403／409を拒否理由へ写像。Runner local setupは許可済みRepositoryのみ再確認。 | 入出力・拒否契約整合。Coordinatorの最終Runner実API／DB解除Gate結果は下記に記録。 |
| TASK_READ_CONTEXT | Control Plane repository-bindings endpointはRunner資格情報とACTIVE membership／bindingを確認し、projectId／runnerId／runnerBindingIdを返す。 | Runner `cli-task-transport` は同Actionを使ってTask読取前の実行Contextを取得する。 | action/field契約を照合。Coordinatorの専用DB/API Gate結果は下記に記録し、実AI実行の証拠とは扱わない。 |
| CLI会話送信・結果 | Control Plane runner conversation route/transportはProtocolのversion、Runner/session/generation、command identityを検証し、保存済み結果を返す。 | Runner HTTP transportは `/api/runner/v1/conversation/send` に送信し、同期結果か後続取得を扱い、stale session後の応答を捨てる。 | Request/Response境界とsession guardは一致。実AI送信はTicket制約上未実施、実DB/API gateは未確認。 |
| コメントauthorDisplayName | Control Plane repositoryは設定表示名（空白trim後）を優先し、なければGitHub account nameを `authorDisplayName` として直列化する。 | Web Task comment parserは `authorDisplayName` を読む。 | 一致。 |
| Runner Availability | Runner availability syncはintent・session/generationとRunner/project/repository/binding identityを送る。Control Plane APIは認証、binding/repository/permissionを検証し、current stateを返す。 | Runner受領gateはAVAILABLE以外を拒否し、Webはavailability state/versionを描画、pause/resumeを送る。 | 状態・識別子契約が整合。Coordinatorの専用DB／Runner API Gate結果は下記に記録。 |

## 認可・停止・復旧・情報境界

- Repository登録とRunner setupの書込みはmembership・project・device ownerをServer側Transactionで再認可し、cross-project参照を外部へ漏らさない。Repository登録はCanonical Identity競合を直列化し、Branch確認を永続化前に行う。
- Runnerの自己解除・availability／manual pause、credential失効時の停止、Task受領停止、Repository local state保持と再試行はR35〜R44の既存経路として実装されている。R46 reportはR43 HTTPS自己解除・pending/receipt再試行とCredential保持を維持したと記録。R45は受入済み認証・登録解除の修正を優先し、R47はavailability UIと遅延応答保護を維持した。
- Worker Reportsは差分内の conflict marker と開発者絶対Pathを検出しなかったと記録。R48でも保存Source・監査文書を秘密鍵・Credential形式・Conflict markerと利用者固有の絶対Pathについて走査した。一致した絶対Path文字列は汎用テストfixtureと検出対象の文字列だけで、ローカル環境のPathではない。Raw Logは成果へ含めていない。生成除外は `next-env.d.ts` のみ。R48 Workerは実AI、外部API、DB、署名・Native配布、CIを実行していない。Coordinatorが後続で実施したDB／API Gate結果は下記へ分けて記録し、R48 Workerの実行結果とは扱わない。
- 不要コードと責務境界について各Reportは既存責務に限定した変更、独立責務の専用module化、旧経路参照の整理を報告。R48 read-only照合で、追加の確定した製品欠陥は再現できなかった。

## 検証状態とCoordinator follow-up

- R45: Typecheck、対象Unit、compile済みUnit、ESLint、manifest hash、diff checkに加え、Coordinatorの専用DB Gate `1791054342206` は42 pass／0 fail／0 skip、会話DB Gate `1791054724210` は3 pass／0 fail／0 skip。
- R46: typecheck、test compile、Native build、複数対象Unit/Integration成功。R46 attempt03の追加5入力を統合し、追補入力Hashと現在内容はpackage 2 Pathを除き一致。R49でそのpackage Pathも更新され、両package versionは `0.1.23`。CoordinatorのIPC Gateは5 pass。
- R47: typecheck、Test型検査、対象422件、ESLint、Production build、manifest hash、diff check成功。実DB・実Runner・Browser結合未実施。
- R48/R49: manifest 184 PathとR46の5入力を照合し、R49で統合されたmanifest外2 Pathを加え、対象は186 unique Path。R49はTypecheck、compile、help regression、coordinator state process Test、diff checkを通過と報告。Coordinatorの最終Runner API／DB解除Gate `1791054853205` は4 pass／0 fail／0 skip。専用DB、会話DB、Runner API／DB解除、IPCの指定Gateは完了。
- R50: Webの既存 `tests/console-navigation/navigation.render.test.tsx` はloading完了後のnavigation表示へ期待値を整合中。R50完了前なので、全CI成功または最終PR全体回帰成功は主張しない。

Coordinator最終照合: R49の4 Runner Path、R50のnavigation Test、R45〜R47の保存差分が各PR Headに残ることを確認。元manifest184 Pathは独立した集合照合で欠落・重複なし。Runner追補2 PathとWeb CI追補1 Pathを別記する。最新PR CIはPR引渡し文書と各PRを参照。正式署名配布、実ユーザーApp更新、実AI送信、自動pollingはこの証跡で確認していない。IPC／DB/APIのGate成功はこれらの未実施作業を代替しない。

参照: `implementation-tasks/05-local-runner/tickets/AWOP-05-10-R45-control-plane-local-delta-integration.md`, `implementation-tasks/05-local-runner/tickets/AWOP-05-10-R46-runner-local-delta-integration.md`, `implementation-tasks/05-local-runner/tickets/AWOP-05-10-R47-web-local-delta-integration.md` とR45 attempt02、R46 attempt02/03、R47 attempt02、R49 attempt01 Reports。

Coordinator訂正: Control Planeの安全統合への分類変更はrunner-availability SourceとUnit／Integration Testの3 Path。R50対象は固定Web Worktreeのtests/project-navigation-label.test.tsで、通常Checkoutの追加変更ではない。

R51追補: CIで収集される既存tests/integration/parent-cli-task-gate/parent-cli-task-gate.test.tsを使い捨てGit Fixtureへ分離。Snapshot helperは変更せず、Git Checkout外からの7件も成功。Runner manifest外2 PathとWeb CI追補1 Path、Runner CI追補1 Pathを合わせて対象188 unique Path。

R52/R53追補: tests/integration/parent-cli-task-gate/parent-cli-runner-http.test.tsから外部ビルド依存の一件をtests/acceptance/shared-control-plane-loader.test.tsへ移動。通常5件skip0と入力不足failを確認し、最終Control Plane Buildを指定した実module検証もpass1／fail0／skip0。Claim RouteのTest Build includeを追加。2 Pathを加え190 unique Path。通常CIのzero-skip条件は維持し、新HeadのCIは再実行中。
