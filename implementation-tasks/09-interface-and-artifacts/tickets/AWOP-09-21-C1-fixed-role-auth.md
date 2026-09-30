# AWOP-09-21-C1: 固定Project権限と二つの作成Roleを認可へ反映する

- 状態：DONE
- 優先度：P0
- 見積もり：4人日
- 対応要件：`requirements/02-project-access.md`（02-project-access、12-acceptance-scenarios AC-01／AC-06、commit `9181b82`）
- 対応AC：AWOP-09-21の該当受け入れ条件
- 親：AWOP-09-21
- 依存：AWOP-09-19（DONE）
- 所有Repository：`awop-control-plane`

## 目的

固定Project権限と二つの作成Roleを認可へ反映する。

## Write Scope

- `src/control-server/authorization/`
- `src/app/api/projects/[projectId]/roles/`
- `src/control-server/persistence/role-permission-repository.ts`
- `prisma/`
- `tests/`

## 対象

- [ ] Admin／Member／Viewerの操作権限を固定し、ProjectごとのPermission編集経路を廃止する
- [ ] 要件・仕様チケット作成Roleと作業チケット計画Roleの付与・解除と永続化をAdmin／Memberに限る
- [ ] Web／Runner両入口のRequest作成・計画見直しでMembership、管理Role、追加Role、対象Contractを検査する

## 対象外

- Web画面の編集、Request会話そのもの

## 受け入れ条件

- [ ] Viewerへの追加Role付与とRoleのないAdmin／Memberの作成操作を拒否する
- [ ] 同じAdmin／Memberへの両Role付与、解除後の即時拒否、Project越境拒否を確認できる
- [ ] 固定権限の監査記録を保持し、Permission編集APIは利用できない

## 検証

- [ ] 認可Unit／IntegrationとDB Gate
- [ ] 古いRole割当・解除・Project越境の否定系

## 実装メモ

所有Repositoryは`awop-control-plane`。正式Ticketの受入済み仕様を正本とし、該当Repositoryの既存PRとmainの競合状態、Group Branch／Integration targetを確認してからREADYを判定する。外部Providerへの実接続、GitHubへの送信・Pushは対象とデータを確認し、別途承認範囲を照合する。

attempt 1はWorker Hostの`local-test-db`接続元が未設定でCodex起動前に終了した。Ticketは継続する。再Dispatchでは`none`で実装とDB不要の局所検証を行い、専用`awop_test`のDB／認可GateはCoordinatorが受入前に別途確認する。

## Coordinator Review（attempt 2）

完了Reportは回収したが、次を修正・検証するまで受け入れない。

- 管理Roleの操作権限を固定する要件に対し、Browser／Runner認可は引き続きProject別`project_role_permissions.enabled`を参照する。Migrationは旧`REQUEST_CREATE`だけを無効化し、他の旧Custom値は残る。旧Projectの異なる権限行があっても管理Roleの固定Matrixを適用し、将来のProject作成でも同じ値になるようにする。旧Custom値を使った否定系を追加する。
- 追加Roleの付与・解除、両Role併有、Viewer拒否、Project越境、解除直後のBrowser／Runner認可について専用`awop_test`の永続化Integration Testを追加する。Workerの環境Profileは`none`のままでよい。DB Testの実行はCoordinatorが受入前に担当する。
- 付与済みのMemberをViewerへ変更した場合に追加Roleが再び有効にならないよう、降格・再昇格時の扱いを要件に合わせて固定し、Testで確認する。

## Coordinator Review（attempt 3）

Reportを回収し、専用ローカル`awop_test`をMigration 54までResetして対象DB Integration Testを実行した。2件ともProject作成時に`PROJECT_REPOSITORY_INVARIANT_VIOLATION`で失敗し、追加Role・固定権限の検証には到達していない。`tests/integration/awop-02-03-role-permission/fixtures.ts`の`projectRepository()`はMap Audit Portを渡しておらず、実Prisma TransactionのProject作成Invariantに反する。Workerは既存のProject作成Fixtureを安全に整合させる。Coordinatorが専用DBで対象2件をSkipなしで再実行する。DB接続情報はReport・Commitに含めない。

## Coordinator Review（attempt 4）

Reportを回収し、Migration 54適用済みの専用`awop_test`で対象DB Integration Testを再実行した。Project作成は通ったが、2件とも`runtime.route.createRolePermissionRoute is not a function`で失敗した。Fixtureは`src/app/api/projects/[projectId]/roles/route.ts`を読み込む一方、公開関数は`route-implementation.ts`にある。さらに終了HookはProjectの`map_roots_project_id_fkey`で失敗し、作成したMap Rootを削除していない。WorkerはFixtureのRoute読込とProject所有Rowの安全なCleanupを現行実装に合わせ、既存Role DB Testにも影響がないことを確認する。Coordinatorが専用DBをResetして対象2件をSkipなしで再実行する。

