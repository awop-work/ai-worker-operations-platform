# 09 Dashboard、内部API、Artifact

- 対応要件：[09 Dashboard、内部API、Artifact](../../requirements/09-interface-and-artifacts.md)
- 実装計画：[IP-09](../../implementation-plan.md)
- 標準工数：115人日

5人日を超えるチケットは親チケットである。着手前に受け入れ条件を変えず、1〜5人日の子チケットへ分割する。

## タスク作成導線の追補

利用者承認の[AWOP-09-23](./tickets/AWOP-09-23-task-creation-navigation.md)は、タスク一覧から作成・作成途中の相談再開へ進むWeb導線。親受入完了後に親単位で通常PRを作成する。

| ID | チケット | 工数 | 依存 | 状態 |
| --- | --- | ---: | --- | --- |
| AWOP-09-23 | [タスク画面からの作成・相談再開](./tickets/AWOP-09-23-task-creation-navigation.md) | 1 | AWOP-09-03、AWOP-09-04 | DONE |
| AWOP-09-23-C0 | [タスク作成と相談再開のWeb導線](./tickets/AWOP-09-23-C0-task-creation-entry.md) | 1 | AWOP-09-03、AWOP-09-04 | DONE |

## チケット

[AWOP-09-11-R6](./tickets/AWOP-09-11-R6-stash-develop-conflicts.md)は`DONE`。stash復元時の4ファイルの競合を解消し、設定画面41件・型検査・Lintを確認済み。

[AWOP-09-11-R7](./tickets/AWOP-09-11-R7-remaining-local-corrections.md)は`DONE`。復元した未統合のWeb表示・招待修正を[C0](./tickets/AWOP-09-11-R7-C0-remaining-web.md)、Control Planeのローカル招待処理を[C1](./tickets/AWOP-09-11-R7-C1-remaining-control-plane.md)で確認し、Web #27、Control Plane #124、仕様 #234の通常PRへ引渡し済み。Runtimeの必須CIは成功。

[AWOP-09-11-R5](./tickets/AWOP-09-11-R5-user-menu-layout-download.md) は名前メニューのProject／Runner配置と非対称な開閉を修正し、Runner配布情報がない時もダウンロード欄と理由を表示する追補。状態は `DONE`。390px／1440pxの表示、両順序の独立開閉、関連Validationを確認して受入済み。実ZIPの公開Uploadと配布情報の接続は未実施。

[AWOP-09-11-R4](./tickets/AWOP-09-11-R4-dashboard-request-rendering.md) は `DONE`。概要の設定取得を12リクエストから1リクエストへ絞り、本人情報と設定管理権限を共有した。不要なProject名更新も抑制。関連回帰、Typecheck、Test Compile、変更Path Lint、Buildを確認済み。

| ID | チケット | 人日 | 主な依存 |
| --- | --- | ---: | --- |
| AWOP-09-01 | [BrowserとRunnerの内部API契約](./tickets/AWOP-09-01-internal-api-contracts.md) | 10 | AWOP-01-02、AWOP-02-07 |
| AWOP-09-02 | [Runner Commandの耐久送信と再送](./tickets/AWOP-09-02-durable-runner-commands.md) | 12 | AWOP-01-04、AWOP-05-06 |
| AWOP-09-03 | [Project DashboardとTask画面](./tickets/AWOP-09-03-project-dashboard.md) | 14 | AWOP-03〜AWOP-08のRead Model |
| AWOP-09-04 | [Request、Approval、Gate、設定画面](./tickets/AWOP-09-04-action-screens.md) | 12 | AWOP-02、AWOP-03、AWOP-07 |
| AWOP-09-05 | [Map、Artifact、Evidence画面](./tickets/AWOP-09-05-evidence-screens.md) | 12 | AWOP-04、AWOP-08、AWOP-09-08 |
| AWOP-09-06 | [ProviderとAdapterの二重許可](./tickets/AWOP-09-06-provider-permissions.md) | 8 | AWOP-02-03、AWOP-05-03 |
| AWOP-09-07 | [招待メールAdapterと送信境界](./tickets/AWOP-09-07-invite-mail-adapter.md) | 5 | AWOP-02-05、AWOP-02-06 |
| AWOP-09-08 | [Artifact Storageと手動Preview](./tickets/AWOP-09-08-artifact-storage.md) | 10 | AWOP-01-03、B-04 |
| AWOP-09-09 | [Secret検査、隔離、伏字、再送](./tickets/AWOP-09-09-secret-scanner.md) | 12 | AWOP-05-05、AWOP-09-08 |
| AWOP-09-10 | [Audit Event、検索、認可](./tickets/AWOP-09-10-audit-events.md) | 10 | AWOP-13-07、AWOP-02-07、B-04 Revision 1 |
| AWOP-09-11 | [UI状態、基本Accessibility、Error試験](./tickets/AWOP-09-11-ui-quality.md) | 10 | AWOP-09-03〜AWOP-09-05 |
| **合計** |  | **115** |  |

### AWOP-09-01 分割済み子チケット

| ID | チケット | 工数 | 依存 | 状態 |
| --- | --- | ---: | --- | --- |
| AWOP-09-01-C0 | [内部API Schema・Version・Error契約](./tickets/AWOP-09-01-C0-api-schema-version-error-contract.md) | 5 | AWOP-01-02 | DONE |
| AWOP-09-01-C1 | [Browser／Runner認証境界・Project Scope結合](./tickets/AWOP-09-01-C1-auth-scope-contract-integration.md) | 5 | C0、受入済みAWOP-02-07-D0／D1契約 | DONE |
| AWOP-09-01-I1 | [Request／AuditのComposition Root接続](./tickets/AWOP-09-01-I1-production-composition-bridge.md) | 2 | C1、AWOP-03-01-D1、AWOP-09-10-C1 | DONE |
| AWOP-09-01-I1-R1 | [Production Compositionレビュー修正](./tickets/AWOP-09-01-I1-R1-production-review-corrections.md) | 1.5（レビュー追補） | I1、#69、#71 | DONE |

### AWOP-09-10 分割済み子チケット

| ID | チケット | 工数 | 依存 | 状態 |
| --- | --- | ---: | --- | --- |
| AWOP-09-10-C0 | [Audit Event Schema・Append-only Store](./tickets/AWOP-09-10-C0-audit-event-append-only-store.md) | 5 | AWOP-13-07、AWOP-13-15、AWOP-02-07-D0 | DONE |
| AWOP-09-10-C1 | [必須Audit Event受領・Project検索認可](./tickets/AWOP-09-10-C1-audit-ingress-search-auth.md) | 5 | C0、受入済みAWOP-02-07-D0／D1契約、B-04 Revision 1 | DONE |
| AWOP-09-10-R1 | [Audit／Project Scope依存循環レビュー](./tickets/AWOP-09-10-R1-dependency-cycle-review.md) | 1（レビュー） | AWOP-02-07-D0、AWOP-02-07-D1、AWOP-13-15 | DONE |

2026-09-08時点でAWOP-09-01とAWOP-09-10の子・追補、親Acceptance Criteria、局所ValidationをCoordinatorが受入し、両親を`DONE`とした。AWOP-02-07親の集約Acceptanceは両Ticketの完了条件ではなく、受入済みのD0／D1契約を依存Evidenceとして確認した。

### AWOP-09-08 分割済み子チケット

