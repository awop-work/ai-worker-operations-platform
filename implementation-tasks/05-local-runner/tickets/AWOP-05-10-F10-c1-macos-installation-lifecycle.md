# AWOP-05-10-F10: C1実macOS Installation Lifecycle Harness

- 状態：DONE
- 優先度：P0
- 見積もり：2人日（C1追補）
- 対応要件：[05 Local Runner](../../../requirements/05-local-runner.md) 節8.1、8.2、8.7、[13 決定事項](../../../requirements/13-decisions.md) B-06
- 対応AC：AC-17、20.1共通安全確認
- 親チケット：AWOP-05-10
- 対象Ticket：AWOP-05-10-C1
- 依存：AWOP-05-04、AWOP-05-08、AWOP-05-10-F3、AWOP-05-10-F4-R1、AWOP-05-10-F6、B-06
- Group：AWOP-05-10-fixture
- Integration target：Runner Repositoryの`main`
- Group Branch：`coordination/awop-05-10-fixture`
- Base commit：`e8faf23710acacf6e4c8a3a81febcc97529bddd6`

## 目的

C1が要求するUser scope install、LaunchAgent起動、手動更新失敗時の旧Version／旧state保持、安全停止、uninstallの非削除境界を、承認済みApple Silicon／macOS 26.xで再現するtest-only Harnessを用意する。F4-R1の署名・notarization済みRunner配布物と既存のInstallation／LaunchAgent契約を変更せず再利用し、実OS作用は固定ラベルと専用一時領域だけに限定する。

## Write Scope

- `tests/fixtures/awop-05-10-c1-macos-installation/`（新規）
- `tests/integration/awop-05-10-c1-macos-installation.test.ts`（新規）
- `implementation-tasks/summaries/tickets/05-local-runner/AWOP-05-10-F10/`のうち担当Workerが本Ticket用に新規作成するSummaryだけ

既存のInstallation／LaunchAgent／配布Source、既存Test、製品設定、Package、Lockfile、配布物、C1 Runbook、正式Ticket、領域README、`EXECUTION_ORDER.md`は変更しない。追加Pathが必要な場合は実装を広げず、理由をpartial ReportでCoordinatorへ返す。

## 対象

- [x] 明示的test-only activationとCoordinator指定のF4-R1配布物だけを受け取り、任意Command、Label、HOME、環境値を外部入力に取らない固定Driverを用意する
- [x] 署名・notarization・checksum検証済み配布物を専用一時User homeのVersion付きDirectoryへinstallし、`current`の原子的切替と起動時`PAUSED`を確認する
- [x] 固定の一意なFixture labelと無害な待機用実行物でUser LaunchAgentを実登録し、`gui/<uid>`での起動を確認した後にbootout、plist、process、一時Fileを必ずcleanupする
- [x] migration失敗または新Version起動失敗で旧`current`、旧state、旧Versionを保持し、新Versionを残さず安全停止することを確認する
- [x] uninstallが対象FixtureのLaunchAgent、配布物、local state、固定Device Credential sentinelだけを除き、Repository、通常Worktree、Git／AI CLI Credential、他Runner相当のmarkerを保持することを確認する
- [x] 相対時間、固定状態、固定Reason CodeだけをEvidenceへ含め、秘密値、Credential値、環境値、Raw Log、Command全文、ローカル絶対Pathを含めない

## 対象外

- Production Runnerの有効化、Production Control Server、Terminal Pairing、外部Service、外部Network
- 利用者の実HOME、既存LaunchAgent、実Credential、Git／SSH設定、Repository、通常Worktreeの変更
- 配布物の再署名、notarization再送、Upload、自動Update、System-wide install、root／sudo操作
- Credential OS拒否測定（F9）、Heartbeat／Lease／OFFLINE測定（F7／F8）、Backup復元（AWOP-10-04）

## 受け入れ条件

- [x] 承認済み実macOS Attemptで、署名済み配布物のUser scope install、`current`切替、`PAUSED`と実LaunchAgent起動を個別に判定できる
- [x] 更新失敗時に旧Version／旧stateを復元し、安全停止と新Version不在を確認できる
- [x] uninstall後にFixtureのprocess／LaunchAgent／plist／配布物／state／sentinelが残らず、非対象markerが保持される
- [x] 既存label衝突、署名・notarization・checksum不成立、未対応OS／CPU、migration失敗、LaunchAgent未起動、cleanup未確認では総合`PASS`を返さず`RELEASE_BLOCKER`にする
- [x] 実Credential、利用者設定、外部Networkを使用せず、Evidenceに秘密値・ローカル絶対Path・Raw Logを含めない
- [x] Runner対象Typecheck、専用Integration Test、否定系、`git diff --check`が成功する

## 検証

- [x] Runner対象Typecheck
- [x] 署名済み配布物のUser scope install／update rollback／uninstall Integration Test
- [x] 固定Fixture labelによる実LaunchAgent bootstrap／bootoutとcleanup
- [x] 署名／checksum／platform、label衝突、migration／起動、cleanup失敗の否定系
- [x] Evidenceの秘密値・ローカル絶対Path非含有
- [x] `git diff --check`と変更PathのScope確認

## Coordinator継続記録（2026-09-12）

Harness実装と局所Validationは完了しているが、F4-R1で受入済みの最終ZIP本体が保持されていなかった。記録済みSHA-256 `53dd4bc79e88801e8e6ca26a144ed48c48630da1df079e07993af588ada82791`だけでは、署名・notarization済み配布物による実macOS lifecycleを再現できなかった。Sandbox内の事前確認ではDeveloper ID Application identityが0件に見えたが、実Login Keychainの制限外読み取りで秘密鍵付きの有効なIdentityが利用可能と確認した。利用者が既存のAWOP公証専用アプリ用パスワードをnotarytool Keychain profileへ再登録し、Appleへの認証確認に成功したため、外部Credential前提は解消済みである。