## Coordinator Review（attempt 5）

Reportを回収し、専用`awop_test`をResetして対象DB Integration Testを再実行した。2件ともSkipなしで成功し、Project Cleanupも成功した。実装は継続するが、attempt 2で要求した永続化Gateのうち、Runner経路での追加Role付与・解除直後の認可と、Viewerへの追加Role付与拒否がDB Testでは未確認である。既存Unit TestはRunnerの模擬Portを使うため、永続化Rowとの接続を検証できない。Workerは既存の認証済みRunner Principal境界を保ち、専用DBでRunner認可の付与・解除・Project越境、Viewerへの付与拒否を検証できる対象Testを追加する。Coordinatorが専用DBを再実行する。WorkerのDB環境Profileは`none`のままでよい。

## Coordinator Review（attempt 6）

Reportを回収した。Migration 54を適用した専用`awop_test`で対象DB Integration TestをSkipなしで実行し、既存2件は成功、追加されたRunner永続化認可Testは`fixtureRepositories is not defined`で失敗した。WorkerはTest内のFixture参照を修正し、Runner追加Roleの付与・解除、Viewer付与拒否、Project越境の断定を保持する。対象DB GateはCoordinatorが再実行する。Ticketは`IN_PROGRESS`を維持する。

## Coordinator Review（attempt 7）

Reportを回収し、Migration 54を適用した専用`awop_test`で対象DB Integration TestをSkipなしで再実行した。既存2件は成功したが、追加Runner Testの`repositoryRunnerBinding.create()`は`status: "ACTIVE"`を指定し、DB制約`repository_runner_bindings_status_check`（`ALLOWED`／`REVOKED`）で失敗した。Workerは現行のRepository Runner Binding状態にFixtureを合わせ、Runner認可の付与・解除、Viewer付与拒否、Project越境の断定を維持する。Coordinatorが対象DB Gateを再実行する。Ticketは`IN_PROGRESS`を維持する。

## Coordinator Review（attempt 8）

Reportを回収し、専用`awop_test`をResetして対象DB Integration TestをSkipなしで再実行した。既存2件は成功し、追加Runner TestはBinding作成を通過したが、付与前のMember `TASK_EXECUTE`認可（Testの初期断定、436行目）が期待`ALLOWED`に対して`DENIED`で失敗した。WorkerはRunner Principal／Session、Membership、Repository Runner Binding、固定Role Permission、Project Scopeのどの段で拒否されるかを切り分け、Fixture不足なら修正し、実装の不具合なら認可境界を保って修正する。期待値だけを`DENIED`へ変更しない。追加Roleの付与・解除、Viewer付与拒否、Project越境の断定を維持し、CoordinatorがDB Gateを再実行する。Ticketは`IN_PROGRESS`を維持する。

## Coordinator Review（attempt 9）

Reportを回収し、Migration 54適用済みの専用`awop_test`でC1対象DB Integration Testが3/3成功、0 skipであることを確認した。既存Role DB Integrationの4ファイルを追加で実行したところ8件中7件成功、`scope-and-admin-safety.test.ts`の越境Mutation Testだけ失敗した。Testは廃止した`kind: "permission"`をProject越境操作に使い、期待403に対しAPIは入力無効の400を返している（63行目）。現在サポートするMutationで越境拒否403と無副作用を検証するようTestを更新し、旧Permission編集が利用できないことは既存の別Testで保つ。固定Role初期値に関する後続断定も現行要件と一致させる。Coordinatorが既存4ファイルとC1対象3件を専用DBで再確認する。Ticketは`IN_PROGRESS`を維持する。

## Coordinator Review（attempt 10）

Reportを回収し、専用`awop_test`をMigration 54までResetして既存Roleの4ファイルとC1対象の1ファイルを連続実行した。合計11件成功、0失敗、0 skip。固定権限、追加Roleの併有・解除・Viewer拒否、Browser／Runner認可、Project越境、旧Permission編集の拒否を確認した。`git diff --check`とWorker報告の型検査・Unit・Lintも成功している。WorkerはC1の変更全体を最終確認して成果をCommitし、completed ReportにCommit・対象Path・検証Evidenceを記載する。新たな欠陥がなければ実装変更は不要。Coordinatorはcompleted Reportと最終差分を確認して受入を判断する。
