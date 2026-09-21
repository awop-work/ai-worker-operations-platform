# AWOP-07-12-R6: Production Remote Cancel Transportレビュー追補

- 状態：DONE
- 優先度：P0
- 見積もり：5人日
- 対応要件：`requirements/07-conflict-and-gates.md` 節12.5、`requirements/05-local-runner.md` 節8.1、節8.6、節8.7
- 対応AC：AC-18
- 親チケット：AWOP-07-12
- 依存：AWOP-07-12-C0〜C2、AWOP-05-02、AWOP-05-03-D0、AWOP-05-03-D2、AWOP-05-05-C0
- 対象PR：awop-control-plane#56、awop-runner#21、awop-protocol#5

## 目的

既存のRemote Cancel handoffを、Device Credentialで認証したHTTPS RouteとRunner-owned Finalizerへ接続する。RunnerがPR CloseとRemote Branch削除の実状態を確認し、Control Planeが既存terminal transactionでTaskを`CANCELED`へ収束させる。

## Write Scope

- `awop-protocol`
  - `runner-protocol-contract.ts`
  - `runner-transport-contract.ts`
  - `runner-api/remote-cancel-transport.ts`
  - `runner-api/index.ts`
  - `tests/remote-cancel-transport.test.ts`
  - `tests/boundary-entrypoints.test.ts`
  - `package.json`、`package-lock.json`は変更しない
- `awop-control-plane`
  - `prisma/models/runner.prisma`
  - `prisma/models/runner-device-credential.prisma`
  - `prisma/models/remote-cancel-target-binding.prisma`
  - `prisma/models/remote-cancel-handoff.prisma`
  - `prisma/migrations/00000000000042_awop_07_12_r6_runner_transport/migration.sql`
  - `src/control-server/persistence/runner-registration.ts`
  - `src/control-server/persistence/remote-cancel-target-binding-repository.ts`
  - `src/control-server/persistence/remote-cancel-handoff-repository.ts`
  - `src/control-server/runner-transport/`
  - `src/control-server/workflow/finalizer/remote-cancel-target-binding.ts`
  - `src/control-server/workflow/finalizer/remote-cancel-production-composition.ts`
  - `src/control-server/workflow/finalizer/remote-cancel-handoff-dispatcher.ts`
  - `src/control-server/workflow/finalizer/index.ts`
  - `src/app/api/runner/v1/`
  - `src/auth/server-runtime-owner.ts`
  - `src/instrumentation.ts`
  - `tests/unit/auth-server-runtime-owner.test.ts`
  - `tests/unit/awop-07-12-r6-*.test.ts`
  - `tests/integration/awop-07-12-r1-cancel-review-durable-handoff.test.ts`
  - `tests/integration/awop-07-12-r6-*.test.ts`
  - `package.json`、`package-lock.json`の`@awop/protocol`固定commit更新
- `awop-runner`
  - `remote-cancel-http.ts`
  - `remote-cancel-finalizer.ts`
  - `runner-registration-state.ts`
  - `cli.ts`
  - `main.ts`
  - `tests/unit/awop-07-12-r6-*.test.ts`
  - `tests/integration/awop-07-12-r6-remote-cancel-loop.test.ts`
  - `package.json`、`package-lock.json`の`@awop/protocol`固定commit更新
- Coordination Repository
  - 本Ticket
  - `implementation-tasks/07-conflict-and-gates/README.md`

## 対象

- [x] Pairing成功時に32 bytes、43文字Base64URLのDevice Credentialを1度だけ返し、Serverには専用HMAC digestだけを保存する
- [x] 既存Credential lifecycleの5操作とRunner Session connectをHTTPS Routeへ接続する
- [x] 現在のCredential、Runner Session、Restore Generation、Membership、RepositoryRunnerBindingを照合してhandoffを1件ずつclaimする
- [x] RunnerのOperation JournalとRemote実状態照合を通してPR CloseとRemote Branch削除を実行する
- [x] Runner ResultからServer-owned Evidenceを作成し、既存terminal transactionへ渡す
- [x] Protocol、Control Plane Route、Runner adapterを通すIntegration Testを追加する
- [x] 統合済みCancelをRevert Request commandへ変換し、RunnerがRevert統合を再確認して安全なResultを返す
- [x] Deploy Gateで確定した設定からControl Planeのprocess-owned Composition Rootを構成し、`AuthServerRuntimeOwner`をproduction startupへ接続する
- [x] Ownerが選択したRepository bindingの永続入力を確定し、Runnerのno-args production entrypointからRemote Cancel loopを起動する

## 対象外

- WSS、一般Task transport、汎用Queue、Heartbeat、custom Next.js server
- Browser UI、実GitHub RepositoryへのTest操作
- Production Secret値、systemd Credential ID、VPS、Domainの実値
- 既存Pairing、Keychain、Credential lifecycle、Runner Session、Operation Journal、terminal transactionの再設計
- 無効化済みExecutionをFinalizerの実行権限として再利用する変更
- Merge、Force Push、Mainへの直接commit

