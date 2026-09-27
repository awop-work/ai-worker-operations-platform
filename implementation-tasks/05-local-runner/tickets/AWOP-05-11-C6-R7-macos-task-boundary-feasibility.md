# AWOP-05-11-C6-R7: macOS Task OS境界の実行可能性検証

- 状態：DONE
- 優先度：P0
- 見積もり：5人日
- 親チケット：AWOP-05-11
- Execution Repository：`awop-runner`
- 対応要件：[05 Local Runner](../../../requirements/05-local-runner.md) 節8.7
- 対応AC：AC-08、AC-21、20.1共通安全確認
- 依存：AWOP-05-08-I1-R2、AWOP-05-10-F9、AWOP-05-11-C2、C5。C6 attempt-36の`os-boundary-unavailable`を入力とする
- Environment Profile：`none`。Developer IDによる局所署名と実macOS検証はCoordinatorが行う

## 目的

現行のmacOSと署名条件で、Runnerの固定された合成Repository CommandをOS強制境界内で起動できる方式があるかを実測し、ADR 0003の採用可否を判断するための安全なEvidenceを得る。

## Write Scope

- `tests/fixtures/awop-05-11-c6-macos-task-boundary/`（新規）
- `tests/integration/awop-05-11-c6-macos-task-boundary.test.ts`（新規）

既存F9 Fixtureは読み取り参照に限る。Runner製品Source、Native Host、配布Script、既存C6 Test、Protocol、Control Plane、署名済みArtifact、Ticket状態を変更しない。追加Pathまたは製品契約の変更が必要なら、編集前に原因と最小Scopeを`partial` Reportで返す。

## 対象

- [x] F9で実測済みのApp Sandbox Host／child継承を参照し、固定の合成RepositoryとTask用Worktreeだけを使う署名可能な試験Hostを作る
- [x] 固定の短いRepository CommandをTask用Worktree内で起動し、Worktree外File、合成Credential、許可外egressのOS拒否とchild／grandchildへの継承を個別に観測する
- [x] 許可したWorktree内の読み取りと、拒否する外側の読み取りを両方確認する。不可分な境界は`NOT_MEASURED`または`RELEASE_BLOCKER`として分類する
- [x] 固定Commandの停止、資源制限、およびRunnerの`TaskExecutionOsBoundary`契約へ接続できるかを、既存契約と実測から評価する。未実装のCapabilityを`AVAILABLE`と宣言しない
- [x] 署名、entitlement、実行、cleanupの固定分類だけをEvidenceへ残し、採用候補と不足する境界を特定する

## 対象外

- Production RunnerのOS隔離方式採用、Task受領の有効化、`boundaryOptions`への仮Capability注入
- 実Credential、利用者のGit／SSH設定、外部Network、Appleへの送信、notarization、公開配布
- 任意Command入力、汎用Sandbox製品、未証明のOS egress許可先、Test期待値の緩和

## 受け入れ条件

- [x] 署名済み実macOS環境で固定合成Taskの許可操作と拒否操作を区別し、File／Credential／egress／子孫継承の各結果を個別に記録する
- [x] 起動・隔離・継承・停止・cleanupのいずれかが未確認なら総合成功にせず、原因を固定codeで報告する
- [x] 現行`TaskExecutionOsBoundary`と他の必須Host capabilityへの接続可否、必要な最小実装Scope、未解決の採用Decisionを明記する
- [x] 合成Fixture以外に触れず、秘密値、Raw Log、ローカル絶対Pathを外部向けEvidenceへ含めない

## 検証

- [x] Runner Typecheckと対象Fixtureの局所Test・Swift Build・署名構造Check
- [x] Coordinatorが既存の承認済み局所署名手順で実macOS Probeを実行し、固定分類とcleanupを確認する
- [x] 対象差分、参照、`git diff --check`を確認する

## READY Gate（2026-09-24）

