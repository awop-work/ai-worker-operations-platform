# AWOP-05-10-C1: 実macOS EvidenceとRunbook

- 状態：DONE
- 優先度：P0
- 見積もり：4人日
- 対応要件：[05 Local Runner](../../../requirements/05-local-runner.md) 節8.1から8.7、[13 決定事項](../../../requirements/13-decisions.md) B-06、B-08
- 対応AC：AC-08、AC-17、20.1共通安全確認
- 親チケット：AWOP-05-10
- 依存：AWOP-05-10-C0、B-06、AWOP-05-10-F1、AWOP-05-10-F2、AWOP-05-10-F3、AWOP-05-10-F4-R1、AWOP-05-10-F5、AWOP-05-10-F6、AWOP-05-10-F7、AWOP-05-10-F8、AWOP-05-10-F9、AWOP-05-10-F10

## 目的

B-06 Revision 1で承認されたApple Silicon／macOS 26.x、固定VersionのNode.js 24 runtime、配布・検証手順を前提に、承認済みmacOS実機でLogin、切断、停止、再接続、OS Credential拒否を検証し、B-08判定材料とRunbookを残す。

## Start Gate（2026-09-08）

AWOP-05-10-C0、AWOP-05-03、AWOP-05-04、AWOP-05-09はDONEで、B-06 Revision 1を確認済み。C0のsynthetic distribution contractを前提に、C1は承認済み実macOSの試験EvidenceとRunbookだけを扱う。実Credential値、署名資材の取得・Import、AppleへのUpload／notarization送信、外部Service接続は行わず、必要な承認済みHostが利用できない場合は実測を捏造せず`RELEASE_BLOCKER`として報告する。

## Coordinator再確認（2026-09-10）

C0の受入済み契約と、RunnerHost／Runner／固定Node.js 24の配布組立結果を確認した。局所Runbook Test 5/5、対象ESLint、`git diff --check`は成功している。一方、承認済み署名・notarization済みVersion付きZIP、承認済みApple Silicon／macOS 26.x実機、承認済みControl Server Fixture、実OS Credential境界の試験前提は未提供である。候補Artifactは構造確認用の`SYNTHETIC_ONLY`またはnotarization未成立であり、成功Evidenceへ昇格させない。したがって、C1は真の外部前提待ちとして`BLOCKED`を維持し、前提が揃うまでDispatchしない。

## Coordinator Preflight（2026-09-11）

対象Hostの`arm64`、macOS `26.6.1`、Node.js `24.14.0`、`codesign`、Xcode付属`notarytool`の存在を読み取り専用で確認した。ただし、Code Signing identityは0件で、確認したWorkspaceに承認済み署名・notarization済みVersion付きZIP、固定D3 Host、C1用の実Keychainへ到達しないSynthetic child／Credential adapterは存在しない。Control Plane側の一般的なTest FixtureはC1の承認済み固定Fixtureの代替とは扱わない。

署名資材の取得・Import、Appleへの送信、配布物Upload、実Keychain／LaunchAgent操作、外部Service接続は実行していない。C1は`BLOCKED`を維持し、次の前提がすべて提供・承認された後に同じTicketを再確認して`READY`化する。

- Developer ID署名・Apple notarization成功済みのVersion付きZIPと、固定D3 Host／Child実行経路
- 実Keychainへ到達しないSynthetic child／Credential adapterおよびControl Server Fixture
- 実機試験の対象、使用する無害なFixture、保存／送信Data、副作用に対する明示承認

## 利用者承認と候補Host確認（2026-09-11）

利用者から`AWOPSandboxHost` Workspaceの利用候補と、無害なFixtureを使う実macOS試験の明示承認を受領した。読み取り確認では、固定D3 Protocol宣言、`AWOPSandboxHost`／`AWOPSandboxChild`／`AWOPKeychainBridge`の構成、stdin/stdoutの固定操作、および試験専用の合成Credential値を確認できたため、署名済みBundle完成後の固定D3 Host候補およびOS Credential境界試験候補として扱う。

一方、現在確認できるビルド成果物は署名検証できる配布Bundleではなく、Version付きZIPもない。`AWOPSandboxHost`はControl Server Fixtureを提供せず、実Data Protection Keychainへ到達する経路であるため、今回の承認済み実機試験には使えるが、署名・notarization済み配布物またはローカル専用Control Server Fixtureの代替にはならない。これらが揃うまで、Login／切断／停止／再接続／B-08の実測は開始しない。

