# AWOP-09-11-R7-C1: ローカル招待メールと受諾の既存修正を確認

- 状態：DONE
- 優先度：P1
- 見積もり：1人日
- 関連親チケット：AWOP-09-11-R7
- 依存：AWOP-09-11-R6、AWOP-02-10
- Execution Repository：awop-control-plane
- Environment Profile：none
- Group Branch：delivery/awop-local-invite-ui-20261001
- Integration target：develop

## 目的

利用者は復元した未統合変更をPRにするよう依頼。通常Checkoutの既存変更をCoordinatorがWorker Worktreeへコピー済み。既存変更の要件整合・安全性・最小の検証を確認し、具体的な欠陥だけ直す。機能拡大・新たな実測／Staging条件は追加しない。

## Write Scope

- .env.example
- README.md
- src/app/api/invites/[token]/accept/route-implementation.ts
- src/auth/server-bootstrap.ts
- src/auth/server-production-runtime.ts
- src/auth/server-runtime-owner.ts
- src/control-server/invite/invite-acceptance.ts
- src/control-server/invite/invite-lifecycle.ts
- src/control-server/invite/invite-mail-boundary.ts
- src/control-server/persistence/membership-repository.ts
- tsconfig.control-plane-tests.json
- src/auth/invite-production-composition.ts
- src/control-server/invite/mailpit-invite-mail-adapter.ts
- tests/integration/awop-invite-production-composition.test.ts
- tests/unit/awop-mailpit-invite-mail.test.ts
- .github/workflows/ci.yml

- tests/integration/awop-02-05-invite-lifecycle/fixtures.ts

## 受け入れ条件

- [x] 既存差分がrequirements/02-project-access.mdの招待・認可境界と現行UI契約に整合
- [x] Development loopback限定のMailpit、Production拒否、既存Inviteの期限／発行者Admin／確認Code／Project境界、MembershipとAuditの同一Transaction、既存参加者409を確認。Typecheck、Compile、関連Unitと既存Integrationの実DB確認を行う。専用awop_test隔離Schemaのみ利用し、製品DB・全DB Resetは禁止。既存Integrationを必須CI Gateへ登録するため.github/workflows/ci.ymlの該当リスト追記だけ許可。
- [x] Scope外変更なし、失敗・Skipを成功扱いせず、必要なValidation結果を報告

## 制約

最小の局所確認を優先し、成功済み全体Test／Buildを繰り返さない。PR CIに全体回帰を委譲。設計の好みだけで変更・リファクタリングしない。意味のある不足がなければTest追加は不要。新規外部接続／Install／実Mail送信／Commit／Push／PR／正式Ticket・Summary編集は禁止。秘密値、Raw LogをReportへ含めない。必要なら既存Toolingで専用Test DBの隔離Schemaを用意し、終了後は今回のSchemaだけ削除して残存0を確認。Coordinatorが最終受入と通常PR作成を担当。

## 開始前の環境エラーからの継続

local-test-dbのSourceをHostが安全に取得できず、attempt 1はCodex開始前に終了。外部BlockerではなくProfile設定の実行エラーとして回収し、noneでattempt 2へ継続。実DBの既存IntegrationはCoordinatorが専用awop_test隔離Schemaで担当する。WorkerはDB以外の局所確認と必須CI Gateへの対象追加を行い、DB未検証は明示する。

## Coordinator実DB Gate

既存loopback awop_testの今回専用Schemaに前進Migrationを適用し、production invite compositionの3件が成功・0失敗・0Skip。正常受諾・非管理者拒否／メール失敗記録・既存参加者409と招待／Code未消費を確認。終了後のSchema残存0件。最初の実行はExit 0だがReporterの件数を抽出できず、TAP形式で件数を明示確認した。WorkerはDB検証を繰り返す必要はない。

## 受諾・競合の既存Fixture追補

Workerが提案した既存acceptance-and-concurrency 5件はProject作成前提で失敗。Coordinatorが1ケースだけで診断し、PROJECT_REPOSITORY_INVARIANT_VIOLATIONを確認。ProjectRepository.createは実PrismaでmapAuditAppendPortを必須とするが、旧fixtures.tsのcreateProjectFixtureは2引数しか渡していない。新composition 3件は既に実DB成功。既存Fixtureへ必要なMap監査Portを接続し、必要なら作成したFixtureだけのcleanupを整合する。製品Sourceの検査緩和はしない。既存受諾・競合5件も必須CI Gateに追記する。確認済みUnit39件等は同Snapshotで反復しない。Worker担当の局所修正・Compileが完了したらcompletedとして報告し、Coordinator担当のDB5件は未実施と明示する。CoordinatorはDB5件成功後に最終受入する。

Coordinator追補：Map監査Port接続後の旧5件はcreateInviteCollectionRoute is not a functionで停止。fixtures.tsのloadRuntimeはNext wrapperのrouteを参照するが、Factoryはroute-implementationへ分離済み。collection／item／token／accept／declineをすべて現在のFactory所有Moduleへ参照し、Next wrapperからFactoryを再exportして代替しない。Sourceの明白な旧参照をまとめて点検する。隔離Schema残存0件。

## Coordinator最終受入

Reportと17 Pathの実差分を確認。型検査・対象Compile・Unit39件・Lint・Architecture Checkが成功。Workerの旧Fixture修正は必須Map監査Port、現行Factory所有Module参照、Fixture限定のMapRoot／Automation Settings cleanupだけで、製品検査は緩めていない。新Composition3件、旧受諾・競合5件の実DB検証が成功・0失敗・0Skip。今回の隔離Schema残存0件。製品DB・開発DB・Stagingは変更していない。全体回帰は最終PR CIに委譲する。

[Control Plane PR #124](https://github.com/awop-work/awop-control-plane/pull/124)（develop、通常PR）、Head `66c2099`へ引渡し。CI Run `36826794720`で通常Checkと必須Critical database gatesが成功。本番招待URLの契約は変更せず、MailpitはローカルDevelopmentだけのAdapterである。
