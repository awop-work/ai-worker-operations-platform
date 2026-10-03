# AWOP-05-10-R30: Runnerアプリ用のRepository設定API

- 状態：DONE
- 所有Repository：awop-control-plane
- Environment Profile：none
- 優先度：P1
- 見積もり：3人日
- 対応要件：requirements/05-local-runner.md 8.1、8.6、8.7、利用者の入口作成依頼
- 依存：AWOP-05-10-R26（DONE）、既存Repository Runner Binding／Project認可
- Group Branch：coordination/runner-setup-copy-20261002
- Integration target：develop

## 目的

登録済みRunnerアプリが、本人に実行権限のあるProjectのRepositoryを選び、そのRunnerでの実行を明示的に許可できるServer入口を提供する。既存のCookie用Repository Runner Binding APIを壊さず、Device Credentialに紐づくOwnerだけを主体にする。

## 固定Contract（R31の入力）

POST `/api/runner/v1/repository-bindings`、Bearerは既存Runner Device Credential。Bodyは`{action:"CATALOG",runnerId}`または`{action:"AUTHORIZE",runnerId,projectId,repositoryId}`。未知field、localRoot、ownerUserId、任意認可情報は拒否する。

CATALOG 200: `{projects:[{projectId,displayName,repositories:[{repositoryId,displayName,normalizedRemote,baseBranch}]}]}`。名前は既存Project名／RepositoryのServer所有metadataから作る。本人の有効MembershipとTASK_EXECUTE権限、Project／Repository有効性を満たす候補だけ。Runner未接続Projectも、本人が接続できる候補に含める。

AUTHORIZE 200: `{binding,repository}`。bindingは既存Repository Runner Bindingのserialization（repositoryRunnerBindingId/projectId/repositoryId/runnerId/ownerUserId/authorizedByUserId/status/repositoryStatus/runnerStatus/runnerBindingStatus/version/authorizedAt/updatedAt）。repositoryは`{projectId,repositoryId,normalizedRemote,baseBranch,status}`。ローカルidentity検証へそのまま渡せるServer所有projection。Owner・Project越境を許さず、必要なACTIVE RunnerBindingとALLOWED RepositoryRunnerBindingを整合させる。既存の同じALLOWED登録の再送は安全に同じIDへ収束する。

Errorは`{error:<stable code>}`、400入力不正、401Device認証失敗、403権限拒否、404対象なし、409競合、503障害。no-store、HTTPSの既存境界維持。Runner登録・失効・Membership脱退との競合で許可を復活させない。追加Protocol package更新・Schema migrationは予定しない。必要だと判明したら実装を混ぜずCoordinatorへ具体化して返す。

## Write Scope

- `src/app/api/runner/v1/repository-bindings/`
- `src/control-server/runner-transport/runner-repository-setup.ts`
- `src/control-server/runner-transport/runner-authentication.ts`（依存の型と既存認証入口の接続だけ）
- `src/auth/server-bootstrap.ts`（Production composition接続だけ）
- `src/instrumentation.ts`（Production composition接続だけ）
- `src/control-server/persistence/repository-runner-binding.ts`（既存Owner許可の必要な再利用・transaction接続だけ）
- `src/control-server/authorization/project-authorization.ts`（既存認可の再利用に必要なDevice Owner入口のみ。架空Application Sessionを作らない）
- `tests/unit/runner-repository-setup.test.ts`
- `tests/integration/runner-repository-setup.test.ts`
- `tsconfig.control-plane-tests.json`（対象Testの収集だけ）
- `.github/workflows/ci.yml`（対象Testの収集だけ）

## 対象外

Web／Native／Protocol変更、AVAILABLE切替、Task実行開始、実ユーザーの登録・許可変更、秘密値出力、DB reset、Commit／Push／PR。Scope外が必要な場合はpartialで具体的な追加Pathと理由を返す。

## 受け入れ条件

- [x] 実Production経路でCATALOGが本人の実行可能候補を返し、AUTHORIZEの結果を既存ローカル検証へ渡せる
- [x] Device失効・他人Runner・Project越境・権限不足・Repository無効・任意Owner／Path注入を拒否し、Cookie／CSRFの既存APIを維持する
- [x] 初回Project接続とRepository許可がtransactionで整合し、再送・競合・Rollback・失効とのraceを実DBで確認する
- [x] 対象Test、型検査、対象Lint、diff checkが成功する。DB未実行は明示し、MockでDB Gateを代替しない