C6 attempt-36ではFixtureのRoot正規化後、同じ局所署名済みRunnerの実TLS Gateが`os-boundary-unavailable`で安全停止した。Runnerのinstalled serviceは既定の空`boundaryOptions`を使う。ADR 0003は現MacでOS隔離を採用せずTaskを`DISABLED`に保つ決定であり、F9はDeveloper ID署名済みの固定ProbeでCredential 4境界とchild継承を実測済みだが、任意Taskの実行能力ではない。利用者は実機Evidenceを見て採用可否を再評価する意図を確認した。本Ticketは採用前の試験専用作業であり、製品Runnerを有効化しない。既存の実Mac・署名手順とFixture範囲だけを使い、外部送信やCredential操作を行わない。C6／R5の製品SourceおよびC6 TestとWrite Scopeは重複しない。

## attempt-01 回収と Coordinator 実機確認（2026-09-24）

Worker Report は`partial`。新規Fixtureと対象Integration Testの差分はWrite Scope内で、Typecheck、Test Build、局所5件、Swift Build、Shell構文、Entitlement構文、差分Checkが成功した。`_collect AWOP-05-11-C6-R7`を実行した。

Coordinator は Developer ID Application Identity をKeychainから取得し、対象の署名済み実機Probeだけを実行した。署名とEntitlement構造は`PASS`だが、Host結果が得られず`HOST_RESULT_NOT_MEASURED`、実Taskの実行・File／Credential／egress／子孫継承・停止はすべて`NOT_MEASURED`だった。`cleanup=RELEASE_BLOCKER`で、合成Fixtureの一時Build Rootが残った。固定名でのProcess確認では当該Host／Taskの残留はなかった。二度目も同じ固定分類を返したため、実機Probeの再実行を止めた。原因と結果取得／安全なcleanupの修正を同じTicketで要求する。製品Runnerは`DISABLED`、`TaskExecutionOsBoundary`は`UNAVAILABLE`のまま、採用判断は未実施。

### 切り分け方針

実機実行は修正を一つずつ試す用途に使わない。現Evidenceで確認できたのはSwift Build、Developer ID署名、Entitlement構造、`open`終了code 0までである。未確認の境界はHost entry、固定引数のparse、App Sandbox内の保存先取得、合成Git／Worktree作成、Task spawn、観測値記録、Host結果の書込み、Coordinatorの結果回収である。F9の実測済みHostは署名済み実行体を直接起動して固定結果を標準出力から取得しており、R7の`open`とContainer結果Fileを使う経路との差分も比較する。次の実機実行前に、上記境界を一度に識別できる固定codeの診断と安全なcleanup経路をFixtureに用意する。原因を特定した後だけ最小修正を行い、局所Test後に対象実機Gateを一度実行する。同じSnapshotの全体Suiteは繰り返さない。

## attempt-02 回収と対象実機Gate（2026-09-25）

Worker Report は`partial`で、早期Host失敗Resultの受理、欠落／読取失敗／JSON不正／Schema不正の固定分類、LaunchServices `-psn_`を許容する引数parserと局所回帰を追加した。対象7 Test、Typecheck、Swift Build、Shell／Entitlement構文、差分Checkは成功。前回残した合成一時Build Root 2件は、Process不在・所有者・内容・modeを確認後に削除済み。`_collect AWOP-05-11-C6-R7`を実行した。

Coordinatorは変更後のDeveloper ID署名済み対象Probeを一回だけ実行した。`signing=PASS`、`entitlements=PASS`、Host結果の取得と`cleanup=PASS`を確認。Hostの固定codeは`HOST_ARGUMENTS_INVALID`で、Taskは開始されず、File／Credential／egress／子孫継承／停止は`NOT_MEASURED`。合成一時Build Rootは残っていない。`-psn_`単独が原因だったとは証明されていない。次attemptでは引数値やPathを残さず、固定オプションの個数・位置と許容するLaunchServices metadataの形を一回で識別できる安全な診断を先に用意し、F9の直接起動経路との差を評価する。起動経路を確定してからのみ次の対象実機Gateを行う。製品Runnerは`DISABLED`、`TaskExecutionOsBoundary`は`UNAVAILABLE`、採用判断は未実施。