## 配布物Gate再確認（2026-09-11）

利用者提供の`AWOPSandboxHost-1.0-darwin-arm64-20260911-notarized.zip`について、Apple notarizationのSubmission ID `bfacbdc6-623c-4335-8931-876d82ac2c86`が`Accepted`であることを確認した。最終ZIPのSHA-256は`bacaf91a088433ca040308795de789ad8db55cd4272e497c15fdd28e7100176d`である。

ZIP内Bundleの`xcrun stapler validate`、`codesign --verify --deep --strict --verbose=2`、`spctl --assess --type execute --verbose=2`はすべて成功し、`source=Notarized Developer ID`を確認した。Developer ID署名・notarization・checksumの配布物Gateは充足した。

ただし、Control Server Fixtureと、実Keychainへ到達しないSynthetic child／Credential adapterは未成立である。Login／切断／停止／再接続／Credential境界／child継承／B-08の実測は未実施のため、Ticketは`BLOCKED`を維持する。

## C1前提整備Ticket（2026-09-11）

既存のControl Plane側Fixtureは静的なTest Dataであり、C1の実機試験を駆動するFixtureではないことを確認した。C1のScopeを拡張せず、次の標準工数外Ticketへ分離する。

- [AWOP-05-10-F1](./AWOP-05-10-F1-control-server-fixture.md)：Control PlaneのC1専用ローカルFixture
- [AWOP-05-10-F2](./AWOP-05-10-F2-credential-boundary-fixture.md)：RunnerのC1専用Credential／child Synthetic Fixture
- [AWOP-05-10-F3](./AWOP-05-10-F3-runner-release-artifact.md)：固定Node.js 24 Runner配布物のローカル生成

F1／F2は実macOS OS境界、署名済みHost、notarization、実Credentialの代替ではない。両Ticketの受入後にC1の依存・Gateを再確認し、実機試験を開始できるか判定する。

## Coordinator再評価（2026-09-11）

F1／F2のReport、Summary、実差分、Acceptance Criteria、局所Validationを確認し、両Ticketを`DONE`として受入した。これによりC1専用のControl Server FixtureとCredential／child境界Synthetic Fixtureの前提は成立した。ただし、Synthetic Fixtureは実macOS OS強制境界の証明ではなく、実機試験の成功Evidenceへ変換しない。

C1は、利用者提供のDeveloper ID署名・notarization済み`AWOPSandboxHost`配布物Gateは充足している。一方、B-06の固定Version Node.js 24 runtimeを同梱した正式な`awop-runner`配布物、承認済み実機でのLogin／切断／停止／再接続の実測、4つの実OS Credential境界とchild継承の実測、B-08判定Evidenceは未成立であるため、`BLOCKED`を維持する。これらの前提が揃った時点で、同じTicketを`READY`へ戻すかを再判定する。

## F3受入後の再評価（2026-09-11）

AWOP-05-10-F3のattempt-03について、公式Node.js `24.14.0` `darwin/arm64` Archiveの固定SHA-256一致、unsigned Runner ZIP生成、checksum、展開後検証、Manifest、同梱Runtime、署名必須検証の拒否を確認し、F3を`DONE`として受入した。これにより固定Runtimeと配布組立のローカル準備は成立したが、Artifactは`unsigned`であり正式Releaseへ昇格できない。

C1は、Developer ID署名・notarization済みの正式`awop-runner-<version>-darwin-arm64.zip`、承認済み実機でのLogin／切断／停止／再接続の実測、4つの実OS Credential境界とchild継承の実測、B-08判定Evidenceが未成立のため、`BLOCKED`を維持する。署名・notarization・外部Uploadは明示承認と運用環境で別途実施し、完了後にC1を`READY`へ再判定する。

## F4前提の再評価（2026-09-11）

F1／F2／F3の受入によりC1専用Fixtureと固定Node.js 24 unsigned配布物は成立した。正式Runner配布物のDeveloper ID署名、Apple notarization、stapling、展開後の署名必須検証はF4-R1へ分離し、初回F4で検出したnested `runner-host`署名漏れはF5で修正する。F5受入後にF4-R1を実行し、F4-R1が`DONE`となり、利用者提供の署名済みHostと合わせた正式配布物Gateが成立した後に、C1を`READY`へ再判定する。F4-R1またはF5が未成立の間は、実機操作を開始せず`BLOCKED`を維持する。

