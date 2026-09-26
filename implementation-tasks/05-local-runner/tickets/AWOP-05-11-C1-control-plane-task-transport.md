# AWOP-05-11-C1: Control Plane一般Task配送API

- 状態：DONE
- 優先度：P0
- 見積もり：5人日
- 親チケット：AWOP-05-11
- Execution Repository：`awop-control-plane`
- 対応要件：[05 Local Runner](../../../requirements/05-local-runner.md) 節8.3、8.4、8.6、[09 Interface and Artifacts](../../../requirements/09-interface-and-artifacts.md) 節15.1
- 対応AC：AC-07、AC-08、AC-18、AC-21
- 依存：AWOP-05-11-C0、AWOP-05-05、AWOP-05-06、AWOP-05-09、AWOP-09-01、AWOP-09-02
- Environment Profile：`none`。専用`awop_test`の必須IntegrationはCoordinatorの安全なローカルDBで実行する

## 目的

既存Command OutboxとRunner Authenticationを一般TaskのHTTPS pull Routeへ接続し、認証済みRunnerへCommandを配送してResult／Event／Artifact／HeartbeatをServer-ownedな現在状態へ適用する。

## Write Scope

- `src/control-server/runner-transport/task-transport.ts`（新規）
- `src/app/api/runner/v1/commands/claim/route.ts`（新規）
- `src/app/api/runner/v1/messages/route.ts`（新規）
- `src/control-server/persistence/command-outbox/`（claim／再送／Result接続に必要な最小変更だけ）
- `src/control-server/persistence/command-outbox/command-result-repository.ts`（既存Result冪等Ingressへの接続に必要な最小変更だけ）
- `src/control-server/runner-transport/runner-authentication.ts`（既存Runner transport compositionのTask transport公開型だけ）
- `src/control-server/workflow/finalizer/remote-cancel-production-composition.ts`（同一Prisma clientを使うTask transport compositionだけ）
- `src/instrumentation.ts`（既存Runner transport compositionへの接続だけ）
- `tests/unit/awop-05-11-c1-task-transport.test.ts`（新規）
- `tests/integration/awop-05-11-c1-task-transport.test.ts`（新規）
- `tests/unit/awop-09-04-c1-i2-human-gate-browser-composition.test.ts`（C1で新たに必要となるPrisma transactionの既存Test fixture更新だけ）
- `tests/integration/awop-02-05-invite-lifecycle/runtime-and-token-read.test.ts`（同上）
- `tsconfig.control-plane-tests.json`（必須C1 integration testのcompiled gate対象化だけ）
- `.github/actions/run-product-database-gates/action.yml`（必須C1 `awop_test` gateへの登録だけ）
- `package.json`（受入済みC0の固定`@awop/protocol`参照更新だけ）
- `package-lock.json`（同上）

既存Command生成、Task／Execution状態機械、Runner登録／Credential／Session／Remote Cancel、Artifact／AuditのDomain規則、Web、Runner Source、既存Migrationは再実装・再設計しない。既存Schemaで原子的claimと再送を満たせない場合はMigrationを推測追加せず、必要制約とPathを`partial` ReportでCoordinatorへ返す。

## 対象

- [x] `POST /api/runner/v1/commands/claim`で現在のCredential、Runner Session、Restore Generation、Membership、Repository Bindingを再確認する
- [x] 既存Command Outboxの`PENDING`／再送可能`SENT`から対象RunnerのCommandを1件だけ原子的にclaimする
- [x] `POST /api/runner/v1/messages`でProtocol validatorを通した`result`／`event`／`artifact`／`git-operation-report`／`heartbeat`を受け付ける
- [x] messageごとにProject、Repository、Task、Execution、Operation、Session、Generation、最新権限をServer側から再確認する
- [x] HeartbeatをRunner Sessionへ反映し、実行中Lease更新を既存Task Assignment境界へ渡す
- [x] Result／Event／Artifactを既存の認可済みIngressへ渡し、Client指定EvidenceやLocal Pathを信頼しない
- [x] 同じOperation／payloadの再送を冪等化し、異なるpayload、旧Session、旧Generation、stale Executionを拒否する

## 対象外

- 新しいQueue基盤、汎用Scheduler、WSS、custom server
- Control PlaneからLocal Repository、GitHub、AI Providerへの接続
- Browser UI、Runner Host、Protocol C0以外の公開契約変更
- B-08時間値、既存Task／Execution／Artifact状態機械の変更

## 受け入れ条件

- [x] 未配送CommandをServer再起動後も同じOperation ID／payload digestでclaimできる
- [x] 並行claimで一つのCommandを複数Runner／Sessionへ配送しない
- [x] Client入力だけでProject、Repository、Task、Execution、Runnerを選択できない
- [x] stale／duplicate／cross-project／失効Credentialを状態変更前に拒否する
- [x] Heartbeat／LeaseとResult／Event／Artifactを重いTask claimから独立して受理できる
- [x] Error、Log、Audit、DBへCredential、Token、Raw Log、Command出力、Local absolute Pathを保存しない

## 検証

- [x] Unit：Route parse、kind dispatch、認証／認可、冪等性、stale拒否
- [x] 専用`awop_test` Integration：Session→claim→message、並行claim、Server再起動相当、Heartbeat／Lease、cross-project
- [x] 必須Integration Testにskipがないことを確認する
- [x] `npm run db:validate`、対象Typecheck／Lint／Build
- [x] `git diff --check`

## Coordinator Review（2026-09-23）

