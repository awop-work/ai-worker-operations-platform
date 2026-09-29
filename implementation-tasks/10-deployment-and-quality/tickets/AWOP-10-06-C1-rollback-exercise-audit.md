# AWOP-10-06-C1: Rollback演習・Health Check・Audit

- 状態：DONE
- 優先度：P0
- 見積もり：4人日
- 対応要件：[11](../../../requirements/11-release-plan.md) 19.5
- 対応AC：Release Readiness
- 親チケット：AWOP-10-06
- 依存：AWOP-10-06-C0

## 目的

Application起動失敗／Migration途中失敗から直前Releaseへ戻し、Health Check、Schema整合、Auditを確認する。

## Coordinator開始確認（2026-09-29）

依存AWOP-10-06-C0を受け入れた。現行Deployは非互換Migrationを拒否し、C0の判断Runbookは停止継続・Application Rollback・Forward修正・Backup Restoreを分離している。今回のWorkerは既存のStaging Deploy／Release検査／Audit境界を読み、まずローカルの失敗注入で直前Releaseへの復旧、Health・Schema照合、原因と結果の追跡に必要な最小変更と回帰Testを作る。現行Branchと最新`main`のDeploy差分を確認し、未Commitの別Ticket変更を上書きしない。実StagingへのDeploy、Rollback、Migration、DB Restore、GitHub操作は行わず、実環境演習に必要な対象・停止条件・後片付けをReportする。

## Write Scope

- `deployment/staging/`のRollback／復旧に必要な既存Script・文書
- `scripts/deployment/`のRollback回帰Test／試験用Fixture
- `docs/dev/rollback-recovery-decision.md`

この範囲を超える必要があれば、変更前にPathと理由をCoordinatorへ返す。

## Coordinator回収と次の割当（2026-09-29、attempt 1）

WorkerはHealth失敗と部分Migration失敗のローカル異常注入Testを追加し、ReportとTest差分を確認して`_collect`した。`npm run test:deployment`は32件成功、`git diff --check`も成功。部分Migration失敗ではApplication切替前に停止し、適用状態を不明として失敗記録を残す。一方、起動・Health失敗では旧Release IDと失敗記録だけを残し、不健全なReleaseへの切替を戻す処理がない。Rollback後のHealth・Schema照合とAudit、実Staging演習は未実施のため`IN_PROGRESS`を維持する。

次のWorkerは現行DeployのApplication切替・失敗CleanupとC0判断契約を照合し、**直前の検証済みRelease**と現Schemaの互換性が確認できる場合だけ、起動・Health失敗からApplicationを戻す最小処理を既存`deployment/staging/`に追加する。互換性不明・Migration状態不明なら自動Rollbackせず停止継続し、失敗原因と復旧結果を安全な記録へ残す。ローカル失敗注入で復旧後Health・Schema照合、旧Releaseが使えない否定系を確認する。DB Restoreや逆Migrationは実行しない。成功済み全体Testを同じSnapshotで繰り返さず、変更に関係する局所Testと必要な統合確認だけを行う。実Staging、GitHub、製品DBには接続しない。

## Coordinator回収（2026-09-29、attempt 2）

Workerは直前Releaseの成功記録と現Schema互換性を確認できる起動・Health失敗時にだけApplication symlinkを戻し、復旧後のlocal／public HealthとSchema statusを照合する処理を追加した。互換性またはMigration適用状態が不明ならServiceを停止して自動Rollbackを行わず、原因と復旧結果をattempt記録へ残す。ReportとDeploy Script・Test・文書の差分を確認して`_collect`した。`bash -n`、局所異常注入7件、`npm run test:deployment` 37件、`git diff --check`は成功。実Stagingでの起動失敗・Migration失敗演習、実Releaseの復旧後照合は未実施であり、C1と親は`IN_PROGRESS`を維持する。

## 最新mainへの復元（2026-09-29）

Coordinatorは全WorkerのIDLEを確認して仕様Repositoryを最新`main`へ切り替え、未CommitのTicket成果をStashから復元した。`deployment/staging/remote-deploy.sh`と`scripts/deployment/clean-deploy.test.ts`に、最新`main`のDeploy変更と今回のRollback修正が重なる競合がある。どちらの変更も失わず、現行`main`のMigration・停止・Release記録境界を保ってC1の復旧処理を統合し、局所異常注入とDeployment検証で確認する。競合解消と新しいSnapshotの検証前にC1を受け入れない。

Worker Hostは未解決IndexではDispatchを拒否したため、Coordinatorは競合した2ファイルを最新`main`版に戻してIndex競合だけ解消した。C1のWorker版はローカルStash Commit `fd3d816d9e058fa92de3687146fd5ed77e38ef2d` の同Pathに保持されている。次のWorkerは両版を比較し、`main`の新しいDeploy契約を残したままC1のRollback処理と局所Testを統合する。他の復元済みTicket差分は保持する。

