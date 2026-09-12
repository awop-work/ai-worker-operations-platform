# AWOP-05-10-F1: C1用ローカルControl Server Fixture

- 状態：DONE
- 優先度：P0
- 見積もり：1人日（C1前提整備。親の標準工数外）
- 対応要件：[05 Local Runner](../../../requirements/05-local-runner.md) 節8.1、8.2、8.4、8.6、[13 決定事項](../../../requirements/13-decisions.md) B-06、B-08
- 対応AC：AC-08、AC-17、20.1共通安全確認
- 親チケット：AWOP-05-10
- 対象Ticket：AWOP-05-10-C1
- 依存：AWOP-05-10-C0、AWOP-05-03、AWOP-05-04、AWOP-05-09、B-06
- Group：AWOP-05-10-fixture
- Integration target：同一Repositoryの`main`
- Group Branch：`coordination/awop-05-10-fixture`

## 目的

AWOP-05-10-C1の実機試験で使用する、外部Serviceへ接続しないローカル専用Control Server Fixtureを、既存のControl Plane契約と矛盾しない最小範囲で提供する。FixtureはLogin後の`PAUSED`、明示操作後の`AVAILABLE`、Heartbeat／Lease、切断時の`OFFLINE`／`WAITING`、停止、Checkpoint、同一Runnerの再接続を固定的に駆動できるようにし、C1が実測値と安全な判定だけを記録できる境界を作る。

## 対象

- [ ] 既存のControl Plane／Protocol／Runner契約を再利用し、C1から起動・停止できる明示的なTest-only Fixtureを作る
- [ ] 外部Network、外部認証、実User／Project、実Credential、Private Repository、Production Databaseへ接続せず、loopbackまたはin-processの隔離経路だけを使う
- [ ] Login、`PAUSED`、明示的`AVAILABLE`、Heartbeat／Lease、30秒`OFFLINE`、60秒Lease停止、停止猶予、Checkpoint、再接続／新Executionを駆動できる固定操作と、安全な状態・理由Codeの観測面を定義する
- [ ] Fixtureの状態と時刻をAttempt単位で初期化し、Test終了時に全状態をCleanupする
- [ ] C1の実機Evidenceへ転記できるのは匿名化した状態、理由Code、数値測定値だけとし、Credential、Token、Cookie、Pairing Code、環境変数値、Raw Log、絶対Pathを返さない
- [ ] Fixtureが本番起動経路や通常のProduction APIとして誤使用されないことを、明示的なTest-only境界で固定する

## 対象外

- `src/`のProduction Control Server API、認証・認可、Runner transport本体、Workflow状態機械の変更
- Prisma Schema、Migration、Production Database、既存の本番設定、Package scriptの変更
- Web UI、Runner Source、Protocol契約、外部Service、HTTPS／WSSの公開設定
- 実macOS、実Keychain、実Credential、Apple署名・notarization、LaunchAgent永続登録
- C1の実機試験、B-08の合否判定、AWOP-05-10-C1のTicket状態変更

## 受け入れ条件

- [ ] C1専用の明示的なFixture起動／終了APIまたはDriverがあり、任意のCommand、URL、Credential、環境変数を入力として受け取らない
- [ ] Login→`PAUSED`→明示操作後`AVAILABLE`、Heartbeat／Lease、切断→`OFFLINE`／`WAITING`、停止→Checkpoint、同一Runner再接続→新Executionの状態遷移を固定時間または注入Clockで再現できる
- [ ] 30秒、60秒、停止開始後30秒以内の判定を、実時間待ちに依存せず測定可能な境界として提供する
- [ ] 外部Networkと本番Dataへ接続しないこと、Attempt間で状態を共有しないこと、終了時にFixture状態が残らないことを確認できる
- [ ] 応答・診断・Evidenceが秘密情報、Credential、Token、Cookie、Pairing Code、Raw Log、ローカル絶対Pathを含まない
- [ ] Fixture固有のUnit／Integration Test、対象Typecheck／Lint、`git diff --check`が成功する

## 検証

- [ ] FixtureのUnit／Integration Test：状態遷移、時間値、再接続、失敗時のfail-closed、redaction、Cleanup
- [ ] 変更PathのControl Plane Typecheckと対象Lint
- [ ] 外部Networkへ接続しないことのTestまたは静的検証
- [ ] `git diff --check`

## Write Scope

- `tests/fixtures/awop-05-10-control-server/`（新規、C1専用の隔離FixtureとDriverだけ）
- `tests/integration/awop-05-10-control-server-fixture.test.ts`
- `docs/dev/awop-05-10-control-server-fixture.md`

Formal Ticket、`requirements/`、`implementation-tasks/`、`src/`、`prisma/`、Package、共有設定、既存Test、外部Host Repositoryは変更しない。実装方式が既存契約だけでは成立しない場合は、本番APIを仮実装せず、必要な契約と不足範囲を`partial` ReportでCoordinatorへ返す。
