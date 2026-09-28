# AWOP-10-02-C1: Migration Upgradeと途中失敗試験

- 状態：DONE
- 優先度：P0
- 見積もり：4人日
- 対応要件：[10](../../../requirements/10-deployment-and-quality.md) 17.2、[11](../../../requirements/11-release-plan.md) 19.5
- 対応AC：Release Readiness
- 親チケット：AWOP-10-02
- 依存：AWOP-10-02-C0

## 目的

一つ前のReleaseからのMigration Upgradeと途中失敗を再現し、安全に公開停止できることを確認する。

## 対象

- [x] Upgrade Migration Testを実施する
- [x] Migration途中失敗を再現する
- [x] Health Check失敗と設定不足を検証する

## 受け入れ条件

- [x] Migration失敗時に公開を継続しない
- [x] 適用済みMigrationをReleaseへ追跡できる
- [x] 途中失敗を成功扱いしない

## 検証

- [x] Upgrade／Failure Test

## Coordinator割当（2026-09-29）

依存AWOP-10-02-C0は、mainのStaging Run `36484266367`で旧Control Plane Releaseから新Releaseへの9件の前進Migration、公開Health、成功記録を確認してDONE。C1はこの固定済みDeploy契約の失敗経路とApplication互換期間を検証する。既存の`deployment/staging/`と`scripts/deployment/`のFixtureを起点に、直前ReleaseからのUpgrade、Migration失敗、設定不足、起動またはHealth失敗、途中失敗の記録と公開切替の安全停止を、それぞれ根拠のある否定Caseで確認する。Migration適用後の失敗でDBだけが前進した場合も成功・自動Rollbackと記録せず、Release記録から旧Applicationとの互換性判断に必要な情報を追えるようにする。実Stagingの成功を失敗注入の証拠として読み替えない。

実行Repositoryは`spec`。Write Scopeは`deployment/staging/`、`scripts/deployment/`、必要な`tsconfig.deployment-tests.json`と`package.json`に限る。既存の汚れた作業TreeとPR #209、mainの#210／#211契約を確認し、他Ticketの差分を上書きしない。必要な追加Pathは変更前にReportへ返す。WorkerはGitHub、Staging VPS、Credential、製品DBへ接続しない。使い捨てローカルDBの非Skip検証が必要な場合は、安全な入口と対象を整えてCoordinatorへ返す。局所Test、`check:deployment`、Shell構文、`git diff --check`を行い、検証できた範囲と未確認の範囲を区別する。

Coordinatorは上記のDeploy対象8ファイルを`origin/main`と同内容で作業Treeに展開した。これらの既存差分はC1の成果ではない。Workerは`git diff origin/main -- <対象Path>`でC1固有の差分を識別し、対象外の未コミット変更を扱わない。

## Write Scope

- `deployment/staging/`
- `scripts/deployment/`
- `tsconfig.deployment-tests.json`
- `package.json`

## Coordinator回収と次の割当（2026-09-29、attempt 1）

WorkerはMigration適用失敗時に公開切替・再起動・Health・成功記録へ進まず、部分状態を`unknown`として残すFixtureを追加し、`partial`で報告した。Coordinatorが差分を確認して`_collect`した。局所Deploy Testは32件成功・失敗0・Skip 0、設定検査、Shell構文、差分検査も成功。Coordinatorは専用の空ローカルPostgreSQL DBでStagingと同じ旧Commit `372812c43da5d886f453c1e7d065cc2fccbe1742`から対象Commit `826c29822af8426c4cb3954571fe8f37ce43d89d`を非Skip検証した。旧51件、新60件、追加9件で旧SQLとMigration lockは不変・順序維持。対象のClean適用／status、旧Release適用／status、旧から対象への前進／statusはすべて成功した。終了時にpublic Table 0件を独立確認し、試験専用DBを削除した。実Staging Run `36484266367`の成功記録も同じ9件の前進MigrationとHealth成功を示す。

残る受入確認は、親Ticketが求めるMigration前後のApplication互換期間について、現行Release記録の`verification.status=unverified`と`priorAndTargetReleaseCompatible=null`をどう検証・記録するかである。次のWorkerは固定された旧／対象Sourceと既存Deploy契約を読み取り、旧Applicationが新Schema上で動く期間を確認できる最小の局所検証と、成功・未検証・失敗を偽らないRelease記録を既存Write Scope内で整える。実証不能な条件を`compatible=true`にしない。既存の失敗Fixtureを維持し、必要なTestを追加して`test:deployment`、`check:deployment`、Shell構文、差分検査を実行する。専用DBの再実行が必要なら具体的な対象とCleanupをCoordinatorへ返す。Workerは外部Service、Staging、製品DB、Credentialへ接続しない。

## Coordinator回収と次の割当（2026-09-29、attempt 2）

Workerは既存の失敗Fixtureを維持し、局所Deploy Test 32件・設定検査・Shell構文・差分検査の成功を再確認して`partial`で報告した。CoordinatorがReportと差分なしを確認して`_collect`した。旧ReleaseのPrismaモデルと作成処理には`runner_delegation_state`列がなく、対象のMigration 51は既存列に`PENDING`を既定値として追加する。宣言だけで旧Applicationと更新後Schemaの動作互換を証明できないため、Release記録の`verification.status=unverified`と`priorAndTargetReleaseCompatible=null`を維持した。