## Coordinator回収（2026-09-29、attempt 3）

Workerは最新`main`のRelease ID、Artifact digest、Preflight、Migration前停止の契約を保持し、検証済みの直前Releaseと現Schemaの互換性を確認できる場合に限るApplication Rollbackを統合した。復旧後はlocal／public HealthとSchemaを照合し、原因と結果をattempt記録へ残す。ReportとDeploy Script・Test差分を確認して`_collect`した。`bash -n`、`npm run test:deployment`（47件成功、失敗・skipなし）、`npm run check:deployment`、`git diff --check`は成功。実Stagingでの起動失敗・Migration失敗演習と実Releaseの復旧確認は未実施のため、C1と親は`IN_PROGRESS`を維持する。

## 実Stagingの読み取り事前確認（2026-09-29）

運用者の目的別許可を受け、試験専用VPSのControl Plane Release記録、Service、loopback Healthだけを確認した。現行`control-plane-826c29822af8-796c0b859fc40520`と直前`control-plane-826c29822af8-f297c9ddac61eb36`にはそれぞれ成功記録があり、現行記録は直前Release IDを参照している。現行記録のMigration前後statusは`up-to-date`、適用Migrationは`none`。直前記録のMigration後statusは`up-to-date`。Control Plane Serviceは`active`、loopback `/api/health`は200だった。一般SSH権限では記録Directoryを読めなかったため、`sudo -n`で許可済みの項目だけ抽出し、秘密値・Raw Log・DB Dataを表示していない。この確認はDeploy記録の状態であり、現DBに対する直前Releaseの実Migration互換検査やRollback演習の証拠ではない。

## 次のWorker割当

現行と直前の成功Release記録がある前提で、最新`main`を基準に隔離した親Ticket BranchのDeploy ScriptとWorkflowを照合し、**実Stagingで1回だけ実施する**起動失敗・Migration失敗の演習手順を具体化する。失敗注入前の互換確認、対象Release／Artifact、操作順、予想される停止時間、Auditの確認項目、成功・失敗時の復旧と後片付けを示す。実環境で実現できない注入方法は推測で実行せず、必要な追加条件をReportする。WorkerはGitHub、VPS、製品DB、Credentialに接続せず、成功済み47件のDeployment Testを同じSnapshotで繰り返さない。必要な局所変更と検証だけ行う。Coordinatorは実施計画と差分を確認してから外部操作の目的別許可を得る。

## Coordinator回収と演習範囲の整理（2026-09-29、attempt 4）

WorkerはStagingの起動・Migration障害をそれぞれ実環境に注入する計画を`deployment/staging/README.md`へ追加し、`git diff --check`に成功した。Reportと追加Sectionを確認して`_collect`した。現行Workflowに故障注入の入口がなく、共有Staging DBへの部分Migration失敗は安全に戻せないため、実行はしていない。別の故障注入機能や使い捨てDBをこのTicketの受入条件として新設しない。Ticketが要求する起動失敗・Migration途中失敗は成功済みの局所異常注入Testで再現し、実Stagingでは既存の成功Release間を実際に往復してHealth・Schema・状態・復旧記録を照合する。両ReleaseのPrisma Schema／Migration木76ファイルは同一Digestだったが、現DBへのMigration statusは操作直前に別途確認する。

次のWorkerはREADMEに追加した未実施の故障注入計画を、上記の**一度の実Release往復**と既存局所異常注入Testに対応する最小手順へ修正する。現行／直前Releaseの事前Gate、Secretを出さないSchema確認、切替・復旧・Audit項目、失敗時の停止条件を残す。新しいDeploy入力、Test Hook、Migration／DB Restore手順は作らない。GitHub、VPS、製品DBには接続せず、成功済み47件Testは反復しない。

## 運用者からの訂正（2026-09-29）

C1の新しいRollback処理はまだStagingへ配置されていない。既存Release間の手動往復だけでは今回の実装を検証できないため、提案した切替は実施しない。上記の「実Release往復」だけをC1受入Evidenceとする方針を撤回する。attempt 5は訂正前に割当済みであり、Report回収後に新処理の配置経路、実装を通る検証方法、復旧条件を改めて確認する。実Stagingの変更には対象・操作・影響を示した別の明示許可を得る。

## Coordinator回収と次の割当（2026-09-29、attempt 5）