## 開始Gate・検証

通常Checkoutの既存R26と他者コメント差分を保持する。Session Worktreeの既存dirty差分も保持。Contractは本Ticketで固定し、R31はMock先行可、統合受入は本Ticket受入後。none profileはHostのDB環境不足を避ける割当方法であり、専用awop_testの実DB GateはCoordinatorが所有する。既存DB fixture方式でTestを準備し、開発DBを使わない。awop-typescript／choose-effective-testsを適用する。

## attempt-01のCoordinator確認と継続

Reportと実差分を確認して回収済み。局所Test・型検査は成功しているが、Coordinatorの専用awop_test実行は失敗し、DB Gateは未成立。正式状態はIN_PROGRESS。次の2点を同じScopeで修正する。

1. Integration fixtureがすべてのProjectでnormalizedIdentifierをexample/setup固定にしている。DBではこのfieldがuniqueなため2つ目以降がP2002で失敗する。各fixtureで一意にし、期待値も対象fixtureに対応させる。途中fixture失敗でもcleanupが安全に完了することを確認する。生のDB Logや秘密URLをReportへ含めない。
2. route-implementationがRequest URLのprotocol=httpsかつorigin=allowedOriginを要求している。現在のWeb next.config.tsはHTTPS公開入口からhttp://127.0.0.1:3001へ/apiをrewriteするので、内部Request URLは公開originと一致しない。既存Runner register／pairing-code経路のHTTPS公開origin設定とProduction proxy境界に合わせ、TLS終端後の正規内部転送を拒否しない。任意のforwarded headerを信用して認可を緩める方式は採用しない。HTTPS公開Origin設定の不正は拒否し、Device認証／Owner・MembershipのGateを保持する。TLS終端後の内部HTTP Requestで有効なDevice操作を通せる回帰Testを追加する。実ユーザー登録を変更しない。

修正後は影響するTest・型検査・対象Lintだけ再実行し、completedで返す。実DB7件はCoordinatorが再実行するため、未実行を成功にしない。

DB Gateのafter hookにもproject_automation_settings_project_id_fkey違反がある。Production compositionが作る対象fixtureのProjectAutomationSettingsをProject削除前にcleanupする。対象はこのTestが作ったProject IDsだけに限定する。既存R26で同じfixture cleanup要件が解決済みなので参照し、全DB resetはしない。

## attempt-02の実DB検証

Coordinatorの専用awop_test検証は7件中6件成功、skip 0。fixture uniqueness、after cleanup、初回接続／再送、Rollback／競合、Runner削除、Membership脱退、Credential失効raceは成功した。否定系Testだけ、expiresAtをnowへ変更した際にissuedAtも同じnowのためrunner_device_credentials_state_checkで拒否され、期限切れ認証検証へ到達していない。

対象Testの期限切れfixtureをDBの既存制約に適合させる（issuedAt < expiresAt <= 認証clock）。制約や認証条件は緩めず、fixtureだけ修正。Scopeはtests/integration/runner-repository-setup.test.ts内。Coordinatorは修正後にこのTest名のケースだけ専用DBで再実行し、成功済み6件を同一Production Sourceで繰り返さない。Workerは型検査・diff checkを確認し、DB未実行を明示する。

## Coordinator受入（2026-10-03）

attempt-03のReport・fixture差分を確認して回収した。Production Sourceはattempt-02から不変。専用awop_testでattempt-02に成功した6件と、修正後の期限切れ／所有者／権限／対象不存在／Repository無効ケース1件の成功を合わせ、必須7ケースを確認。各成功runのafter cleanupも成功。DB reset・実ユーザー登録変更はない。検証logはGit対象外acceptance-artifacts/AWOP-05-10-R30へowner-only保存。

通常Control Planeへの統合時、別作業のRepository削除API変更を検出した。server-bootstrapのその差分を保持し、R30の3追加hunkだけ適用した。他の10PathはWorker最終内容を統合。通常Checkoutのtypecheck:web:runとdiff checkが成功。既存Cookie／CSRF APIを保持、HTTPS公開Origin設定と内部HTTP転送の回帰Testも確認済み。Commit／Push／PRは未実施。