## F4-R1受入後の再評価（2026-09-11）

F5受入後のF4-R1を`DONE`として受入した。F3 unsigned入力checksum、固定Node.js `24.14.0`、`darwin/arm64`、署名前Manifest、最終Runner ZIP checksum、署名・notarization済みManifest、ZIP integrity、展開後`release:verify -- --require-signed`を確認済みである。最終ZIP SHA-256は`53dd4bc79e88801e8e6ca26a144ed48c48630da1df079e07993af588ada82791`である。

Coordinatorの承認済み実macOS Contextで、Node.js、Keychain bridge、`runner-host`、Host launcher、App Bundleの`codesign --verify --deep --strict`、`spctl --assess --type execute`、`xcrun stapler validate`が成功した。利用者提供Hostの配布物Gate、F1／F2 Fixture、F3固定Runtime、F5署名Script修正、F4-R1正式Runner配布物が揃ったため、C1を`READY`へ昇格する。C1に残る作業は、実機でのLogin／切断／停止／再接続、4つの実OS Credential境界とchild継承、B-08判定およびRunbook Evidenceの取得である。

## Coordinator実機Host確認（2026-09-11）

利用者提供のHost ZIPを`ditto -x -k`で試験専用stagingへ展開し、AppleDoubleの補助ファイルを混入させない方法で再確認した。Host Bundleの`codesign --verify --deep --strict`、`spctl --assess --type execute`、`xcrun stapler validate`は成功した。固定D3 requestを一回だけ実行した結果は、`status: PASS`、`reasonCode: D3_EVIDENCE_CONFIRMED`、`matched: true`、`cleanup: PASS`であり、Host→sandbox child→Keychain bridgeの固定経路とcleanupを実macOSで確認できた。Host ZIPのSHA-256は`bacaf91a088433ca040308795de789ad8db55cd4272e497c15fdd28e7100176d`である。

この確認はHostの固定D3／macOS Keychain経路のEvidenceであり、RunnerのLogin、Control Serverとの実通信、切断・停止・再接続、Git credential helper／store、SSH agent、Backup復元、複数ユーザーによるB-08実測の`PASS`を意味しない。次回attemptではこの範囲を実測済みとしてRunbookへ反映し、未実施ケースは`NOT_RUN`、総合判定は安全側の`RELEASE_BLOCKER`／`DISABLED`を維持する。

## Coordinator実機Runner起動確認（2026-09-11）

F4-R1受入済みの署名・notarization済みRunner ZIPを`ditto -x -k`で展開し、同梱Node.jsからRunnerの`main.js`を実起動した。出力は`service: local-runner`、`status: DISABLED`、`taskReceipt: DISABLED`、`releaseStatus: RELEASE_BLOCKER`、`reason: production-wire-unavailable`で、終了後にRunnerプロセスは残らなかった。これは未接続時の安全停止確認であり、Login、Task受領、Heartbeat、切断・停止・再接続の成功Evidenceではない。

F1の承認済みControl Server Fixtureはin-processで、HTTP／WebSocketまたはRunnerの具体的Production host adapterを提供しない。したがって、現行Runner配布物とF1だけではC1-01〜C1-04、C1-06、Git credential helper／store、SSH agent、複数ユーザーB-08の実測を実行できない。C1-05もHostの固定D3／macOS Keychain経路以外の3境界は未測定である。未実施ケースは`NOT_RUN`、総合判定は`RELEASE_BLOCKER`、Production Runnerは`DISABLED`とし、Production host wireと承認済みControl Server実行経路が提供されるまで成功へ変換しない。

## Coordinator訂正とF6分離（2026-09-11）

開発時C1の実行にProduction host wireまたはProduction相当の外部環境を要求した直前の判定を訂正する。現行Runnerは明示注入された`RunnerMainLifecycleAdapter`で既存compositionを駆動できるため、不足しているのは外部前提ではなく、署名済み配布物を安全な固定入力で起動する隔離ローカルTest Harnessである。Production環境、Production Credential、外部ServiceをC1の開発時前提にはしない。

この内部実装を[AWOP-05-10-F6](./AWOP-05-10-F6-c1-isolated-runtime-adapter.md)へ分離する。F6では製品の直接起動時の`production-wire-unavailable`を変更せず、外部Networkを使わない明示注入経路だけを追加する。C1は作業途中として`IN_PROGRESS`へ戻し、F6受入後にHarnessを使った実macOS Evidence取得とRunbook更新を継続する。