- attempt-05の`partial` Reportを確認して`_collect`した。Event種別は既存DB制約の許容値へ合わせられ、対象Unit 8/8、Typecheck、Lint、Build、DB validate、差分検査が成功した。
- Coordinatorが専用`awop_test`をリセットして登録済みcompiled Integrationを実行した。Session→claim→Result→Eventは通過したが、最初のArtifact受入れが`TASK_TRANSPORT_INGRESS_REJECTED`で失敗した。診断で既存ArtifactShareIngressが`Date`を要求する`createdAt`／`publishedAt`へ、AdapterがISO文字列を渡していることを確認した。診断用の一時変更は除去済み。
- この実DB Gateは失敗1件、成功0件、skip0件。C1は`IN_PROGRESS`を維持し、型境界の修正と後続Git／Heartbeat／Lease確認をattempt-06へ返した。受入れは再実DB Gate成功まで保留する。
- attempt-06を`partial`として回収し、最新Sourceからcompiled Testを再生成して専用`awop_test`で非skip実行した。Result／Event／Artifact／Git Operationの永続化、idle HeartbeatとLease更新はDB上で確認できた。しかしTestは失敗1件となった。
- 表示された失敗はTest後片付けがappend-onlyの`audit_events`を削除したPostgreSQL `55000`であり、`finally`の例外が本体側の先行失敗を隠す可能性がある。Migration／Domain制約は維持し、Fixture cleanupと元の失敗の可視化をattempt-07へ返した。C1は`IN_PROGRESS`を継続する。
- attempt-07は割当後、worker-1 Hostから`failed to begin Ticket attempt`が通知された。Codex実装は未開始で、Report artifactは存在しない。Runtimeは`ASSIGNED`のまま保持し、製品・外部前提のBlockerとは判定しない。Host Sessionの復旧後に同じC1の開始状態を再確認する。
- 利用者の明示指示によりworker-1 Hostだけを再起動した。新paneから同じattempt-07が`RUNNING`へ進み、Codex実装が開始した。Coordinator／worker-2／worker-3のpaneと製品差分は保持した。
- attempt-07を`partial`として回収した。Testは一意な試験Schemaを使用し、audit append-only triggerを確認してからそのSchemaのみを破棄する。Coordinatorが専用`awop_test`をリセットし、最新compiled C1 Integrationを非skip実行して1/1成功、失敗0、skip0を確認した。Unit 8/8、対象Typecheck／Lint／Build、DB validate、差分検査と実差分Scopeを突合した。
- C1の最終AC・機密情報境界の再確認と`completed` Reportを同じTicketのattempt-08へ依頼した。親の通常起動Artifact配線とcross-repository統合GateはC3／親で扱い、C1の実DB成功と混同しない。
- attempt-08の`completed` Reportを回収したが、独立Reviewで機密情報AC未達を確認した。Protocolは禁止field名を拒否する一方、合成absolute pathを含む`event.payload.reason`を受理する。C1の`safeMetadata`はEventの`reason`等のRunner由来自由文字列を`execution_events.safeSummary`へ複製する。Result／Gitにも任意文字列の永続化経路がある。実在の秘密値は使わずに再現した。
- Test成功だけでC1を`DONE`にせず、自由文字列の安全な永続化境界と否定Testをattempt-09へ返した。C1は`IN_PROGRESS`を維持する。
- attempt-09の`partial` Reportを確認して`_collect`した。Runner由来自由文字列をResult／Event／Gitの永続Summaryから除外した差分と否定Testを確認し、Coordinatorが専用`awop_test`をリセットして変更後のcompiled Integrationを実行した結果、1/1成功、失敗0、skip0だった。
- 通常回帰`npm run test:run:regular`は1189成功、2失敗、96 skip。失敗2件はいずれも既存Auth Server runtime owner Testの簡易Prisma clientに`$transaction`がないため、C1が通常起動構成でTask transportを生成すると`AUTH_SERVER_RUNTIME_OWNER_START_FAILED`になる回帰。C1との関連があるため「無関係な失敗」として受け入れず、上記2つのTest fixtureに限ってWrite Scopeへ追加して同じTicketで修正を依頼する。Productionのfail-closed条件は緩めない。
- attempt-10はCodex起動前にWorker Hostの`local-test-db`事前検査で停止し、Reportを`blocked` outcomeとして回収した。Host起動時の`TEST_DATABASE_URL` source不在であり、専用DB自体はCoordinatorから安全に利用・検証済みなのでTicketの外部Blockerではない。残作業は上記fixtureの非DB修正に限るため、Environment Profileを`none`に変更し、必須実DB GateはCoordinatorが引き続き所有する。
- attempt-11の`completed` Reportを確認して`_collect`した。修正は指定済み2 fixtureへのcallback型`$transaction`委譲のみで、通常回帰は1191成功・0失敗・96 skip、対象Typecheck／Lint／DB validate／差分検査も成功した。Productionのfail-closed実装は未変更である。
- 独立した受入照合で、C1 Unit 8件と専用Integration 1件はTransport関数を直接呼び、追加した2本のHTTP Route `POST`を呼んでいないことを確認した。Ticketの「Route parse、認証／認可」検証項目のうちRouteでの入力拒否・認証失敗・安全な応答を未確認として残し、Route境界の最小Testを同Ticketへ返す。親のcross-repository loopback Gateとは別にC1固有の検証として扱う。
- attempt-12の`completed` Reportと実差分を確認して`_collect`した。追加差分は既存C1 Unitファイル内の2本のRoute `POST`検証のみ。不正body 400、認証失敗 401、正常claim 200／messages 204と認証済みprincipalの転送を確認した。C1 Unit 11/11、通常回帰1194成功・0失敗・96 skip、対象Typecheck／Build／Lint、DB validate、差分検査が成功。専用実`awop_test` Integrationはattempt-09時点のProduction Snapshotで1/1成功・skip0で、attempt-11／12はTest fixture・Unitのみの変更である。親の通常起動Artifact配線・cross-repository実HTTPS GateはC3／親に残す。