| ID | チケット | 工数 | 依存 | 状態 |
| --- | --- | ---: | --- | --- |
| AWOP-09-08-C0 | [Artifact Metadata・Storage・Project境界](./tickets/AWOP-09-08-C0-artifact-storage-contract.md) | 5 | AWOP-01-03、AWOP-02-07-D0、B-04 | DONE |
| AWOP-09-08-C1 | [手動Preview・明示共有・Audit結合](./tickets/AWOP-09-08-C1-manual-preview-share.md) | 5 | C0、B-04 | DONE |
| AWOP-09-08-R1 | [PR #89 Secret scan信頼境界](./tickets/AWOP-09-08-R1-pr89-secret-scan-boundary.md) | 3 | C1、AWOP-05-05 | DONE |
| AWOP-09-08-R2 | [PR #89 durable lifecycle・削除再照合](./tickets/AWOP-09-08-R2-pr89-durable-lifecycle-delete-reconcile.md) | 5 | C0、AWOP-09-10-C0、B-04 | DONE |
| AWOP-09-08-R3 | [PR #89 Transaction-bound共有](./tickets/AWOP-09-08-R3-pr89-transaction-bound-share.md) | 2 | R2、AWOP-09-10-C0 | DONE |
| AWOP-09-08-R4 | [PR #89 Migration baseline shape追随](./tickets/AWOP-09-08-R4-pr89-migration-baseline-shape.md) | 1 | R2、R3 | DONE |
| AWOP-09-08-R5 | [PR #89 rollback補償とlifecycle再試行整合](./tickets/AWOP-09-08-R5-pr89-rollback-compensation-lifecycle-retry.md) | 5 | R2、R3、R4、AWOP-09-10-C0 | DONE |
| AWOP-09-08-R6 | [PR #89 rollback補償失敗のdurable cleanup](./tickets/AWOP-09-08-R6-pr89-durable-rollback-cleanup.md) | 5 | R5、AWOP-09-10-C0、B-04 | DONE |
| AWOP-09-08-R7 | [PR #89 DELETE_FAILED cancel再照合](./tickets/AWOP-09-08-R7-pr89-delete-failed-cancel-reconcile.md) | 2 | R6、B-04 | DONE |
| AWOP-09-08-R8 | [PR #89 cleanup中Artifact ID再利用Fence](./tickets/AWOP-09-08-R8-pr89-cleanup-reuse-fence.md) | 3 | R7、B-04 | DONE |
| AWOP-09-08-R9 | [PR #89 削除確認不能のdurable failure再照合](./tickets/AWOP-09-08-R9-pr89-deletion-read-failure-reconcile.md) | 3 | R8、B-04 | DONE |
| AWOP-09-08-R10 | [PR #89 body write前のdurable staging ownership](./tickets/AWOP-09-08-R10-pr89-durable-staging-ownership.md) | 5 | R8、R9、B-04 | DONE |
| AWOP-09-08-R11 | [PR #89 transaction結果不確実性の再照合](./tickets/AWOP-09-08-R11-pr89-commit-ambiguity-reconcile.md) | 3 | R10、B-04 | DONE |

専用Group Branch `awop-09-08-artifact-storage`でC0／C1とR1〜R11、親Acceptance Criteriaを受入した。Head `3466dbbb`への再レビューHigh 2件は、補償失敗のdurable recoveryをR6、`DELETE_FAILED` cancel前のVolume再照合をR7で修正した。その後のPR #89 Head `64298705`への再レビューHigh 3件は要件違反と確認し、R8〜R10へ分割した。最終Head `0490a87d`への再レビューで、commit後reject時の補償deleteが正常bodyを消すHigh 1件を確認し、R11で補償前再照合とcommit-after-reject回帰を追加した。R11の専用DB Gate 28/28と変更後PR Head `81decf2`のBuild／Lint／Typecheck／Unit Test成功を確認し、親を`DONE`へ最終受入した。旧`awop-02-07-contract-gates`の成果は参考Evidenceに限定する。

### AWOP-09-06 分割済み子チケット

| ID | チケット | 工数 | 依存 | 状態 |
| --- | --- | ---: | --- | --- |
| AWOP-09-06-C0 | [Project／Runner Owner Provider許可Record](./tickets/AWOP-09-06-C0-provider-permission-records.md) | 4 | AWOP-02-03、AWOP-05-03、AWOP-09-01 | DONE |
| AWOP-09-06-C1 | [Policy Version・失効・Audit](./tickets/AWOP-09-06-C1-policy-version-revocation-audit.md) | 4 | C0、AWOP-13-06 Action Matrix | DONE |
| AWOP-09-06-R1 | [PR #93 Migration baseline CI修正](./tickets/AWOP-09-06-R1-pr93-migration-baseline.md) | 0.5 | C1、PR #93 | DONE |
| AWOP-09-06-R2 | [PR #93 Project-scoped Runner Owner許可とAudit接続](./tickets/AWOP-09-06-R2-pr93-project-scoped-owner-audit.md) | 5 | C0、C1、R1、PR #93レビュー指摘 | DONE |
| AWOP-09-06-R3 | [PR #93 Runner必須Gate・Queue scope分離・失効停止](./tickets/AWOP-09-06-R3-pr93-runner-gate-scope-revocation.md) | 5 | C1、AWOP-05-08-I1、PR #93レビュー指摘 | DONE |
| AWOP-09-06-R4 | [PR #93 current main Typecheck／Unit Test整合](./tickets/AWOP-09-06-R4-pr93-current-main-typecheck.md) | 1 | C0、C1、R1、R2、R3、現行`origin/main`、PR #93 CI失敗 | DONE |
| AWOP-09-06-R5 | [PR #93 Migration履歴・Schema Gate追随](./tickets/AWOP-09-06-R5-pr93-migration-history-schema-gate.md) | 1 | C0、C1、R1、R2、R3、R4、現行`origin/main`、PR #93再レビュー指摘 | DONE |

2026-09-07〜08、AWOP-09-06-C0／C1を専用Group Branchへ集約し、C0の実DB Integration 3/3、C1のMigration 24・専用 `awop_test` Integration 4/4（非Skip）・Generated Client・対象Validationを確認して両子Ticketを`DONE`へ受入した。親Acceptance Criteriaも二重許可、途中失効、Credential非記録のEvidenceで確認したが、PR #93のUnit Test CIでMigration baseline検証が失敗したため親を一時`IN_PROGRESS`へ戻した。R1のMigration修正と局所Validationを`DONE`へ受入し、修正後Head `fdef6376` のPR #93 Build／Lint／Typecheck／Unit Test全成功を確認したため親を`DONE`へ戻した。その後のPR #93再レビューでProject-scoped Owner許可、AI CLI必須Gate、Queue scope分離、失効時の永続状態遷移、Audit実Appendの不足を確認し、R2／R3を起票して親を`IN_PROGRESS`へ戻した。R2は専用 `awop_test` 4/4（非Skip）、Migration 25、Audit rollback、Generated Client、局所Validationを確認して`DONE`へ受入し、R3も実Runner経路と失効RollbackのEvidenceを確認して`DONE`へ受入した。current main統合後にUnit Test Typecheckの不整合が検出されたためR4を起票し、更新後PR CIまで親Acceptanceを保留する。

R4はcurrent main統合後のProject Context Fixture不整合を対象Unit Testだけで修正し、対象Unit 13/13、Spikes Typecheck、対象Lint、差分検査、変更後PR #93のBuild／Lint／Typecheck／Unit Test全成功を確認して`DONE`へ受入した。続くR5のMigration／Schema Gate追随と変更後PR #93 CIを確認したうえで、親AWOP-09-06を`DONE`へ最終受入した。

PR #93再レビューのMigration／Schema Gate不足に対してR5を起票した。Provider Permission／Execution Policy SnapshotのMigration自体は変更せず、exact history、Table、Project-scoped Key／FKをFresh `awop_test`で検証する。

R5はMigration 23〜25のexact history、3 Tableの列・Project-scoped Index／Foreign Key／Check制約、Credential非保持をIntegration Gateへ追随させた。専用`awop_test`で`prisma-table-definitions` 6/6、`prisma-baseline` 4/4、`migration-recovery` 2/2を非Skip・失敗0で確認し、変更後PR #93のBuild／Lint／Typecheck／Unit Test各`SUCCESS`とmerge commit `2f907c2737f3565bd0a0f4dd368a4c761a52e0c7`を確認して`DONE`へ受入した。親AWOP-09-06の対象、受け入れ条件、検証項目も最終確認し、親を`DONE`へ更新した。

### AWOP-09-04 C0 Integration Follow-up

| ID | チケット | 工数 | 依存 | 状態 |
| --- | --- | ---: | --- | --- |
| AWOP-09-04-C0-I1 | [Requester向けContract Version Read投影](./tickets/AWOP-09-04-C0-I1-requester-contract-version-read-projection.md) | 2 | C0、AWOP-03、AWOP-09-01 | DONE |

### AWOP-09-04 C1 Integration Follow-up

| ID | チケット | 工数 | 依存 | 状態 |
| --- | --- | ---: | --- | --- |
| AWOP-09-04-C1-I1 | [Human Gate Browser API・固定DTO](./tickets/AWOP-09-04-C1-I1-human-gate-browser-api.md) | 5 | AWOP-07-07-C0〜C2、AWOP-09-01 | DONE |
| AWOP-09-04-C1-I2 | [Human Gate／Project settings Composition Root接続](./tickets/AWOP-09-04-C1-I2-human-gate-browser-composition.md) | 2 | C1-I1、C2-I1、AWOP-09-03-C0-I1 | DONE |
| AWOP-09-04-C1-I3 | [Human Gate Webpack Module Resolution](./tickets/AWOP-09-04-C1-I3-human-gate-webpack-module-resolution.md) | 1 | C1-I1、C1-I2 | DONE |
| AWOP-09-04-C1-I4 | [Human Gate Browser Actor Context](./tickets/AWOP-09-04-C1-I4-human-gate-browser-actor-context.md) | 2 | C1-I1、C1-I2 | DONE |
| AWOP-09-04-C1-I5 | [Human Gate Authenticated Action Wiring](./tickets/AWOP-09-04-C1-I5-human-gate-authenticated-action-wiring.md) | 2 | C1-I3、C1-I4 | DONE |
| AWOP-09-04-C1-I6 | [Web CI Webpack Build接続](./tickets/AWOP-09-04-C1-I6-web-ci-webpack-build.md) | 1 | C1-I3、C1-I5、Web親Head | DONE |
| AWOP-09-04-C1-I7 | [Control Plane Build Module Resolution](./tickets/AWOP-09-04-C1-I7-control-plane-build-module-resolution.md) | 1 | C1-I4、C2-I1、Control Plane親Head | DONE |

AWOP-09-04-C1のattempt-01で判明したBrowser API／DTO不足を、C1のWeb Scopeへ混ぜないControl Plane追補として管理する。I1のRoute／Read／DTOを先行し、09-03-C0-I1と共有するCompositionをI2で接続した後にC1を再Dispatchする。実装成果は09-04親Control Plane PRへ集約する。

### AWOP-09-04 C2 Integration Follow-up

| ID | チケット | 工数 | 依存 | 状態 |
| --- | --- | ---: | --- | --- |
| AWOP-09-04-C2-I1 | [Project／Runner設定Read API・固定DTO](./tickets/AWOP-09-04-C2-I1-project-runner-settings-read-api.md) | 5 | C2、AWOP-02、AWOP-09-01 | DONE |

AWOP-09-04-C2 attempt-02で確認されたProject／Repository／Provider／Runner設定Read API不足を、C2のWeb Scopeへ混ぜないControl Plane追補として管理する。C2-I1は共有Compositionを変更せず、既存Read Portから安全DTOを構成したが、attempt-01はComposition未接続と専用Integration skipを残して`IN_PROGRESS`で回収した。Composition接続はC1-I2へ集約し、成果は09-04親Control Plane PRへ集約する。

2026-09-20、C0〜C2とC0-I1／C1-I1〜I7／C2-I1を受入し、Web PR #5最終Head `9e789b2`とControl Plane PR #45最終Head `f7ee123`のCI成功、親Acceptance Criteria、統合Snapshotの構造を確認して親AWOP-09-04を`DONE`とした。Web PR #5からAWOP-09-03のmerge差分を除き、親Ticket単位の差分を維持している。
### AWOP-09-03 C0 Integration Follow-up

| ID | チケット | 工数 | 依存 | 状態 |
| --- | --- | ---: | --- | --- |
| AWOP-09-03-C0-I1 | [Project Dashboard Read Projection API](./tickets/AWOP-09-03-C0-I1-project-dashboard-read-projection.md) | 5 | AWOP-09-01、既存Read Model | DONE |
| AWOP-09-03-C0-I6 | [Dashboard Production Build import解決](./tickets/AWOP-09-03-C0-I6-dashboard-build-module-resolution.md) | 1 | C0-I2〜I5 | DONE |
| AWOP-09-03-C0-I7 | [Dashboard Production Build推移import解決](./tickets/AWOP-09-03-C0-I7-dashboard-build-transitive-module-resolution.md) | 1 | C0-I6 | DONE |

既存Read ModelとWeb実装の接続に必要なControl Plane側の読み取りAPIとProduction Build import解決をC0本体から分離し、I1〜I7をすべて受入済み。C0／C1／C2、専用DB／SSR UI Integration、Control Plane PR #57とWeb PR #7のrequired CIを確認し、親AWOP-09-03も`DONE`として最終受入した。

### AWOP-09-05 C0 Integration Follow-up

| ID | チケット | 工数 | 依存 | 状態 |
| --- | --- | ---: | --- | --- |
| AWOP-09-05-C0-I1 | [Dashboard Map・Evidence Read Projection](./tickets/AWOP-09-05-C0-I1-dashboard-map-evidence-read-projection.md) | 4 | AWOP-04-11、AWOP-08-04、AWOP-09-03-C0-I1、AWOP-09-08 | DONE |

AWOP-09-05-C0 attempt-01で確認された既存Control Plane Read ModelのMap初期解析／Draft／Version／一般Evidence不足を、Web Scopeへ混ぜずControl PlaneのRead-only projection追補として管理する。I1受入後にC0のWeb差分を再確認し、C1／C2を開始する。

### AWOP-09-05 PR CI Follow-up

| ID | チケット | 工数 | 依存 | 状態 |
| --- | --- | ---: | --- | --- |
| AWOP-09-05-R1 | [PR #62 Control Plane Build import解決](./tickets/AWOP-09-05-R1-pr62-control-plane-build-imports.md) | 1 | 親PR #62 CI失敗 | DONE |

PR #62のNext Buildで検出された相対`.js` import解決失敗を既存のControl Plane設定で修正した。最終Headの現行required CI成功とR1の受入を確認し、AWOP-09-05親も`DONE`へ再受入した。旧Foundation／Workflow／Product matrixは最終runではskipだった。

### AWOP-09-11 分割済み子チケット

| ID | チケット | 工数 | 依存 | 状態 |
| --- | --- | ---: | --- | --- |
| AWOP-09-11-C0 | [共通UI状態と基本Accessibility](./tickets/AWOP-09-11-C0-common-ui-states-accessibility.md) | 5 | AWOP-09-03、AWOP-09-04、AWOP-09-05 | DONE |
| AWOP-09-11-C1 | [Error回復・Role・小画面試験](./tickets/AWOP-09-11-C1-error-role-responsive-tests.md) | 5 | C0 | DONE |

AWOP-09-11はC0→C1の順で受け入れた。既存Web画面の状態表示、基本Accessibility、Error回復、Role別不可視性、小画面の解除手順を静的確認とrender試験で確認した。実ブラウザでの手動確認は未実施。

### AWOP-09-11 Web PR統合追補

| ID | チケット | 工数 | 依存 | 状態 |
| --- | --- | ---: | --- | --- |
| AWOP-09-11-R1 | [現行mainへのWeb PR統合](./tickets/AWOP-09-11-R1-web-pr-main-integration.md) | 2 | C0、C1、Web PR #8／#9 | DONE |
| AWOP-09-11-R2 | [未ログイン時のLogin画面遷移](./tickets/AWOP-09-11-R2-unauthenticated-login-redirect.md) | 1 | R1 | DONE |
| AWOP-09-11-R3 | [Project文言・Repository一覧表示](./tickets/AWOP-09-11-R3-project-copy-repository-layout.md) | 0.5 | AWOP-09-11 | DONE |

既受入の09-11成果を現行Web `main`へ移し、先行PR #8／#9の変更を巻き戻さないPR #10の差分とself-hosted CIを確認した。親とC0／C1の受入状態も維持する。

### AWOP-09-09 分割済み子チケット

| ID | チケット | 工数 | 依存 | 状態 |
| --- | --- | ---: | --- | --- |
| AWOP-09-09-C0 | [Artifact Secret検査と隔離](./tickets/AWOP-09-09-C0-secret-scan-quarantine.md) | 4 | AWOP-05-05、AWOP-09-08 | DONE |
| AWOP-09-09-C1 | [伏字Preview・再検査](./tickets/AWOP-09-09-C1-redaction-preview-rescan.md) | 4 | C0 | DONE |
| AWOP-09-09-C2 | [検査Queue・送信再試行](./tickets/AWOP-09-09-C2-scan-queue-send-retry.md) | 4 | C0、C1、AWOP-05-05 | DONE |
| AWOP-09-09-R1 | [PR #94 PEM Private Key伏字](./tickets/AWOP-09-09-R1-pr94-pem-redaction.md) | 2 | C1、PR #94レビュー指摘 | DONE |
| AWOP-09-09-R2 | [PR #94 Scanner Compositionと送信入口接続](./tickets/AWOP-09-09-R2-pr94-scanner-composition.md) | 5 | C0、C2、AWOP-09-08-C1 | DONE |
| AWOP-09-09-R3 | [PR #94 同一Artifact送信の直列化](./tickets/AWOP-09-09-R3-pr94-artifact-serialization.md) | 3 | C2 | DONE |
| AWOP-09-09-R4 | [PR #94 自動Artifactの検査・送信snapshot固定](./tickets/AWOP-09-09-R4-pr94-automatic-artifact-snapshot.md) | 3 | R1、R2、R3、PR #94再レビュー指摘 | DONE |
| AWOP-09-09-R5 | [PR #94 current main Build Typecheck修正](./tickets/AWOP-09-09-R5-pr94-ci-build-typecheck.md) | 0.5 | C0、C1、C2、R1、R2、R3、R4、現行`origin/main`、PR #94 Build失敗 | DONE |

2026-09-07〜08、AWOP-09-09-C0／C1／C2を専用Group Branchへ集約し、既知形式Secretの検出・隔離、伏字Preview／再検査、Queue直列化・再送を確認した。PR #94レビューでPEM伏字、既存手動／自動送信入口へのComposition、同一Artifact直列化の不足を確認したため、R1〜R3を追補した。R1〜R3のReport、実差分、局所Validationを確認して各Ticketを`DONE`へ受入済みだが、再レビューで自動Artifactのmutable payload差し替えによる未検査送信経路が判明したためR4を起票した。R4はimmutable snapshotのEvidenceで`DONE`へ受入した。current main統合後Buildでsnapshot Unit Fixtureの型エラーが検出されたためR5を起票し、R5と変更後HeadのPR #94 CIを確認し、親Acceptanceの最終確認まで実施した。

R5はcurrent main統合後のsnapshot Unit Fixture型エラーだけを修正し、対象Unit 4/4、Spikes／Runner Typecheck、対象Lint、差分検査、変更後PR #94のBuild／Lint／Typecheck／Unit Test全成功を確認して`DONE`へ受入した。親AWOP-09-09の対象、受け入れ条件、検証項目を確認し、`DONE`へ最終受入した。

## 推奨順

1. AWOP-09-01とAWOP-09-02で通信境界を固定する。
2. DomainのRead Modelができた順にAWOP-09-03〜05を接続する。
3. AWOP-09-06〜10を並行し、最後にAWOP-09-11で画面横断の品質を確認する。

## 領域09完了後のUI Follow-upメモ

領域09の正式TicketとAWOP-09-11の受入完了後に、[AWOP Console v7 Design Reference](../../detailed-design/ui/references/awop-console-v7/README.md)を視覚基準としたDesign調整を行う。参照元の`support.js`は画面切替、Filter、Drawer、Accordion、Tab、判断処理のpending／success／errorといった状態遷移の参考に限定し、Design Component用Runtime自体は製品へ導入しない。

この追加Follow-upは[AWOP-09-12](./tickets/AWOP-09-12-console-v7-existing-ui.md)で管理する。既存Web画面だけを対象にし、v7固有の未実装画面と疑似Dataは含めない。元の領域09標準工数115人日とは別の16人日である。

| ID | 実行単位 | 人日 | 依存 | 状態 |
| --- | --- | ---: | --- | --- |
| AWOP-09-12-C0 | [視覚基盤とRequest画面](./tickets/AWOP-09-12-C0-visual-foundation-request.md) | 5 | AWOP-09-11-R1成果 | DONE |
| AWOP-09-12-C1 | [Dashboard／Task](./tickets/AWOP-09-12-C1-dashboard-task.md) | 5 | C0 | DONE |
| AWOP-09-12-C2 | [Human Gate](./tickets/AWOP-09-12-C2-human-gates.md) | 3 | C0 | DONE |
| AWOP-09-12-C3 | [Project／Runner設定](./tickets/AWOP-09-12-C3-settings.md) | 3 | C0 | DONE |
| AWOP-09-12-R1 | [既存画面NavigationとDashboard視覚是正](./tickets/AWOP-09-12-R1-console-navigation-dashboard.md) | 5 | C0〜C3 | DONE |
| AWOP-09-12-R2 | [DashboardとProject Navigationの余白・柔らかさ調整](./tickets/AWOP-09-12-R2-dashboard-visual-softening.md) | 2 | R1 | DONE |

Follow-upでは、中立色中心の配色、左Navigation、高密度な一覧、monospaceの識別子、関係表示、Detail Drawerの視覚言語を対象とする。Prototypeの固定幅、inline style、疑似Data、外部Font読み込みはそのまま移植せず、実APIの状態、Semantic HTML、Keyboard／Focus、小画面、`prefers-reduced-motion`を維持する。

2026-09-24の実画面再確認で左Navigationと一覧中心のDashboardが未充足と判明したためR1を追加した。R1の実Component描画と回帰確認を経て受入し、親AWOP-09-12も再受入した。元のC0〜C3の受入済み機能と回帰結果は維持した。

利用者がR1のローカルプレビューで左右余白不足と硬い印象を確認したため、R2で視覚Refinementを行った。実描画・回帰検証と更新後のプレビューを確認し、R2と親AWOP-09-12を受け入れた。

## AWOP-09-13 全画面Modern UI Follow-up

利用者の2026-09-24依頼により、09-12の受入済み視覚調整とは別に、[AWOP-09-13](./tickets/AWOP-09-13-modern-web-ui.md)で既存Web全画面を段階的にTailwind CSS／shadcn/uiへ整える。領域09標準工数とは別の29人日であり、新しいAPI・業務規則は追加しない。利用者が要求した既存Task一覧のRoute化のみ画面Routeの例外とする。

| ID | 実行単位 | 人日 | 依存 | 状態 |
| --- | --- | ---: | --- | --- |
| AWOP-09-13-C0 | [Tailwind／shadcn/ui基盤](./tickets/AWOP-09-13-C0-tailwind-shadcn-foundation.md) | 3 | AWOP-09-12 | DONE |
| AWOP-09-13-C1 | [Dashboard／Navigation](./tickets/AWOP-09-13-C1-dashboard-navigation.md) | 5 | C0 | DONE |
| AWOP-09-13-C2 | [Project一覧・Landing・Task・Request](./tickets/AWOP-09-13-C2-project-task-request.md) | 5 | C1 | DONE |
| AWOP-09-13-C3 | [Human Gate・Project／Runner設定](./tickets/AWOP-09-13-C3-gates-settings.md) | 5 | C1 | DONE |
| AWOP-09-13-R1 | [390px Responsive規則の重複整理](./tickets/AWOP-09-13-R1-responsive-css-dedup.md) | 1 | C2、C3 | DONE |
| AWOP-09-13-R2 | [Console v7原本準拠のNavigation・概要・Task](./tickets/AWOP-09-13-R2-console-v7-shell-overview.md) | 5 | C0〜C3、R1 | DONE |
| AWOP-09-13-R3 | [Console v7視覚言語の残存画面](./tickets/AWOP-09-13-R3-console-v7-remaining-screens.md) | 4 | R2共通Shell／Token、受入はR2後 | DONE |
| AWOP-09-13-R4 | [旧Request表示CSSの未使用規則整理](./tickets/AWOP-09-13-R4-unused-request-css.md) | 1 | R2、R3 | DONE |

09-12の未統合Headから専用Group Branchへ分岐した。利用者の実画面確認で見つかったConsole v7原本との視覚乖離をR2／R3で修正し、R4で旧Request用CSSを整理した。C0〜C3とR1〜R4、親のローカル統合成果は受入済み。PR・main統合は09-12の先行統合後に扱う。

### AWOP-09-14 Taskコメント追加Follow-up

| ID | チケット | 工数 | 依存 | 状態 |
| --- | --- | ---: | --- | --- |
| AWOP-09-14 | [Taskへのコメント登録と表示](./tickets/AWOP-09-14-task-comments.md) | 15（追加要望） | AWOP-09-03、AWOP-09-01、WebはAWOP-09-13-R2 | DONE |
| AWOP-09-14-C0 | [Task Comment永続化](./tickets/AWOP-09-14-C0-task-comment-store.md) | 4 | Task／Project／User Schema | DONE |
| AWOP-09-14-C1 | [Project認可付きBrowser API](./tickets/AWOP-09-14-C1-task-comment-api.md) | 4 | C0、AWOP-09-01-C1 | DONE |
| AWOP-09-14-C2 | [Task DetailコメントUI](./tickets/AWOP-09-14-C2-task-comment-web.md) | 3 | C1、AWOP-09-13-R2 | DONE |
| AWOP-09-14-I1 | [Control Plane全体BuildのPrerender修復](./tickets/AWOP-09-14-I1-control-plane-build-gate.md) | 2 | C1 | DONE |
| AWOP-09-14-I2 | [Task CommentのWeb・実DB統合検証](./tickets/AWOP-09-14-I2-task-comment-browser-integration.md) | 2 | C0／C1／C2／I1 | DONE |

利用者の追加要望により、AWOP画面内のTaskへProject参加者全員がコメントできる機能を独立Groupとして起票した。09-13-R2のWeb共有File受入後、仕様・Control Plane・Webの専用Group Branchを準備した。C0の永続化、C1の認可付きAPI、C2のTask Detail UI、I1のControl Plane全体Build、I2の専用実DB・Web実画面統合を受け入れ、親TicketのGateを満たした。領域09の当初標準工数には含めない。

### AWOP-09-15 ログインユーザー表示

| ID | チケット | 工数 | 依存 | 状態 |
| --- | --- | ---: | --- | --- |
| AWOP-09-15 | [利用画面のログインユーザー表示](./tickets/AWOP-09-15-current-user-area.md) | 5（追加要望） | AWOP-02-01、AWOP-09-13-R2 | DONE |
| AWOP-09-15-C0 | [現在の利用者を返すBrowser API](./tickets/AWOP-09-15-C0-current-user-api.md) | 2 | AWOP-02-01 | DONE |
| AWOP-09-15-C1 | [共有Shellのログインユーザー表示](./tickets/AWOP-09-15-C1-current-user-shell.md) | 3 | C0固定DTO、AWOP-09-13-R2 | DONE |

認証省略プレビューでサンプル利用者名を実画面に表示し、Productionでは既存Sessionに結び付く最小DTOを共有Shellへ接続した。C0の専用実DB検証とC1のDesktop／390px Chrome確認を受け入れた。

### AWOP-09-16 Project切り替え

| ID | チケット | 工数 | 依存 | 状態 |
| --- | --- | ---: | --- | --- |
| AWOP-09-16 | [ワークスペース型のProject切り替え](./tickets/AWOP-09-16-project-switcher.md) | 3（追加要望） | AWOP-09-13-R2、AWOP-09-15 | DONE |
| AWOP-09-16-R1 | [独立したProject一覧画面の廃止](./tickets/AWOP-09-16-R1-remove-project-list.md) | 3（追加要望） | AWOP-09-16 | DONE |
| AWOP-09-16-R2 | [利用者メニューからのProject切り替え](./tickets/AWOP-09-16-R2-user-menu-project-switcher.md) | 3（追加要望） | AWOP-09-16-R1、AWOP-09-15 | DONE |
| AWOP-09-16-R3 | [Project切り替えメニューの幅調整](./tickets/AWOP-09-16-R3-project-menu-width.md) | 1（追加要望） | AWOP-09-16-R2 | DONE |

現在のProjectを選択ボタンとして表示し、参加中Projectを選ぶ一覧から切り替える。R1で独立したProject一覧画面を廃止した。R2で利用者表示領域をメニュー入口にし、その中へProject切り替えを移した。R3で利用者メニューの幅を調整する。

### AWOP-09-17 利用画面の視覚的な整理

| ID | チケット | 工数 | 依存 | 状態 |
| --- | --- | ---: | --- | --- |
| AWOP-09-17 | [利用画面の視覚的な整理](./tickets/AWOP-09-17-ui-refinement.md) | 12（追加要望・親） | AWOP-09-13〜09-16 | DONE |
| AWOP-09-17-C0 | [共通Shellと視覚基盤](./tickets/AWOP-09-17-C0-visual-foundation.md) | 3 | AWOP-09-16-R3 | DONE |
| AWOP-09-17-C1 | [概要とTaskの視覚整理](./tickets/AWOP-09-17-C1-dashboard-task-refinement.md) | 5 | C0、AWOP-09-14-C2 | DONE |
| AWOP-09-17-C2 | [承認・設定・Request画面の視覚整理](./tickets/AWOP-09-17-C2-secondary-screens-refinement.md) | 4 | C0、AWOP-09-13-R3 | DONE |

利用者が実画面の機械的な印象を指摘したため、共通Shellを先に整え、画面別の改善を受け入れた。新しい業務機能は追加していない。

### AWOP-09-18 利用画面の構成を含む再設計

| ID | チケット | 工数 | 依存 | 状態 |
| --- | --- | ---: | --- | --- |
| AWOP-09-18 | [利用画面の構成を含む再設計](./tickets/AWOP-09-18-workspace-redesign.md) | 23（追加要望・親） | AWOP-09-17ほか | IN_PROGRESS |
| AWOP-09-18-C0 | [共通ShellとDesign Token](./tickets/AWOP-09-18-C0-shell-system.md) | 4 | AWOP-09-17-C0、AWOP-09-16-R3 | DONE |
| AWOP-09-18-C1 | [概要とTask Board](./tickets/AWOP-09-18-C1-overview-task-board.md) | 5 | C0 | IN_PROGRESS |
| AWOP-09-18-C2 | [Task Detailとコメント](./tickets/AWOP-09-18-C2-task-detail-comments.md) | 5 | C1、AWOP-09-14-C2 | BACKLOG |
| AWOP-09-18-C3 | [承認とRequest](./tickets/AWOP-09-18-C3-approval-request.md) | 5 | C0、AWOP-09-13-R3 | IN_PROGRESS |
| AWOP-09-18-C4 | [設定とProject入口](./tickets/AWOP-09-18-C4-settings-entry.md) | 4 | C0、AWOP-09-16-R1 | DONE |

利用者が画面構成を含む全面的な改善を依頼した。C0の共通基盤を受け入れた後、C1／C3／C4を非重複Scopeで進め、C1の共有ModuleをC2へ引き継ぐ。[設計方向](../../detailed-design/ui/awop-09-18-workspace-redesign.md)を各子Ticketの判断根拠とする。

### AWOP-09-19 利用画面レビューのFollow-up

| ID | チケット | 工数 | 依存 | 状態 |
| --- | --- | ---: | --- | --- |
| AWOP-09-19 | [利用画面レビューのFollow-up](./tickets/AWOP-09-19-ui-review-followup.md) | 親（PR引渡し追補を含む） | AWOP-09-18 | DONE |
| AWOP-09-19-C1 | [サイドバーとProject切り替え](./tickets/AWOP-09-19-C1-sidebar-switcher.md) | 3 | AWOP-09-18-C0、AWOP-09-16-R2 | DONE |
| AWOP-09-19-C2 | [本人識別とTask概要の表示契約](./tickets/AWOP-09-19-C2-identity-task-overview-contract.md) | 4 | AWOP-09-18-C1、AWOP-09-15-C0 | DONE |
| AWOP-09-19-C3 | [概要とTask詳細の情報整理](./tickets/AWOP-09-19-C3-overview-task-copy.md) | 5 | C2、C10、AWOP-09-18-C1 | DONE |
| AWOP-09-19-C4 | [差し戻しと未割当への担当変更契約](./tickets/AWOP-09-19-C4-gate-decision-contract.md) | 5 | AWOP-09-18-C2 | DONE |
| AWOP-09-19-C5 | [Project自動化設定の保存と操作API](./tickets/AWOP-09-19-C5-automation-settings-api.md) | 5 | AWOP-09-18-C4 | DONE |
| AWOP-09-19-C5-R1 | [C5 Test compile修正](./tickets/AWOP-09-19-C5-R1-control-plane-test-compile.md) | 1 | C5 | DONE |
| AWOP-09-19-C6 | [複数状態のローカルPreview Fixture](./tickets/AWOP-09-19-C6-preview-variants.md) | 3 | AWOP-09-18 | DONE |
| AWOP-09-19-C7 | [承認画面の判断と担当変更UI](./tickets/AWOP-09-19-C7-gate-ui.md) | 4 | C4、C6 | DONE |
| AWOP-09-19-C8 | [本人Runnerの表示契約](./tickets/AWOP-09-19-C8-personal-runner-contract.md) | 3 | C2、C5 | DONE |
| AWOP-09-19-C9 | [Project設定と本人メニューの表示・操作](./tickets/AWOP-09-19-C9-settings-personal-menu.md) | 5 | C1、C5、C8 | DONE |
| AWOP-09-19-C9-R1 | [Project設定のGitHub Repository連携画面Preview](./tickets/AWOP-09-19-C9-R1-repository-connection-preview.md) | 2 | C5、C9 | DONE |
| AWOP-09-19-C10 | [Task個別の概要を保存・表示する](./tickets/AWOP-09-19-C10-task-overview-persistence.md) | 4 | C2 | DONE |
| AWOP-09-19-C11 | [Project自動化設定とFinalizer実行経路の接続](./tickets/AWOP-09-19-C11-finalizer-settings-execution.md) | 24（子Ticket合計） | C5、AWOP-04-09／04-10 | DONE |
| AWOP-09-19-C11-D0 | [Runner Finalizer Protocol契約](./tickets/AWOP-09-19-C11-D0-finalizer-protocol-contract.md) | 2 | AWOP-04-09、04-10 | DONE |
| AWOP-09-19-C11-D1 | [RunnerのGit Finalizer実行](./tickets/AWOP-09-19-C11-D1-runner-finalizer-operations.md) | 5 | D0、AWOP-05-06、05-07 | DONE |
| AWOP-09-19-C11-D0-R1 | [Finalizer配送Protocol契約](./tickets/AWOP-09-19-C11-D0-R1-finalizer-delivery-protocol.md) | 2 | D0、D1 | DONE |
| AWOP-09-19-C11-D0-R2 | [Finalizer配送Protocol Revisionの永続化](./tickets/AWOP-09-19-C11-D0-R2-finalizer-delivery-protocol-revision.md) | 2 | D0-R1 | DONE |
| AWOP-09-19-C11-D1-R1 | [Runner本番Finalizer Session接続](./tickets/AWOP-09-19-C11-D1-R1-finalizer-production-session.md) | 3 | D0-R1、D1 | DONE |
| AWOP-09-19-C11-D1-R2 | [Runner Finalizer成果のGroup Branch実体化](./tickets/AWOP-09-19-C11-D1-R2-finalizer-group-branch-materialization.md) | 2 | D1、D1-R1、C26 | DONE |
| AWOP-09-19-C11-D2 | [Control Plane Finalizer接続](./tickets/AWOP-09-19-C11-D2-control-plane-finalizer.md) | 5 | D0-R1、D0-R2、D1、D1-R1、C5、AWOP-04-09／04-10 | DONE |
| AWOP-09-19-C11-D3 | [Taskの手動Finalizer操作](./tickets/AWOP-09-19-C11-D3-task-finalizer-controls.md) | 3 | D2、C3 | DONE |
| AWOP-09-19-C12 | [実装済み利用機能のUI網羅監査](./tickets/AWOP-09-19-C12-ui-coverage-audit.md) | 2 | なし | DONE |
| AWOP-09-19-C13 | [Request作成と自分の非公開Request一覧](./tickets/AWOP-09-19-C13-request-intake-private-list.md) | 4 | C12、C13-I1 | DONE |
| AWOP-09-19-C13-I1 | [本人用未承認Request Collection読取API](./tickets/AWOP-09-19-C13-I1-requester-private-request-list-api.md) | 3 | AWOP-03-01-D0、AWOP-09-01-C1、C12、C11-D2、C5-R1 | DONE |
| AWOP-09-19-C14 | [Invite確認コード送信Browser API](./tickets/AWOP-09-19-C14-invite-confirmation-code-api.md) | 3 | C11-D2、C12 | DONE |
| AWOP-09-19-C15 | [Invite受諾・拒否画面](./tickets/AWOP-09-19-C15-invite-acceptance-ui.md) | 4 | C14 | DONE |
| AWOP-09-19-C16 | [Projectメンバー・招待一覧Browser API](./tickets/AWOP-09-19-C16-membership-read-api.md) | 3 | C11-D2、C12 | DONE |
| AWOP-09-19-C17 | [Projectメンバー・Role・招待管理画面](./tickets/AWOP-09-19-C17-membership-admin-ui.md) | 4 | C16、C9-R1 | DONE |
| AWOP-09-19-C18 | [Baseline初期解析とDraft Browser API](./tickets/AWOP-09-19-C18-baseline-analysis-api.md) | 5 | C11-D2、C12 | DONE |
| AWOP-09-19-C19 | [Repository Map／Impact Map読取Browser API](./tickets/AWOP-09-19-C19-map-read-api.md) | 3 | C11-D2、C12、C18 | DONE |
| AWOP-09-19-C20 | [Baseline Map・Repository Map・Impact Map画面](./tickets/AWOP-09-19-C20-project-map-ui.md) | 5 | C18、C19、C23、C24、C27 | DONE |
| AWOP-09-19-C21 | [Task Workflow Graph画面](./tickets/AWOP-09-19-C21-workflow-graph-ui.md) | 2 | C12 | DONE |
| AWOP-09-19-C22 | [受入済みナビゲーション・画面文言の統合Branch反映](./tickets/AWOP-09-19-C22-accepted-ui-copy-materialization.md) | 2 | C1、C3、C11-D3 | DONE |
| AWOP-09-19-C23 | [Project初期解析のTask相関を解消する](./tickets/AWOP-09-19-C23-project-initial-analysis-task-correlation.md) | 3 | C18、C11-D2、C12 | DONE |
| AWOP-09-19-C24 | [初期解析DraftのTaskなし確定とEvidence保存](./tickets/AWOP-09-19-C24-taskless-baseline-confirm-evidence.md) | 4 | C23、C18、C19 | DONE |
| AWOP-09-19-C25 | [初期解析のRunner配送Protocol契約](./tickets/AWOP-09-19-C25-initial-analysis-delivery-protocol.md) | 2 | C11-D0-R1、C18 | DONE |
| AWOP-09-19-C26 | [初期解析のRunner受領と冪等実行](./tickets/AWOP-09-19-C26-initial-analysis-runner-delivery.md) | 4 | C25、AWOP-05-05、AWOP-08-04 | DONE |
| AWOP-09-19-C27 | [初期解析のControl Plane本番配送](./tickets/AWOP-09-19-C27-initial-analysis-control-delivery.md) | 4 | C23、C25、C26、C24 | DONE |
| AWOP-09-19-C28 | [Control Plane標準Build Gateの復旧](./tickets/AWOP-09-19-C28-control-plane-build-gate.md) | 1 | C27 | DONE |
| AWOP-09-19-C29 | [依頼画面の切替とエラー文言](./tickets/AWOP-09-19-C29-request-center-tabs-copy.md) | 3 | C13 | DONE |
| AWOP-09-19-C30 | [Project切替・依頼・MapのPreviewデータ](./tickets/AWOP-09-19-C30-preview-data-coverage.md) | 5 | C7、C9、C13、C20、C29 | DONE |
| AWOP-09-19-C31 | [Task表示と手動検証からPRまでの要件整合](./tickets/AWOP-09-19-C31-task-ui-requirement-alignment.md) | 3 | C3、C11-D3、C21 | DONE |
| AWOP-09-19-C32 | [手動FinalizerのBrowser契約接続](./tickets/AWOP-09-19-C32-task-finalizer-browser-contract.md) | 5 | C31、C11-D2、C11-D3 | DONE |
| AWOP-09-19-C32-D0 | [Control Plane Browser契約](./tickets/AWOP-09-19-C32-D0-control-finalizer-browser-contract.md) | 3 | C31、C11-D2 | DONE |
| AWOP-09-19-C32-D1 | [Web Browser接続](./tickets/AWOP-09-19-C32-D1-web-finalizer-browser-contract.md) | 2 | C32-D0、C11-D3 | DONE |
| AWOP-09-19-C33 | [Task前の初期解析用Local Repository Binding](./tickets/AWOP-09-19-C33-initial-analysis-local-repository-binding.md) | 5 | C26、C27 | DONE |
| AWOP-09-19-C33-D0 | [初期解析前のRepository Runner Binding認可](./tickets/AWOP-09-19-C33-D0-initial-analysis-binding-control.md) | 2 | C27 | DONE |
| AWOP-09-19-C33-D1 | [初期解析用Local Git RootのRunner登録](./tickets/AWOP-09-19-C33-D1-initial-analysis-binding-runner.md) | 3 | C26、C33-D0、C33-D3 | DONE |
| AWOP-09-19-C33-D2 | [初期解析CommandのRepository Binding識別子](./tickets/AWOP-09-19-C33-D2-initial-analysis-binding-protocol.md) | 1 | C25、C33-D0 | DONE |
| AWOP-09-19-C33-D3 | [初期解析Commandへ認可済みRepository Bindingを渡す](./tickets/AWOP-09-19-C33-D3-initial-analysis-binding-control-command.md) | 2 | C33-D0、C33-D2 | DONE |
| AWOP-09-19-C34 | [未割当Human GateのBrowser Projection](./tickets/AWOP-09-19-C34-human-gate-unassigned-projection.md) | 2 | C4、C7 | DONE |
| AWOP-09-19-C35 | [Map画面の名称とError表示](./tickets/AWOP-09-19-C35-map-language-error-hierarchy.md) | 2 | C20 | DONE |
| AWOP-09-19-C36 | [Projectナビゲーションと本人メニュー](./tickets/AWOP-09-19-C36-navigation-user-menu.md) | 3 | C9、C29、C30、C35 | DONE |
| AWOP-09-19-C37 | [概要の進行中表示と利用者向け構成](./tickets/AWOP-09-19-C37-overview-plain-language.md) | 3 | C3、C7、C31 | DONE |
| AWOP-09-19-C38 | [Task一覧の検索・状態絞り込みと表示整理](./tickets/AWOP-09-19-C38-task-board-search-status.md) | 3 | C37 | DONE |
| AWOP-09-19-C39 | [Task詳細の進行情報と判断導線](./tickets/AWOP-09-19-C39-task-detail-review.md) | 6 | C38、C32-D1 | DONE |
| AWOP-09-19-C39-D0 | [Task詳細の着手可否と関連リンク](./tickets/AWOP-09-19-C39-D0-task-detail-progress-links.md) | 3 | C38 | DONE |
| AWOP-09-19-C39-D1 | [Task詳細の統合・構成判断Modal](./tickets/AWOP-09-19-C39-D1-task-decision-modals.md) | 3 | C39-D0 | DONE |
| AWOP-09-19-C39-D2 | [作成済みPRのTask読取契約](./tickets/AWOP-09-19-C39-D2-task-pr-projection-control.md) | 2 | C32-D0、C39-D0、C39-D4〜D6 | DONE |
| AWOP-09-19-C39-D3 | [Task詳細の作成済みPR導線](./tickets/AWOP-09-19-C39-D3-task-pr-link-web.md) | 1 | C39-D2 | DONE |
| AWOP-09-19-C39-D4 | [Finalizer結果に確認済みPR URLを含める](./tickets/AWOP-09-19-C39-D4-finalizer-pr-url-protocol.md) | 1 | C11-D0-R2 | DONE |
| AWOP-09-19-C39-D5 | [RunnerのDraft PR結果へ実URLを保存する](./tickets/AWOP-09-19-C39-D5-finalizer-pr-url-runner.md) | 1 | C39-D4 | DONE |
| AWOP-09-19-C39-D6 | [Finalizer v2 Commandと結果をControl Planeで接続する](./tickets/AWOP-09-19-C39-D6-finalizer-pr-url-control-transport.md) | 1 | C39-D4 | DONE |
| AWOP-09-19-C40 | [Project設定の参加者と招待Modal](./tickets/AWOP-09-19-C40-project-settings-invite-modal.md) | 3 | C9、C17 | DONE |
| AWOP-09-19-C41 | [Request Preview smokeの一覧復帰確認](./tickets/AWOP-09-19-C41-preview-request-smoke.md) | 0.5 | C29、C30、C39-D3 | DONE |
| AWOP-09-19-C42 | [Control Plane統合Checkの回帰修正](./tickets/AWOP-09-19-C42-control-check-regression.md) | 1 | C4、C10、C39-D6 | DONE |
| AWOP-09-19-C43 | [手動Finalizer Previewの一括完了確認](./tickets/AWOP-09-19-C43-finalizer-preview-flow.md) | 1 | C32-D1、C41 | DONE |
| AWOP-09-19-C44 | [Control Plane追補の統合先適用](./tickets/AWOP-09-19-C44-control-postmerge-delivery.md) | 5 | C33-D0／D3、C39-D2／D6、C42 | DONE |
| AWOP-09-19-C45 | [Runner追補の統合先適用](./tickets/AWOP-09-19-C45-runner-postmerge-delivery.md) | 3 | C33-D1、C39-D5 | DONE |

### AWOP-09-21 更新済み要件の実装

| ID | チケット | 工数 | 依存 | 状態 |
| --- | --- | ---: | --- | --- |
| AWOP-09-21 | [要件反映](./tickets/AWOP-09-21-requirement-alignment.md) | 77（子Ticket合計） | AWOP-09-19 | DONE |
| AWOP-09-21-C0 | [共通Runner会話契約](./tickets/AWOP-09-21-C0-runner-conversation-contract.md) | 3 | AWOP-09-19 | DONE |
| AWOP-09-21-C1 | [固定Role・追加Role認可](./tickets/AWOP-09-21-C1-fixed-role-auth.md) | 4 | AWOP-09-19 | DONE |
| AWOP-09-21-C2 | [Request・初期計画の接続](./tickets/AWOP-09-21-C2-request-plan-control.md) | 5 | C0、C1 | DONE |
| AWOP-09-21-C14 | [Control Plane会話配送](./tickets/AWOP-09-21-C14-control-runner-conversation-delivery.md) | 4 | C0、C1、C2 | DONE |
| AWOP-09-21-C3 | [Runner会話と計画見直し](./tickets/AWOP-09-21-C3-runner-conversation.md) | 5 | C0、C2、C14 | DONE |
| AWOP-09-21-C15 | [追加Roleの管理者向け読取](./tickets/AWOP-09-21-C15-control-additional-role-read.md) | 2 | C1 | DONE |
| AWOP-09-21-C16 | [計画読取・見直し相談の本番経路](./tickets/AWOP-09-21-C16-control-plan-chat-route.md) | 3 | C2、C3、C14 | DONE |
| AWOP-09-21-C4-D0 | [Web ChatとC2 API接続](./tickets/AWOP-09-21-C4-D0-web-request-chat.md) | 2 | C1、C2 | DONE |
| AWOP-09-21-C4-D1 | [Web追加Role管理画面](./tickets/AWOP-09-21-C4-D1-web-additional-role-settings.md) | 2 | C1、C4-D0、C15契約 | DONE |
| AWOP-09-21-C4 | [Web Chatと追加Role操作](./tickets/AWOP-09-21-C4-web-request-plan.md) | 2 | C1〜C3、C15、C16、C4-D0、C4-D1 | DONE |
| AWOP-09-21-C5 | [仕様競合・Human Gate判定](./tickets/AWOP-09-21-C5-conflict-gate-control.md) | 4 | C1、C13 | DONE |
| AWOP-09-21-C6 | [競合判断画面](./tickets/AWOP-09-21-C6-conflict-gate-web.md) | 3 | C5 | DONE |
| AWOP-09-21-C6-D0 | [保存済み競合判断材料のAPI投影](./tickets/AWOP-09-21-C6-D0-control-conflict-projection.md) | 1 | C5 | DONE |
| AWOP-09-21-C7 | [Runner手動Integration照合](./tickets/AWOP-09-21-C7-runner-manual-integration.md) | 4 | AWOP-09-19 | DONE |
| AWOP-09-21-C8 | [手動Integration Evidence](./tickets/AWOP-09-21-C8-control-manual-integration.md) | 3 | C7 | DONE |
| AWOP-09-21-C8-D1 | [Runner手動統合確認Command](./tickets/AWOP-09-21-C8-D1-runner-manual-integration-command.md) | 3 | C7、C8契約確定 | DONE |
| AWOP-09-21-C9 | [手動Integration入力画面](./tickets/AWOP-09-21-C9-web-manual-integration.md) | 2 | C8 | DONE |
| AWOP-09-21-C10 | [Provider許可要件変更](./tickets/AWOP-09-21-C10-control-provider-policy.md) | 3 | C1 | DONE |
| AWOP-09-21-C11-D0 | [両CLIのLocal Adapter](./tickets/AWOP-09-21-C11-D0-runner-cli-adapters.md) | 2 | C0、C10 | DONE |
| AWOP-09-21-C11 | [Claude Code実接続](./tickets/AWOP-09-21-C11-runner-claude-code.md) | 3 | C3、C10、C11-D0 | DONE |
| AWOP-09-21-C12 | [AI許可UI整理](./tickets/AWOP-09-21-C12-web-cli-settings.md) | 2 | C4、C10、C11、C12-D0／D1／D2 | DONE |
| AWOP-09-21-C12-D0 | [CLI利用可否のProtocol契約](./tickets/AWOP-09-21-C12-D0-protocol-cli-availability.md) | 2 | C0、C11 | DONE |
| AWOP-09-21-C12-D1 | [RunnerのCLI利用可否報告](./tickets/AWOP-09-21-C12-D1-runner-cli-availability.md) | 2 | C12-D0、C11 | DONE |
| AWOP-09-21-C12-D2 | [本人RunnerのCLI状態API](./tickets/AWOP-09-21-C12-D2-control-cli-availability.md) | 3 | C12-D0／D1 | DONE |
| AWOP-09-21-C13 | [Supervisor仕様意図判定](./tickets/AWOP-09-21-C13-runner-spec-intent.md) | 3 | C0、C3、C13-D0、C13-D1 | DONE |
| AWOP-09-21-C13-D0 | [仕様意図判定のProtocol根拠契約](./tickets/AWOP-09-21-C13-D0-protocol-spec-intent-review.md) | 2 | C0 | DONE |
| AWOP-09-21-C13-D1 | [仕様意図判定のControl Plane受信](./tickets/AWOP-09-21-C13-D1-control-spec-intent-ingress.md) | 3 | C13-D0、C14 | DONE |

| AWOP-09-21-C17 | [Control PlaneのPR引渡し](./tickets/AWOP-09-21-C17-control-pr-delivery.md) | 1 | C12、C13 | DONE |
| AWOP-09-21-C18 | [RunnerのPR引渡し](./tickets/AWOP-09-21-C18-runner-pr-delivery.md) | 1 | C12、C13 | DONE |
| AWOP-09-21-C19 | [WebのPR引渡し](./tickets/AWOP-09-21-C19-web-pr-delivery.md) | 1 | C12、C13 | DONE |


## プロジェクト構成の初期分析設定修正（2026-10-05）

初回リリースのRepository別表示・解析は [AWOP-09-19-C19-R2](./tickets/AWOP-09-19-C19-R2-repository-maps.md) で対応した（DONE）。[R2-D0 API](./tickets/AWOP-09-19-C19-R2-D0-repository-map-api.md) → [R2-D1 Web](./tickets/AWOP-09-19-C19-R2-D1-repository-map-view.md) の契約依存を検証した。全体Map・自動再取得は含めない。実ブラウザはログイン切れのため認証後操作を未確認。

| Ticket | 対象 | 状態 |
| --- | --- | --- |
| [AWOP-09-19-C19-R1](./tickets/AWOP-09-19-C19-R1-project-analysis-setup.md) | 解除済み除外・commit反映・Runner AI条件・Repository選択 | DONE |
| [R1-D0](./tickets/AWOP-09-19-C19-R1-D0-analysis-setup-api.md) | API・登録・開始条件 | DONE |
| [R1-D1](./tickets/AWOP-09-19-C19-R1-D1-analysis-repository-selection.md) | Web選択・表示（固定読取契約で先行） | DONE |
| [R1-D2](./tickets/AWOP-09-19-C19-R1-D2-analysis-setup-acceptance.md) | DB・結合・独立レビュー・反映 | DONE |
| [R2-D0](./tickets/AWOP-09-19-C19-R2-D0-repository-map-api.md) | Repository別Map API・開始条件 | DONE |
| [R2-D1](./tickets/AWOP-09-19-C19-R2-D1-repository-map-view.md) | Repository切り替え・状態・手動再取得 | DONE |

利用者が正式Ticket化と修正継続を依頼。R2は専用DB・型検査・interactionで受け入れ、通常のControl PlaneとWebへ反映した。チャット要件整理R68〜R71とはScopeを分離した。

## 初期分析の進捗記録と表示（2026-10-06）

[AWOP-09-19-C19-R6](./tickets/AWOP-09-19-C19-R6-initial-analysis-progress.md) はDONE。[P Protocol](./tickets/AWOP-09-19-C19-R6-P-analysis-progress-protocol.md)、[C Control Plane](./tickets/AWOP-09-19-C19-R6-C-analysis-progress-control.md)、[R Runner](./tickets/AWOP-09-19-C19-R6-R-analysis-progress-runner.md)、[W Web](./tickets/AWOP-09-19-C19-R6-W-analysis-progress-web.md) と親の局所・DB・契約接続・独立レビューを受入済み。受付済みと解析中を区別し、段階・最終報告と実Draft保存を表示する。報告途絶は停止と断定しない。追加依頼によりローカルWeb／Control Planeと開発DBへ反映し、実画面で受付・報告未確認の表示を確認した。追加依頼のR6-Dで進捗報告対応0.1.35を署名・Apple公証し、ローカルダウンロードへ配布済み。Installed Appの更新・実分析の再開始・Protocol公開・Commit・Pushは行っていない。

| 子Ticket | 状態 | 受入範囲 |
| --- | --- | --- |
| R6-P | DONE | 共有報告Contract・parser・再送Identity |
| R6-C | DONE | 保存・認可・Browser読取、実DB Gateと失敗Result後の再読取を確認 |
| R6-R | DONE | 段階・定期報告・HTTP接続 |
| R6-D | DONE | 0.1.35の署名・公証・ローカル配布、取得hashと導入画面のリンクを確認 |
| R6-W | DONE | 表示・polling・interaction、実DTOとの契約接続と期限表示を確認。追加依頼でローカル画面へ反映済み |

## 領域外

- Request、Task、Map、Human GateのDomain規則
- Runnerの実行枠、process制御、Operation Journal
- 外部プログラム向けAPI Token
- 完全Diff、Raw Log、未加工AI Sessionの自動送信

## AWOP-09-24 プロジェクト・参加者削除

| Ticket | 状態 |
| --- | --- |
| [AWOP-09-24-C0-browser-removal-contract](./tickets/AWOP-09-24-C0-browser-removal-contract.md) | DONE |
| [AWOP-09-24-C1-control-member-removal](./tickets/AWOP-09-24-C1-control-member-removal.md) | DONE |
| [AWOP-09-24-C2-control-project-deletion](./tickets/AWOP-09-24-C2-control-project-deletion.md) | DONE |
| [AWOP-09-24-C3-removal-settings-ui](./tickets/AWOP-09-24-C3-removal-settings-ui.md) | DONE |
| [AWOP-09-24-C4-control-pr-delivery](./tickets/AWOP-09-24-C4-control-pr-delivery.md) | DONE |
| [AWOP-09-24-C5-web-pr-delivery](./tickets/AWOP-09-24-C5-web-pr-delivery.md) | DONE |
| [AWOP-09-24-project-member-removal](./tickets/AWOP-09-24-project-member-removal.md) | DONE |

C0〜C3と親の実装受入は完了。C4／C5は公開依存を固定したPR用Snapshotの検証工程で、製品要件の追加はない。Protocol PR #11はmain向けReady、CI成功。Control Plane PR #121／Web PR #25をdevelop向けReadyで作成済み。

### 09-24 CI修正

| Ticket | 対象 | 状態 |
| --- | --- | --- |
| [AWOP-09-24-C6](./tickets/AWOP-09-24-C6-web-ci-correction.md) | Web #25 check | DONE |
| [AWOP-09-24-C7](./tickets/AWOP-09-24-C7-control-ci-correction.md) | Control Plane #121 Critical database gates | DONE |

2026-10-03に仕様Commit `8bdf7b1e`へ保存されていた最終受入記録を復元した。Web・Protocol・Control Planeの最終CIとCritical DB Gate成功を確認済みの記録に基づき、親と全子はDONE。今回は実差分と保存済みEvidenceの照合であり、外部CI照会・製品修正・Push／Mergeは行っていない。

### 09-22 Runner PR #43 レビュー修正

| Ticket | 対象 | 状態 |
| --- | --- | --- |
| [AWOP-09-22-C3-R1](./tickets/AWOP-09-22-C3-R1-runner-durable-coordinator-review.md) | Process間Journal排他とFinalizer結果回収 | DONE |

2026-10-03の利用者完了確認により、C3-R1、親09-21／09-22と09-22-C5もDONEへ同期した。実CLI・親Gateの未完了／延期の記録は過去時点の履歴であり、残作業として再掲しない。

### プロジェクト構成のCLI準備確認と表示修正（2026-10-06）

- [AWOP-09-19-C19-R4](tickets/AWOP-09-19-C19-R4-numeric-version-display.md)：DONE。バージョン表示からv接頭辞を除く局所修正。R3-Wの既存差分を保持し、通常checkoutへ反映済み。

- [AWOP-09-19-C19-R3](tickets/AWOP-09-19-C19-R3-analysis-cli-readiness.md)：DONE。初回会話前のCLI準備状態報告とAI利用量表示削除を受入。通常checkoutへ限定差分を反映し検証済み。
- [R3-D](tickets/AWOP-09-19-C19-R3-D-local-reflection.md)：DONE。既存修正を保持した0.1.34の準備成果を受入し、署名・公証・公式update・Applications反映・接続再開まで完了。旧Appと配布物をローカル保持。実Web画面のAVAILABLE表示は未確認。
- [R3-R](tickets/AWOP-09-19-C19-R3-R-cli-readiness-report.md)：DONE。通常compositionの初回認証確認・再接続報告と安全停止を修正。対象27件＋既存結合6件成功、Coordinatorの最終C12結合2件も成功。
- [R3-W](tickets/AWOP-09-19-C19-R3-W-remove-ai-usage.md)：DONE。主画面と開始確認からAI利用量を削除。関連20件／Web全体64件と型検査・対象Lint成功。

- [AWOP-09-19-C19-R5](tickets/AWOP-09-19-C19-R5-proxy-reset-diagnosis.md)：DONE。利用者の完了確認により同期。過去の原因未確定記録は当時の調査履歴。

- [AWOP-09-19-C19-R7](./tickets/AWOP-09-19-C19-R7-baseline-draft-usability.md)：DONE。下書きUI、表示番号、管理者本人の一操作確定、.env除外を受入。実DB・実画面保存とRunner 0.1.38の配布／インストール更新を検証。

- [AWOP-09-19-C19-R8](./tickets/AWOP-09-19-C19-R8-initial-analysis-modal.md)：DONE。選択Repositoryの未登録Mapで初期分析を自動モーダル表示。取得・dismiss・focus・認可・非自動開始を検証。

## 完了状態の同期（2026-10-07）

利用者の完了確認により、AWOP-09-19-C19-R5をDONEへ同期した。過去の日付付き未完了記録は当時の履歴であり、現在の残作業として扱わない。

## Map Evidenceの仕様チャット接続（2026-10-07）

[AWOP-09-19-C19-R9](./tickets/AWOP-09-19-C19-R9-map-evidence-chat-context.md)：DONE。P/C/R/D受入済み、実DB結合48件成功。署名・公証済み0.1.40を通常Source、ローカル配布物とInstalled Runnerへ反映し、再起動後の接続・download SHA-256一致を確認。既存残作業9件とは別の今回追加分。

- [AWOP-09-19-C19-R10](./tickets/AWOP-09-19-C19-R10-initial-code-graph.md)：DONE。初期分析のTS/JSコードグラフ、保存とWeb表示、明示的再解析を実装。Runner 0.1.39と実awop-demo結果を受入。
- [AWOP-09-19-C19-R11](./tickets/AWOP-09-19-C19-R11-runner-status-sync.md)：DONE。初期分析とプロフィールの本人Runner状態確認API・表示判定を統一。定期取得、操作後通知、古い確認と取得結果の無効化を受入。
- [AWOP-09-19-C19-R12](./tickets/AWOP-09-19-C19-R12-draft-ready-display.md)：DONE。下書き確認待ち後の自動取得とモーダル終了、取得失敗時の明示再試行を実装。実画面の最終確認は未実施。

[AWOP-09-19-C19-R9-D](./tickets/AWOP-09-19-C19-R9-D-local-reflection.md)：DONE。受入済み0.1.39へR9限定差分を載せた0.1.40反映候補準備を受入済み。P/C/R依存。署名・公証・実反映と接続確認は親R9で完了。

[AWOP-09-19-C19-R9-PR](./tickets/AWOP-09-19-C19-R9-PR-pr-delivery.md)：DONE。R9限定PRを仕様/Protocol/Control Plane/Runnerへ引き渡す。PR-P/C/R受入。仕様#247、Protocol#15、Runner#51、Control Plane#135作成済み。Control Plane CIは引渡し時実行中。

[AWOP-09-19-C19-R14](./tickets/AWOP-09-19-C19-R14-accepted-local-pr-delivery.md)：DONE。仕様#248/Protocol#16/Control Plane#136/Runner#52/Web#41へ引渡し。通常4Repoの未Commit差分ゼロ、Sessionの追加Sourceを保持。

[AWOP-09-19-C19-R15](./tickets/AWOP-09-19-C19-R15-pr-review-corrections.md)：DONE。Control Plane #136とRunner #52のP1修正、最新CI成功、ローカル反映と差分保全完了。

[AWOP-09-19-C19-R16](./tickets/AWOP-09-19-C19-R16-viewer-progress-review-corrections.md)：DONE。Member/Viewer進捗閲覧のC/W修正、局所/隔離DB/DTO結合と最新CI成功。PR反映・ローカル差分保全完了。

[AWOP-09-19-C19-R17](./tickets/AWOP-09-19-C19-R17-sidebar-collapse.md)：DONE。PCサイドメニュー開閉、縮小アイコン列と本文幅をローカルへ反映。実PCのTab/Enter移動・状態維持・復帰と対象12テストを確認。

[AWOP-09-19-C19-R18](./tickets/AWOP-09-19-C19-R18-web-self-receipt.md)：DONE。Web自己割当保存を正式受領へ接続し、通常Sourceへ反映済み。C/Wを受入、標準compile・専用DB28件・Web13件成功。他人への割当は割当のみ維持。