## F6受入後の再開条件（2026-09-11）

F6 attempt-02のReport、実差分、Runner Typecheck、対象Test 18/18、`git diff --check`を確認し、F6を`DONE`として受入した。F4-R1の署名・notarization済みRunner配布物を一時展開したCoordinator確認でも、F6 HarnessはApp Bundle内の既存entrypointを`DISTRIBUTION`として読み込み、Lifecycle完走、composition 1、外部接続なし、cleanup成功、process／socket残存0、秘密値・ローカル絶対Path非含有を返した。

これによりProduction host wireを使わずC1のRunner Lifecycle Evidenceを取得する内部前提は成立した。C1を再Dispatchし、F6 Harnessの実配布物結果をRunbookへ反映する。Synthetic／Harness結果を実OS Credential拒否やProduction通信の成功へ昇格させず、未測定項目は`NOT_RUN`、総合判定は必要Evidenceが揃うまで`RELEASE_BLOCKER`／`DISABLED`を維持する。

## Scope訂正と残作業分離（2026-09-11）

要件を再照合し、C1 Runbookへ含めていたBackup復元後の旧Session／Execution／Credential失効は、05-10の受け入れ条件ではなく、[AWOP-10-04-C0](../../10-deployment-and-quality/tickets/AWOP-10-04-C0-restore-generation-invalidation.md)と[AWOP-10-04-C1](../../10-deployment-and-quality/tickets/AWOP-10-04-C1-restore-waiting-relogin-tests.md)の所有Scopeであると訂正する。C1ではBackup復元を完了条件にせず、Runbookの該当ケースを所有Ticket参照へ置換する。

B-08の期限は「複数ユーザーでのEnd-to-End Test前」であり、B-08測定自体を複数ユーザーで行う要件ではない。単一の承認済みApple Silicon／macOS環境でも、実時計でHeartbeat、OFFLINE判定、Lease失効、停止猶予を測定し、測定条件・許容差・ばらつき・安全判定を明示すればC1の判定材料にできる。実時間Runner測定を[AWOP-05-10-F7](./AWOP-05-10-F7-c1-realtime-runner-lifecycle.md)、Control Planeの30秒OFFLINE測定を[AWOP-05-10-F8](./AWOP-05-10-F8-c1-realtime-control-offline.md)へ分離する。残る実macOS Credential境界は、既存Hostを直接変更せずRunner Repository内の署名可能なtest-only Probeとして[AWOP-05-10-F9](./AWOP-05-10-F9-c1-macos-credential-boundary-probe.md)へ分離する。User scope install、実LaunchAgent、更新失敗rollback、uninstall非削除境界は[AWOP-05-10-F10](./AWOP-05-10-F10-c1-macos-installation-lifecycle.md)へ分離する。F7〜F10の受入後、C1がRunbookを訂正してEvidenceを集約する。

## F7〜F10受入後の集約再開（2026-09-12）

F7〜F10のReport、実差分、Acceptance Criteria、局所ValidationおよびCoordinator実測を確認し、4 Ticketをすべて`DONE`として受入した。C1 attempt-07に残っていた実時間Lifecycle、Control Plane OFFLINE、実macOS Credential境界、User scope installation lifecycleの未測定前提は解消済みである。

- F7：System ClockでHeartbeat 9,999〜10,002ms、Lease失効から停止開始60,008ms、停止22ms、再接続後`PAUSED`から明示操作後だけ`AVAILABLE`、cleanup後のprocess／socket／attempt state 0を確認した。
- F8：System ClockでHeartbeat停止から30,004msの`OFFLINE`、Task `WAITING`、Claim／Change Reservation維持、cleanupを確認した。
- F9：Developer ID署名済みProbeを承認済みmacOS 26.x実機で実行し、Keychain、Git credential helper、Git credential store、SSH agentの4境界とchild継承を個別に`DENIED`、`measurement: REAL_MACOS`、`c1Acceptance: MEASURED`、`releaseGate: PASS`、cleanup `PASS`として確認した。
- F10：再生成して永続保持した正式Runner ZIPのSHA-256は`574d8ce94d3590155aedc4557574c40cba5500fa80378573f84c6d79d8489bfe`である。署名、notarization、checksum、platform、User scope install、`current`切替、起動時`PAUSED`、実LaunchAgent、migration失敗時の旧Version／旧state保持、新Version不在、安全停止、uninstall非削除境界、cleanupを実macOSで確認した。