## attempt-03 回収・原因特定（2026-09-25）

Worker Report は`partial`。F9の実測済み経路に合わせて署名済みHost実行体を直接起動し、固定JSONを標準出力から取得するFixture差分と、起動・引数・Container・Git／Worktree・Task spawnの段階分類を追加した。対象7 Test、Typecheck、Swift Build、Shell／Entitlement構文、差分Checkが成功。`_collect AWOP-05-11-C6-R7`を実行した。

Coordinatorの変更後対象実機Probeは`signing=PASS`、`entitlements=PASS`、`cleanup=PASS`。Hostは起動し、引数個数と固定flag位置は`EXPECTED`、LaunchServices metadataは`ABSENT`だが、`argumentParse=FAILED`、`HOST_ARGUMENTS_INVALID`でTask未開始。合成Directoryを使った独立した局所Swift診断で、Hostと同じ`standardizedFileURL`処理後の親Directoryの名前、二つの固定ファイル名、同一親の判定は全て真、一方`/private/tmp/awop-c6-r7-probe-`の固定prefix判定だけが偽と確認した。従って原因は実在Pathの正規化と字面のprefix比較の不一致であり、推測でflagを許容追加する必要はない。次attemptはこのPath照合だけを安全に修正し、実在する合成Directoryで赤→緑の局所回帰を先に確認する。製品Runnerは`DISABLED`、`TaskExecutionOsBoundary`は`UNAVAILABLE`、採用判断は未実施。

## attempt-04 回収と対象実機Gate（2026-09-25）

Worker Report は`partial`。Path照合を正規化し、実在する合成Directoryでの修正前失敗・修正後成功と許可外Root拒否を局所回帰で確認した。対象7 Test、Typecheck、Swift Build、Shell／Entitlement構文、差分Checkが成功。`_collect AWOP-05-11-C6-R7`を実行した。

Coordinatorは変更後のDeveloper ID署名済み対象Probeを一回だけ実行した。署名・Entitlement・引数解析・Container Directory取得／作成・結果取得・cleanupは成功し、`gitRepository=FAILED`、`SYNTHETIC_REPOSITORY_SETUP_FAILED`でTask未開始。Gitの初期化、設定、add、commitのどの操作で停止したかは現分類では不明。次attemptはGit各操作とProcess起動／終了の固定分類、さらに後続のWorktree・Task spawn・観測・停止・cleanupの区切りを確認し、同じ失敗を全体Gateで繰り返さない。合成Build Rootは残っていない。製品Runnerは`DISABLED`、`TaskExecutionOsBoundary`は`UNAVAILABLE`、採用判断は未実施。

## attempt-05 回収と構成見直し（2026-09-25）

Worker Report は`partial`。Git各操作のProcess起動／非0終了、Worktree・Task観測・停止・Process Group消滅とcleanupを個別の固定分類へ分けた。対象7 Test、Typecheck、Swift Build、差分Checkは成功。`_collect AWOP-05-11-C6-R7`を実行した。

Coordinatorの署名済み対象実機Probeは一回で`gitInit=EXITED_NONZERO`、`gitRepository=FAILED`と特定した。`git init` Process自体は起動し、後続Git・Taskは未実行。署名・Entitlement・引数・Container作成・Host結果回収、Container／Build Root／loopback cleanupは`PASS`。同じ固定`git init`をSandbox外の合成Directoryで局所再現すると終了0で`.git`が作成された。失敗は署名済みSandbox Host内のGit初期化に限定されるが、具体的なOS拒否・Git内部Errorはまだ未分類であり推測でSandboxを緩めない。