利用者はDeveloper ID再署名とApple notarization再送について、対象Artifact、Appleへ送信するData、外部状態変更を明示承認した。公開Upload、利用者HOME、既存LaunchAgent、実Credentialは対象に含めていない。

利用者は既存F4-R1 ZIPのローカル復元を選択した。正確なファイル名でユーザー領域、ゴミ箱、接続中Volumeを探索したが現存Copyはなく、利用可能なTime Machine Local Snapshotも確認できなかった。利用者はArtifactを削除しておらず、F4-R1のCoordinator実行で一時作業領域から永続引渡し先へ保持しないままcleanupした可能性が高い。これはCoordinatorのArtifact保持ミスとして扱い、利用者へ復元元の提供責任を求めない。低レベルの削除済みData復旧は行わず、署名Contextを再び利用できる場合に同じGateでArtifactを再生成する。

再生成に備え、RepositoryとCoordination Runtimeの外に永続ローカル引渡し先を用意し、固定Node.js `24.14.0`の`darwin/arm64` unsigned配布物を生成した。unsigned ZIPのSHA-256は`055d7520100e0ae432140e2f0fe89f138314dfa79f5511491f209959188ac36e`で、Manifestの`signed: false`／`notarized: false`、通常の`release:verify`成功、`--require-signed`拒否を確認した。再署名・Apple notarization・stapleに成功し、正式ZIP SHA-256 `574d8ce94d3590155aedc4557574c40cba5500fa80378573f84c6d79d8489bfe`、最上位Directory `awop-runner-0.1.0/`、展開後の署名必須verify成功を確認した。最終Artifactは永続引渡し領域の`final`区画へ保持し、F10受入完了までcleanupしない。

F4-R1と同じ手順は、既存Release ScriptによるBuild、unsigned bundle生成、Developer ID署名、`notarytool submit --wait`、staple、最終ZIP／checksum生成、展開後署名必須verifyとして再実行済みである。新規Credential発行は行わず、利用者が秘密値を表示・共有しない安全な対話入力でKeychain profileを再登録した。

新しい正式Artifactによる実macOS lifecycle Attemptでは、署名・notarization・checksum・platform、User scope install、`PAUSED`起動、固定LabelのLaunchAgent bootstrapまで成功した。uninstall後の事後確認は`RELEASE_BLOCKER`／`NOT_CONFIRMED`となったが、Attempt終了後の制限外確認で固定LaunchAgentと専用一時Directoryは残存していない。原因はHarnessがLaunchAgent不在時の`launchctl print`をexit code `3`のみとしている一方、対象のmacOS 26.xがexit code `113`を返す実OS差である。このTest失敗は外部Blockerではないため、Ticketを`IN_PROGRESS`へ戻し、不在判定を実macOSの安全な契約に合わせて再検証する。

Worker attempt 2は不在時exit code `3`／`113`を限定して受け入れ、その他のexit codeをcleanup未確認のままにする局所修正と専用Integration Test 6件を成立させた。Coordinatorの同一Artifact再測定で、User scope install、`current`切替、`PAUSED`、実LaunchAgent、uninstall、process／LaunchAgent／plist／配布物／state／sentinel消失、非対象marker保持、cleanup `CLEANED`は成功した。一方で実Artifact経路の`updateRollback`が実装上`NOT_RUN`に固定され、`c1Acceptance: NOT_MEASURED`／`distributionGate: RELEASE_BLOCKER`のため、更新失敗時の旧Version／旧state保持、新Version不在、安全停止の受け入れ条件は未成立である。Apple再送や再署名を追加せず、固定test-only入力と専用一時領域の範囲でこの更新失敗経路を実測するまでTicketを`IN_PROGRESS`で継続する。

Worker attempt 3は、承認済みF4-R1 Artifactを専用一時領域へ複製し、署名済みAppを変更せず固定Version suffixのupdate候補を作ることで、実Artifact経路のmigration失敗を測定可能にした。Coordinatorは正式ZIP SHA-256 `574d8ce94d3590155aedc4557574c40cba5500fa80378573f84c6d79d8489bfe`から保持した配布Directoryを使い、対象macOS 26.xで再測定した。`distributionGate: PASS`、`c1Acceptance: MEASURED`、署名／notarization／checksum／platform、User scope install、`current`切替、`PAUSED`、実LaunchAgent、旧Version／旧state保持、新Version不在、安全停止、uninstall、cleanupはすべて`PASS`または`CLEANED`となった。Evidenceは外部接続なし、Production Runner `DISABLED`、秘密値・環境値・Command全文・ローカル絶対Path・Raw Log非含有で、事後の固定LaunchAgent、関連process、専用一時Directoryはいずれも0件だった。

## 実装メモ

既存`installRunnerDistribution`、`updateRunnerDistribution`、`uninstallRunnerDistribution`、`LaunchAgentLifecycle`を直接再利用する。実LaunchAgentの実行物は外部接続を行わない固定Fixtureとし、既定の`com.awop.local-runner`を使用しない。WorkerはApple送信や利用者HOMEへの登録を行わず、まず局所Harnessとfail-closed Testを実装する。実LaunchAgent操作とF4-R1配布物によるAttemptは、Worker受入後にCoordinatorが既存の実機試験承認範囲、label非衝突、cleanup条件を再確認して一回だけ実行する。