C1の次Attemptでは、これらの受入済みEvidenceをRunbookと専用Integration Testへ集約する。旧F4-R1 ZIPのchecksumは履歴としてのみ扱い、現行Evidenceでは再生成・保持済みZIPのchecksumを使用する。Backup復元はAWOP-10-04-C0／C1の所有であるため、C1完了条件およびRunbookケースから除外する。F7〜F10で測定していないProduction外部通信や公開E2Eを成功扱いにせず、C1の対象外として明記する。

## 対象

- [x] 対応macOS版でLogin、Crash、Network切断、再接続を試験する
- [x] Runner設定・CLI利用手順ページを入口に、Version付きZIP、checksum、署名・notarization確認、User scope installを再現する
- [x] 手動更新、migration失敗時の旧Version・旧state保持、安全停止、uninstallの非削除境界を確認する
- [x] Heartbeat、Lease、停止猶予を実測する
- [x] Keychain、Git credential helper/store、SSH agentの拒否を個別確認する
- [x] Hostからchild processへのOS境界継承を確認する
- [x] 未成立時はRELEASE_BLOCKERとRunner DISABLEDを記録する

## 対象外

- 許可先egress実接続Evidence
- 公開判定E2E

## 受け入れ条件

- [x] Login後PAUSED、明示操作後だけAVAILABLEになる
- [x] 対応macOS版で切断、強制停止、再接続試験が通る
- [x] Credential拒否Evidenceに秘密値・ローカル絶対Pathを含めない
- [x] 未署名、notarization未成功、checksum不一致、未対応OS／CPU、migration失敗のRunnerを成功扱いにしない
- [x] B-08を維持／変更する根拠を実測付きで残す

## 検証

- [x] 実macOS試験
- [x] Credential境界拒否試験

## Coordinator受入記録（2026-09-12）

attempt-08でF7〜F10の受入済みEvidenceをRunbookと専用Integration Testへ集約し、attempt-09でF7の制御されたCrash transition `CRASH:CONTROLLED_EXIT:CONTROLLED_ABNORMAL_EXIT`を状態・固定Reason Codeとして追記した。任意Crash一般およびProduction復旧は成功へ昇格せず、測定範囲外では`RELEASE_BLOCKER`／`DISABLED`を維持する。

CoordinatorはRunner Worktreeの実差分がC1 Write Scopeの`docs/dev/runner-distribution-evidence.md`と`tests/integration/awop-05-10-c1-macos-evidence-runbook.test.ts`に限られることを確認した。現行Runner ZIP checksum、F7／F8のSystem Clock実測、F9の4 Credential境界とHost→child→grandchild継承、F10のUser scope install／migration失敗rollback／uninstall非削除境界、B-08 `MAINTAIN`判定、Backup復元のAWOP-10-04へのScope分離が整合している。

`npx --no-install tsc -p tsconfig.json --noEmit`、`npx --no-install tsc -p tsconfig.test.json`、専用Integration Test 4/4、`git diff --check`を再実行して成功した。Evidenceに秘密値、Raw Log、ローカル絶対Pathを含めず、Production外部通信、許可先egress、公開E2Eを成功扱いにしていないため、C1の対象と受け入れ条件を満たすと判断する。

## Write Scope

- `docs/dev/runner-distribution-evidence.md`（新規、実macOS試験の手順・Evidence記録・B-08判定材料。秘密値とローカル絶対Pathを含めない）
- `tests/integration/awop-05-10-c1-macos-evidence-runbook.test.ts`
- `implementation-tasks/summaries/tickets/05-local-runner/AWOP-05-10-C1/`のうち担当Workerが本Ticket用に新規作成するSummaryだけ

既存のC0実装・`docs/dev/runner-distribution.md`・Package・共有tsconfig・他TicketのTest・Ticket状態・`implementation-tasks/README.md`・`implementation-tasks/EXECUTION_ORDER.md`は変更しない。実macOS実機での操作は、承認済みHostと無害なFixtureだけを使い、秘密情報・Credential値・Raw Log・ローカル絶対Pathを保存しない。追加Pathが必要になった場合は実装を広げず、理由とともにpartial ReportでCoordinatorへ返す。