要件8.7はTaskの変更をTask用Worktreeへ限定し、Git認証を使う操作をTask外のRunner機能とする。OS境界の実行可能性を測る本Fixtureでは、合成Repository／Worktreeの準備をRunner側の事前処理に相当するSandbox外の固定Driverへ移し、署名済みHostには既に用意された合成Worktree内の固定Taskだけを起動させる構成が妥当かをWorkerが検討する。事前処理の可否・Owner・cleanupを固定分類で確認し、Host／Taskに追加のFile／Network権限を与えず、Sandbox内Git初期化失敗を別の実測事実として保持する。変更がTicketの試験専用Write Scopeで安全に成立しない場合は`partial`で理由を返す。製品Runnerは`DISABLED`、`TaskExecutionOsBoundary`は`UNAVAILABLE`、採用判断は未実施。

## attempt-06 回収と実機境界結果（2026-09-25）

Worker Report は`partial`。固定DriverがUUID専用の合成Repository／WorktreeをTask前に準備し、署名済みHostは一回限りのmarkerとWorktreeを確認してから固定Taskを起動するFixtureへ変更した。Host／TaskのEntitlementは変更せず、停止が未確認ならFixtureを削除しない。対象9 Test、Typecheck、Swift Build、差分Checkは成功。`_collect AWOP-05-11-C6-R7`を実行した。

CoordinatorのDeveloper ID署名済み対象実機Probeは一回で`FIXED_PROBE_COMPLETED`を返した。Driverの合成Git準備・Worktree作成／除去、Host起動／終了、Task Process Group停止と消滅、Build Root／Container Run Root／loopback cleanupは全て`PASS`。固定TaskのWorktree内読み取りはroot／child／grandchildで`PASS`、Container外File・合成Credential File・loopback egressは三層とも`DENIED`。しかし三層とも**Task Worktree外にある同じContainer内の合成Repositoryを読み取れた**ため、`fileBoundary=RELEASE_BLOCKER`、`inheritance=RELEASE_BLOCKER`、固定reasonは`REPOSITORY_OUTSIDE_WORKTREE_READ_ALLOWED`。System Credential store 4種とResource Limit適用はこのFixtureでは`NOT_MEASURED`。`TaskExecutionOsBoundary=UNAVAILABLE`、Production Runner=`DISABLED`を維持した。

この実測により、現行の単一App Sandbox ContainerをそのままTaskのFile隔離に使う方式は、要件8.7のTask用Worktree限定を満たさず採用できない。次の受入では、Workerにこの否定Evidenceと現行契約の差分、より狭いTask単位のOS File境界、Credential store／Resource／許可先egress等の未実測項目を最小実装Scopeとして整理させる。検証済み同Snapshotの実機Probeを繰り返さない。ADR 0003の現Macでの非採用・安全停止決定は継続する。

## Coordinator受入判定（2026-09-25）

attempt-07の`completed` Reportを回収し、実差分が試験専用Write Scope内の5 Fixture Fileと対象Integration Testだけであることを確認した。attempt-06の局所Typecheck、対象9 Test、Swift Build、構文・差分Checkに後続Code変更はない。同一SnapshotのDeveloper ID署名済み実機Probeで固定Task、三層のFile／合成Credential／egress、Process Group停止、Fixture cleanupを確認した。実機でのWorktree外Repository読取は三層とも`RELEASE_BLOCKER`であり、Probe完了を境界成立と扱わない。System Credential store 4種、Resource Limit、loopback以外の許可先egress、製品Runnerの`TaskExecutionOsBoundary`実装は本Ticketでは未成立である。

現行App Sandbox Container方式はTask単位のFile隔離に採用しない。必要な最小追加Scopeは、Worktree以外の同Container内FileをOSで拒否し子孫へ継承させるTask単位の境界、System Credential storeとResource Limitの実証、許可先egressを含むProduction Capability接続である。方式の再評価を希望する利用者の意図は確認済みだが、未成立の方式を採用する承認はなく、ADR 0003の現Macでの非採用とRunner `DISABLED`を維持する。R7は安全性を証明するTicketではなく、実行可能性の否定結果を受け入れる試験Ticketとして完了する。