Workerは旧方針に従い、既存source commitを2回再Build・Deployする往復手順をREADMEへ記載した。Reportと差分を確認して`_collect`したが、この方法は未配置のC1処理の失敗経路を通らず、実Rollbackの受入Evidenceにならない。したがって実施せず、READMEの往復手順も撤回する。次のWorkerはREADMEを実際の検証境界に直す。既存の局所異常注入Testは起動／Health失敗時の自動Rollback、Migration失敗時の停止継続、復旧Health・Schema・Auditを検証する。実Stagingについては、まず新しいDeploy Scriptを配置して通常Deployの成功経路を確認する順番と、失敗経路を実機で確認するには事前に故障注入方法・停止時間・復旧策を別途確定する必要があることを短く記載する。既存Releaseの手動切替やsource commit往復をC1受入と表現しない。今回のWorkerは外部接続、Staging操作、新しいFault Hook実装を行わない。成功済みTestを同じSnapshotで繰り返さない。

## Coordinator回収とPR（2026-09-29、attempt 6）

WorkerはREADMEの無効な往復手順を撤回し、局所異常注入Test、通常Staging Deploy、実機の失敗経路検証を区別した。Reportと差分を確認して`_collect`した。親専用BranchにはC0/C1の実装、Ticket、Summaryだけを含め、一時Tooling差分を除いた。`npm run test:deployment`は47件成功・失敗／skipなし、`npm run check:deployment`と`git diff --check`も成功。運用者の許可を受け、Commit `8310e5de8360870b09c9625172da43f88b931319`で[通常PR #212](https://github.com/awop-work/ai-worker-operations-platform/pull/212)を`main`へ作成した。PRはDraftではなく競合なし、GitHub Actionsのvalidateとplanは成功し、pull_requestのbuildは設計どおりskipされた。運用者の今回の許可はPR作成までであり、Staging Deploy・失敗注入・手動切替は実施していない。C1と親は`IN_PROGRESS`を維持する。

## マージ後の通常Staging Deploy（2026-09-29）

PR #212の`main` Mergeを確認した。運用者が対象・影響を指定して許可したControl Planeだけの通常Deployを、固定Source Commit `826c29822af8426c4cb3954571fe8f37ce43d89d`で[GitHub Actions Run #36522203009](https://github.com/awop-work/ai-worker-operations-platform/actions/runs/36522203009)から1回実行した。中央Workflowのvalidate、plan、build／deployは全て成功。Stagingの新Releaseは`control-plane-826c29822af8-206b371d0ce053e9`、直前Releaseは`control-plane-826c29822af8-796c0b859fc40520`。Serviceは`active`、loopback `/api/health`は200。成功記録のMigration事前／事後Statusはともに`up-to-date`、今回の適用Migrationは0件、Rollbackは`not-attempted`／`not-required`。秘密値・Raw Log・DB内Dataは読んでいない。

新しいDeploy Scriptの正常経路は実Stagingで確認できた。起動／Health失敗から直前Releaseへ自動Rollbackする実機経路はまだ通していない。局所異常注入Test 47件と正常Deployだけをもってこの未実施経路を実機確認済みとは記録しない。安全な故障注入と復旧条件を具体化し、対象・停止時間・影響について別の明示許可を得てから一度実施する。C1と親は`IN_PROGRESS`を維持する。

## 受入範囲の決定（2026-09-29）

運用者は、まれな障害の実Staging注入を受入条件とせず、コードの正常動作を十分に検証できれば受入完了としてよいと決定した。先の実機注入待ちの記述は、この決定で置き換える。起動／Health失敗時の検証済み直前Releaseへの復旧、復旧後Health／Schema確認、互換性不明時の停止、Migration失敗時の切替前停止と不明状態の記録は、実Deploy Scriptを用いた局所異常注入Testで確認した。`npm run test:deployment`は47件成功、失敗・skipなし、`npm run check:deployment`も成功した。PR #212を反映した実Stagingの通常Deploy Run #36522203009は成功し、Service active、Health 200、Migration前後up-to-date、適用0件、成功Auditを確認した。実Stagingでの故障注入・自動Rollbackは未実施であり、その実機結果を主張しない。

attempt 7の実機注入計画Reportを回収後、運用者の受入範囲に沿ってattempt 8が既存Evidenceと全ACを照合し、製品変更なしで`completed`を報告した。Coordinatorも差分、局所Test結果、通常Deploy記録、未実施範囲を確認して`_collect`、`_accept`し、本Ticketを`DONE`にした。

## 対象

- [x] 起動失敗／Migration失敗を局所異常注入で再現する
- [x] Rollback後Health Checkを局所異常注入で確認する
- [x] ApplicationとSchema整合を局所異常注入で確認する
- [x] 原因と復旧結果をAuditへ残す

## 受け入れ条件

- [x] 検証済み直前Releaseへ手順どおり戻せることを局所異常注入で確認する
- [x] 古いApplicationと新Schema不整合を残さない
- [x] 復旧結果を追跡できる

## 検証

- [x] Rollback回帰Test