## 受け入れ条件

- [x] Device Credential平文をDB、Log、Audit、Error、file、CLI出力へ残さず、Keychain保存失敗または応答消失時に再表示しない
- [x] 再接続後の旧Session、旧Restore Generation、旧dispatch attemptでhandoffまたはResultを進めない
- [x] 並行claimで同じoperationを二重配送せず、claim期限後の再送でもoperation IDとpayload digestを維持する
- [x] confirmed `CLOSED`より前にDeleteを渡さず、confirmed `ABSENT`より前にTaskを`CANCELED`へ進めない
- [x] CloseまたはDeleteのResult通知消失後はRemoteを再照合し、mutationを無条件に再実行しない
- [x] URL、local path、raw output、Client発行Evidence IDをResultとして受理しない
- [x] 実RouteとRunner production adapterを通し、registration、session、claim、Close、Result、Delete、terminalを実GitHub接続なしで確認できる
- [x] production startupからControl Plane route dependenciesとRunner Remote Cancel loopへ到達できる

## 検証

- [x] `awop-protocol`: `npm run typecheck && npm test && npm pack --dry-run && git diff --check`
- [x] `awop-control-plane`: `npm run db:validate && npm run db:generate && npm run check && git diff --check`
- [x] `awop-runner`: `npm run typecheck && npm test && npm run test:integration && npm run build && git diff --check`
- [x] ProtocolとRunnerのPR CI、awop-control-plane#56の必須CI

## 実装メモ

HTTPS pull型とし、既存の永続handoffを1件ずつclaimする。共有DTOは固定commitの`@awop/protocol/runner-api`だけを使う。Control PlaneにGitHub Credentialやlocal Repository Pathを渡さず、RunnerがGitHub CLIとGit操作を所有する。

systemd Credential ID、Key material、実VPS、実DomainはDeploy Gateに残す。Repository Testの成功をDeploy Gate完了と扱わない。

## Evidence

- `awop-protocol` PR #5、commit `948b7f3`: 型検査、38 tests、package dry-run、diff check、PR CI成功
- `awop-runner` PR #21、commits `55c21cc`、`1616300`: 型検査、273 unit tests、30 integration tests、native build、diff check、PR CI成功
- `awop-control-plane` PR #56、commits `60c9ef0`〜`17dd5a1`: architecture、型検査、1376 tests（0 fail）、Web build、diff check、PR CI成功
- Review correction: `awop-protocol` commit `cf59fa0`、`awop-runner` commit `f41afb7`、`awop-control-plane` commit `74df93b`でRevert transportを追加した。Protocol 39 tests、Runner 274 unit／31 integration tests、Control Plane 1378 testsと対象DB integration 2 tests、各typecheck／build／diff checkを確認した
- AWOP-07-12 dedicated PostgreSQL gate: 28 tests、28 pass、0 fail、0 skip
- 実GitHub RemoteのClose／Delete／Revert操作、実Credential、実VPS／Domainは使用していない
- 2026-09-21 current-main re-review: `awop-control-plane` `main` `84234a1`は`instrumentation.register`からproduction `AuthServerRuntimeOwner`を構成してRoute依存を起動し、`awop-runner` `main` `cc5664c`はnative Hostの引数なし起動を`service`へ変換して、永続Repository binding store経由でRemote Cancel loopを起動する。3リポジトリの`main`は`origin/main`と一致し、作業ツリーはcleanである。

## Coordinator Review

- 2026-09-20: requirements節12.5とLocal Runner節8.1、8.6、8.7に照らし、Device Credential認証、HTTPS pull claim、Runner-owned Finalizer、Remote再確認、Server-owned Evidence、既存terminal transactionへの接続を確認した。
- 判定: 受け入れ条件と3リポジトリの必須CIを満たすため、`AWOP-07-12-R6`をDONEとする。Deploy Gateは別途残る。
- 2026-09-20 Review correction: 統合済みCancelのwire contract、Control Plane handoff、Runner Revert finalizerは補完した。Revert Resultだけではpost-Revert Verification SnapshotとDONE条件再確認を代替しないため、元Taskは`CANCELING`を維持し、終端はAWOP-07-12-C1へ残す。
- 2026-09-20判定訂正（当時のSnapshot）: production callerが`AuthServerRuntimeOwner`を構成しておらず、Runner no-args entrypointもOwner選択済みRepository bindingの永続入力を持たない。実値や新しい永続契約を推測せず、R6を`IN_PROGRESS`へ戻した。
- 2026-09-21再受入: 上記の訂正後に統合された現行mainのControl Plane production compositionとnative Runner Hostの引数なし起動経路を確認した。対象AC、既存PR CI、専用PostgreSQL gate、3リポジトリのcurrent-main差分を突合し、`AWOP-07-12-R6`を`DONE`として受け入れる。
