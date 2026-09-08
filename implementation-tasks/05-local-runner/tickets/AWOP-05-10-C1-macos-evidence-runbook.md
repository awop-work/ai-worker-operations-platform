# AWOP-05-10-C1: 実macOS EvidenceとRunbook

- 状態：BLOCKED
- 優先度：P0
- 見積もり：4人日
- 対応要件：[05 Local Runner](../../../requirements/05-local-runner.md) 節8.1から8.7、[13 決定事項](../../../requirements/13-decisions.md) B-06、B-08
- 対応AC：AC-08、AC-17、20.1共通安全確認
- 親チケット：AWOP-05-10
- 依存：AWOP-05-10-C0、AWOP-05-10-R1、B-06

## 目的

B-06 Revision 1で承認されたApple Silicon／macOS 26.xとR1の配布・検証手順を前提に、承認済みmacOS実機でLogin、切断、停止、再接続、OS Credential拒否を検証し、B-08判定材料とRunbookを残す。

## Start Gate（2026-09-08）

AWOP-05-10-C0、AWOP-05-03、AWOP-05-04、AWOP-05-09はDONEで、B-06 Revision 1を確認済み。C0のsynthetic distribution contractを前提に、C1は承認済み実macOSの試験EvidenceとRunbookだけを扱う。実Credential値、署名資材の取得・Import、AppleへのUpload／notarization送信、外部Service接続は行わず、必要な承認済みHostが利用できない場合は実測を捏造せず`RELEASE_BLOCKER`として報告する。

AWOP-05-10-R1はDONEで、RunnerHost／Runner／固定Node.js 24の組立契約と別PC引渡し手順が利用可能である。C1の開始には、R1契約に基づく承認済み署名・notarization済みVersion付きZIP、checksum、Release Record、承認済みApple Silicon／macOS 26.x実機と無害なFixtureが必要である。配布物自体の固定Node.js 24同梱条件はR1のRelease契約で判定し、C1ではホスト側Node.jsバージョンを独立した実機開始ゲートにしない。必要な入力が未提供の間はC1を`BLOCKED`に維持する。

## 対象

- [ ] 対応macOS版でLogin、Crash、Network切断、再接続を試験する
- [ ] Runner設定・CLI利用手順ページを入口に、Version付きZIP、checksum、署名・notarization確認、User scope installを再現する
- [ ] 手動更新、migration失敗時の旧Version・旧state保持、安全停止、uninstallの非削除境界を確認する
- [ ] Heartbeat、Lease、停止猶予を実測する
- [ ] Keychain、Git credential helper/store、SSH agentの拒否を個別確認する
- [ ] Hostからchild processへのOS境界継承を確認する
- [ ] 未成立時はRELEASE_BLOCKERとRunner DISABLEDを記録する

## 対象外

- 許可先egress実接続Evidence
- 公開判定E2E

## 受け入れ条件

- [ ] Login後PAUSED、明示操作後だけAVAILABLEになる
- [ ] 対応macOS版で切断、強制停止、再接続試験が通る
- [ ] Credential拒否Evidenceに秘密値・ローカル絶対Pathを含めない
- [ ] 未署名、notarization未成功、checksum不一致、未対応OS／CPU、migration失敗のRunnerを成功扱いにしない
- [ ] B-08を維持／変更する根拠を実測付きで残す

## 検証

- [ ] 実macOS試験
- [ ] Credential境界拒否試験

## Coordinator再確認（2026-09-08）

R1の完了と依存関係を確認し、C1 Runbookの局所Test 5/5、対象ESLint、`git diff --check`を再実行して成功した。実macOS試験、実OS Credential境界拒否、承認済み署名・notarization済み配布物、承認済みControl Server Fixtureは未提供のため、C1の受け入れ条件は未成立であり`BLOCKED`を維持する。ホスト側Node.jsバージョンはC1の独立した開始ゲートに含めず、配布物のruntime契約はR1で扱う。前提が揃うまでC1をDispatchしない。

同日、利用許可を受けて一時領域の候補配布物を読み取り専用で確認した。候補は`UNSIGNED_PREFLIGHT_ONLY`と明示された構造確認用Artifactで、署名・notarization済みReleaseではない。候補ZIPには正式な`RunnerHost.app`／`bin/awop-runner`配布構成がなく、別候補のHostもad-hoc署名でdeep verificationに失敗した。Apple Silicon／macOS 26.xのHost条件とruntime実行可能性だけではC1の実機Evidence開始ゲートを満たさない。外部Service接続、Credential操作、署名資材への変更は行っていないため、C1は`BLOCKED`のままとし、この候補を成功Evidenceへ昇格させない。