次のWorkerは、旧Commit `372812c43da5d886f453c1e7d065cc2fccbe1742`の実Application書込み／Dispatch経路を、対象Commit `826c29822af8426c4cb3954571fe8f37ce43d89d`のMigration後Schema上で試せる、専用loopback PostgreSQL向けの最小の検証入口を既存Write Scopeへ作る。特に`runner_delegation_state`の既定値と旧経路の読み書きを確認する。旧Sourceは隣接`../awop-control-plane`の固定Git Commitから読み取り、製品Checkoutは変更しない。DB接続前に専用DB名、loopback、明示opt-inを検査し、対象だけを初期化・終了時Cleanupする。未実証の他経路や期間全体を互換と断定しない。Workerは型・局所Testまで担当し、実DBの非Skip実行はCoordinatorへ返す。入口自体がこのScopeでは成立しない場合は、欠ける具体的な入力・Path・検証方法をReportへ返す。

## Coordinator回収と次の割当（2026-09-29、attempt 3）

Workerは固定旧Application Source・旧Prisma Client・対象Migration Schemaを使う専用loopback DBプローブを追加し、局所Deploy Test 35件・設定検査・Shell構文・差分検査に成功して`partial`で報告した。CoordinatorはScriptの接続先制限・一時Source・対象Test・Cleanupを確認して`_collect`した。新しい専用ローカルDBで非Skip実行すると、確認入力後に内部コマンドが失敗し、現在の安全なエラー表示ではどの段階か区別できない。独立DB照合では`awop_*`隔離Schema残存0件。旧Application互換性は未検証のまま。

次のWorkerは既存プローブの各内部Commandに秘密値やRaw出力を含まない段階名を付け、失敗した段階と終了Codeだけを報告できるようにする。Source Export、旧Prisma生成、TypeScript Compile、Alias変換、旧Application Testのどこで止まったかを特定するための狭い修正と局所Testを行い、出力抑止・専用DB Guard・Cleanupを維持する。Coordinatorが同じ専用DBで再実行し、段階が分かった後に必要な修正を判断する。互換性を未実証で肯定しない。

## Coordinator回収と次の割当（2026-09-29、attempt 4）

Workerは内部失敗に段階名と終了Codeを付け、局所Deploy Test 36件・設定検査・Shell構文・差分検査に成功した。CoordinatorがReportと差分を確認して`_collect`した。同じ専用loopback DBで診断付きプローブを一度再実行し、`rewrite compiled import aliases`段階がexit code 1で失敗すると特定した。旧Application TestとDB書込みには進んでいない。独立DB照合で隔離Schema残存0件。互換性は未検証のまま。

次のWorkerは、固定旧CommitのSourceを一時領域へ展開した構成とImport Alias変換Toolの入力契約を静的に照合し、この段階の失敗原因を特定して最小修正する。変換段階のみを局所検証できるなら実行し、DBプローブ全体をWorker側で繰り返さない。接続情報・Raw出力の抑止、専用DB Guard、Cleanupを維持する。Coordinatorは修正Diffを確認後に専用DBで非Skip確認を行う。互換性を未実証で肯定しない。

## Coordinator回収と次の割当（2026-09-29、attempt 5）

WorkerはAlias変換Toolの`repositoryRoot`を一時Applicationのrootへ明示し、変換工程単独・局所Deploy Test 36件・設定検査・Shell構文・差分検査に成功した。CoordinatorがReportと差分を確認して`_collect`した。専用loopback DBで旧Release ApplicationのAnalysis Binding書込みを非Skipで実行し、対象Migration後Schemaで1件成功・Skip 0件、未指定の`runner_delegation_state`が`PENDING`になることを確認した。独立DB照合で隔離Schema残存0件。これで旧Applicationの一つのDB書込みは検証済みだが、旧Release稼働中の新規Bindingを対象Releaseが再委譲しない保証は得られていない。

次のWorkerは固定旧／対象CommitのAnalysis Binding作成・Runner委譲・再開経路と、`remote-deploy.sh`のMigration前後の旧Service稼働順序を読み取り、上記`PENDING`行が対象Releaseで重複委譲され得るかを狭く検証する。`migrationCompatibility=expand-compatible`宣言だけで互換と扱わない。危険が成立する場合は現行Write Scope内で安全なDeploy順序と失敗時の公開停止を実現できる最小案と必要Testを示し、製品RepositoryのMigration変更が必要ならPath・理由をReportへ返す。互換期間とRelease記録には検証済み範囲・非互換範囲を正確に残し、根拠なく`priorAndTargetReleaseCompatible=true`へしない。Workerは外部Service、Staging、製品DBへ接続しない。

## Coordinator回収と受入照合（2026-09-29、attempt 6）

Workerは旧ReleaseがMigration後Schemaへ新規Bindingを書き込むと`PENDING`となり、対象Releaseの委譲対象になり得ることを確認した。前進Migrationがあり旧Releaseが存在する場合、旧Control Plane ServiceをMigration前に停止し、停止失敗ではMigrationを適用せず、Migration失敗後は停止を維持する変更を加えた。Release記録へ停止結果と、旧／新Application互換性は未検証である事実を残す。CoordinatorはReportと差分を確認して`_collect`した。Workerの局所Deploy Test 37件・設定検査・Shell構文・差分検査は成功。先行してCoordinatorが専用DBで旧→対象の前進9件、旧Application書込み1件を非Skip検証済み。Clean、設定不足、Health失敗、Migration失敗、停止失敗の否定Caseは局所Testで確認済み。これらはC1のUpgrade／Failure Testの受入Evidenceであり、実Stagingへの新手順の配置確認と旧Release停止直前の実行中要求は親Ticketの運用受入で追う。