同日、R1の組立ScriptでPreflight入力から一時的なVersion付きZIP、checksum、Release Recordを準備した。ZIP構造とchecksumは一致したが、Release Recordは`RELEASE_BLOCKER`／`DISABLED`、署名・notarizationは`NOT_RUN`、Evidence境界は`SYNTHETIC_ONLY`のままである。ローカルのcodesigning identityは0件で、署名処理は実行していない。これはC1へ引き渡す正式配布物ではなく、承認済み署名・notarization済み入力を受領した後に再検証するための準備物として扱う。

同日、Repositoryと利用可能な一時Build領域を読み取り専用で調査した。Repository内にRunnerHostを生成するXcode projectや正式Release Bundleはなく、確認できたProfileはApple Development用で、Developer ID Applicationの署名identityは利用できなかった。既存のHost候補はad-hoc署名で`codesign --verify --deep --strict`に失敗するため、これを署名済み配布物へ昇格させる処理は行わない。署名資材の取得・Import、AppleへのUpload／notarization送信、外部Service接続は行わず、作成済みPreflight ZIPとSigning Handoffは構造確認用の`SYNTHETIC_ONLY`として保持する。したがって、調査・作成可能な範囲は完了しており、承認済みDeveloper ID署名・notarization済みZIPが提供されるまでC1は`BLOCKED`のままとする。

同日、利用者からidentityが2件あるとの指摘を受け、Coordinatorのsandbox実行と権限付きの読み取り専用Keychain probeを比較した。sandboxではKeychain検索APIが失敗して0件を返したが、権限付きprobeでは`Developer ID Application`と`Apple Development`の2件を確認できた。したがって、Developer ID identityの不存在はBlockerではなく、一時Artifactへの署名検証を続行できる。なお、notarization用のApple認証Profile、Appleへの送信承認、承認済みVersion付きZIP、Control Server Fixtureは別途未成立であり、署名identityの確認だけではC1の開始Gateを満たさない。

同日、Developer ID identityを使って一時Host Bundleを署名し、Host／Child／Bridgeの`codesign --verify --deep --strict`を権限付きContextで確認した。署名検証は成功したが、Gatekeeperは`source=Unnotarized Developer ID`として拒否し、stapler検証もticketなしで終了した。R1の組立Scriptでこの署名済みHostを含むVersion付きPreflight ZIPを作成し、checksumは一致、`signatureStatus: VERIFIED`、`notarizationStatus: NOT_RUN`、`evidenceBoundary: SYNTHETIC_ONLY`、Releaseは`RELEASE_BLOCKER`／Runnerは`DISABLED`となった。これは署名identityの成立を示すが、Appleへのnotarization送信やUploadを行った証跡ではない。notarization用の承認済みApple認証Profile、送信対象Version、承認済みControl Server Fixtureが揃うまでC1は`BLOCKED`のままとする。

同日、Xcode 26.1付属のNotary ToolとCoordinatorから参照できるKeychainのNotary Tool項目を読み取り専用で確認した。`notarytool`は利用可能だが、参照できるKeychain検索では既存のNotary Tool用profileを検出できず、Apple認証情報を環境変数やRepositoryからも取得していない。作成済み署名済みPreflight ZIPは送信対象候補として保持し、AppleへのUpload／notarization送信は実行していない。C1を進めるには、秘密値を共有せず、承認済みKeychain profile名または運用担当によるnotarization送信Contextを指定する必要がある。

## Write Scope

- `docs/dev/runner-distribution-evidence.md`（新規、実macOS試験の手順・Evidence記録・B-08判定材料。秘密値とローカル絶対Pathを含めない）
- `tests/integration/awop-05-10-c1-macos-evidence-runbook.test.ts`
- `implementation-tasks/summaries/AWOP-05-10-C1/`のうち担当Workerが本Ticket用に新規作成するSummaryだけ

既存のC0実装・`docs/dev/runner-distribution.md`・Package・共有tsconfig・他TicketのTest・Ticket状態・`implementation-tasks/README.md`・`implementation-tasks/EXECUTION_ORDER.md`は変更しない。実macOS実機での操作は、承認済みHostと無害なFixtureだけを使い、秘密情報・Credential値・Raw Log・ローカル絶対Pathを保存しない。追加Pathが必要になった場合は実装を広げず、理由とともにpartial ReportでCoordinatorへ返す。
