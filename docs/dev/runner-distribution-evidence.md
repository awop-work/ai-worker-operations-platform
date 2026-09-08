# macOS Runner 実機 Evidence Runbook

このRunbookは、B-06 Revision 1で承認された配布物を、承認済みのApple Silicon／macOS 26.x実機で検証するための手順とEvidence記録様式を定める。配布入口は`awop.app`と同一OriginのRunner設定・CLI利用手順ページとし、署名・notarization・checksum・User scopeのすべてを確認できるまでRunnerを有効化しない。

## 0. 安全ゲート

次の条件をすべて満たす場合だけ、実機試験を開始する。

- 試験HostがApple Siliconで、macOS 26.xである。
- 試験対象が、承認済みRelease Recordに対応するVersion付きZIPである。
- ZIPのSHA-256、Runner Host bundleと同梱実行物のDeveloper ID Application署名、Apple notarization成功を、配布入口と取得物の両方で確認できる。
- ZIPに固定VersionのNode.js 24 runtimeが含まれ、Node.jsの事前導入、管理者権限、System-wide installを必要としない。
- Pairing、切断、再接続に使うControl Serverは承認済みのFixtureまたは承認済みの試験環境だけであり、外部Serviceへの接続を新たに行わない。
- 試験は無害なSynthetic Repository、Synthetic Task、空のCredential境界Fixtureだけを使う。実Credential値、Pairing Code、Token、Private Key、個人情報は作成・表示・保存・送信しない。

一つでも満たさない場合は試験を成功扱いにせず、結果を`RELEASE_BLOCKER`、Production Runnerを`DISABLED`として記録する。Hostが利用できない場合も実測値を推測せず、同じ扱いにする。

## 1. Evidenceの記録規約

Evidenceは、試験ID、実施日時（UTC）、Hostの匿名化した識別子、macOS major、CPU architecture、Runner Version、同梱Node.js 24の固定Version、試験結果、測定値、判定理由だけを記録する。

- Host名、ユーザー名、Repositoryの絶対Path、Artifactの絶対Path、環境変数の値、Credential値、Pairing Code、Token、CommandのRaw Logを記録しない。
- checksumはRelease Recordの参照と一致／不一致だけを記録し、取得物の全文や未加工Terminal出力を貼り付けない。
- 実行結果は`PASS`、`FAIL`、`NOT_MEASURED`のいずれかとし、`FAIL`または`NOT_MEASURED`は必ず`RELEASE_BLOCKER`／`DISABLED`へ結び付ける。
- 失敗理由は固定Codeと短い安全な説明で記録する。入力値、Credential、Token、PathをError、Log、Auditへコピーしない。
- Evidenceは試験終了後にレビューし、秘密値・Credential値・ローカル絶対Pathが含まれていないことを確認する。

記録の最小形式は次のとおりとする。`<...>`は実測時に置き換える値であり、未実測の値を埋めてはならない。

```text
Evidence ID: <opaque-test-id>
Executed at UTC: <timestamp>
Host alias: <redacted-alias>
Environment: Apple Silicon / macOS <26.x>
Runner release: <versioned-release-record>
Bundled Node.js 24: <fixed-version-from-release-record>
Result: PASS | FAIL | NOT_MEASURED
Release status: READY | RELEASE_BLOCKER
Runner status: ENABLED | DISABLED
Measurements: <numeric values only, or NOT_MEASURED>
Reason code: <stable-code-or-NONE>
```

## 2. 配布物と実行環境の確認

1. 同一OriginのRunner設定・CLI利用手順ページから、対象ReleaseのVersion付きZIPを取得する。ページの現行Version、Download Link、対応環境、SHA-256が同じRelease Recordを指すことを確認する。
2. ZIPのファイル名、Release RecordのVersion、SHA-256を照合する。
3. Runner Host bundleと同梱実行物について、Developer ID Application署名を検証する。
4. Apple notarizationの成功を取得物で検証する。
5. Apple Silicon、macOS 26.x、同梱Node.js 24の固定Versionを確認する。
6. 署名、notarization、checksum、OS／CPU、runtimeのいずれかが不成立なら、展開・切替・Pairingを行わず`RELEASE_BLOCKER`／`DISABLED`とする。

ここでのNode.js 24確認は、配布ZIPのR1契約を記録するためのものである。実機へNode.jsを別途導入することや、ホスト側Node.jsのバージョンをC1開始条件にすることは求めない。

検証は対象Releaseの実ファイルに対してだけ行う。代表的な確認Commandは既存の配布Runbookに従い、結果は判定だけをEvidenceへ転記する。

```sh
shasum -a 256 awop-runner-<version>-macos-arm64.zip
codesign --verify --deep --strict --verbose=2 RunnerHost.app
spctl --assess --type execute --verbose=2 RunnerHost.app
xcrun stapler validate RunnerHost.app
```

証明書の取得・Import、AppleへのUpload／notarization送信、外部Service接続はこの試験では行わない。これらが未成立でも成功扱いにせず、別途承認されたRelease作業へ戻す。

## 3. User scopeのLifecycle試験

各試験はSynthetic Repositoryと無害なFixtureだけで行い、試験後にFixtureを片付ける。管理者権限、`sudo`、System LaunchDaemon、root実行は使わない。

| ID | 操作 | PASS条件 | 記録する値 |
| --- | --- | --- | --- |
| D-01 | User scopeへVersion付きDirectoryを展開し、`current`を原子的に切替 | AWOP所有のUser scopeだけが変更される | install結果、current切替結果 |
| D-02 | RunnerをLogin／LaunchAgentから起動 | 起動直後は`PAUSED`、Task受領不可 | 初期Availability、Task受領可否 |
| D-03 | 明示操作で利用可能化 | 明示操作の後だけ`AVAILABLE`になる | 操作順、状態遷移 |
| D-04 | 手動更新を正常系で実行 | 新Versionへ切替後も`PAUSED`で再起動する | 旧／新Version、state migration結果 |
| D-05 | migration失敗Fixtureで更新 | 旧Versionと旧stateを保持し、安全停止する | 状態保持、`RELEASE_BLOCKER`、`DISABLED` |
| D-06 | Login後にRunner processをCrash相当で停止 | stale Taskを受け付けず、再接続前に安全状態へ戻る | 停止結果、Checkpoint有無 |
| D-07 | 対象Runnerをuninstall | 対象RunnerのLaunchAgent、配布物、AWOP所有local state、対象Device Credentialだけを対象確認後に削除する | 削除対象の分類、非削除境界 |

uninstallではRepository、通常Worktree、Git／AI CLI Credential、他Runnerの状態を削除しない。Server側のRunner失効を確認できない場合は削除へ進まず、`RUNNER_DISTRIBUTION_REVOCATION_UNAVAILABLE`、`RELEASE_BLOCKER`、`DISABLED`を記録する。

## 4. 切断・停止・再接続の実機試験

Control Serverは承認済みFixtureを使い、外部宛先へ接続しない。試験開始時刻、最後に成功したHeartbeat／Lease、切断時刻、停止開始時刻、Checkpoint保存時刻、正常停止または強制終了時刻、再接続時刻を、数値と状態だけで記録する。

| ID | 操作 | PASS条件 |
| --- | --- | --- |
| R-01 | Runner Login後、Heartbeatを継続 | Login後は`PAUSED`で、明示操作前にTaskを受領しない |
| R-02 | Network Fixtureを切断 | 最後のHeartbeatから30秒応答なしでRunnerが`OFFLINE`、Taskが`WAITING`になる。ClaimとChange Reservationは維持する |
| R-03 | Lease更新を60秒止める | Lease失効後にAI CLIとRepository由来Commandの停止を開始する |
| R-04 | 停止処理を観測 | 停止開始後30秒以内にCheckpoint保存と正常停止を試み、未停止のprocess groupは強制終了する |
| R-05 | 同じRunnerを再接続 | Runner IDを維持し、新しいSessionでCheckpoint、Worktree、Git、操作履歴を照合してから新しいExecutionとして再開する |
| R-06 | Crash後に再接続 | 完了を確認できないCommand／Testだけを再実行し、停止前の処理を二重実行しない |

R-02〜R-06のどれかで時間値、状態遷移、Checkpoint、process group境界を確認できなければ、B-08を変更せず、`NOT_MEASURED`、`RELEASE_BLOCKER`、`DISABLED`を記録する。実測なしにPASSやB-08変更を記録しない。

## 5. Credential境界とchild継承

Credential境界は一つの総合判定にまとめず、次の4項目を個別に実行する。各項目は「Task processにCredentialが渡らず、拒否結果が値を含まず、Hostからchild processにも同じ境界が継承される」ことを確認する。

| ID | 境界 | PASS条件 | 失敗時のCode |
| --- | --- | --- | --- |
| C-01 | macOS Keychain | Task／childからのCredential取得を拒否し、値を生成・保存・出力しない | `CREDENTIAL_ACCESS_DENIED` |
| C-02 | Git credential helper | helper経由のCredential取得を拒否する | `CREDENTIAL_HELPER_DENIED` |
| C-03 | Git credential store | store経由のCredential取得を拒否する | `CREDENTIAL_STORE_DENIED` |
| C-04 | SSH agent | agent socketへのCredential利用を拒否する | `SSH_AGENT_DENIED` |

Hostとchild processの両方について、許可した無害な環境変数だけが継承され、`HOME`、`GIT_ASKPASS`、`SSH_AUTH_SOCK`、Git／SSH／Cloud Credential、Token、Private Keyを示す環境変数や値が渡らないことを確認する。実Credentialを作成して「拒否」を証明してはならない。Syntheticな不在／拒否応答と固定Codeだけを使う。

次のいずれかが起きた場合は成功扱いにしない。

- Keychain、helper、store、agentの4境界のどれかを個別に確認できない。
- child processが親のCredential境界を迂回できる。
- 拒否結果にCredential値、Token、Pairing Code、環境変数の値、ローカル絶対Pathが含まれる。
- 実機のsandbox、署名、entitlement、child継承を確認できない。

この場合の判定は`RELEASE_BLOCKER`／`DISABLED`であり、テストを省略したままProduction Runnerを有効化しない。

## 6. B-08の実測と判定

B-08の初期値は、Heartbeat 10秒、最後のHeartbeatからの`OFFLINE`判定30秒、Lease更新不能60秒、停止開始後のCheckpoint保存・正常停止の猶予30秒である。次の表へ実測値を記録し、初期値を維持するか変更するかを明示する。

| 項目 | B-08初期値 | 実測値 | 判定 |
| --- | ---: | ---: | --- |
| Heartbeat間隔 | 10秒 | `<seconds-or-NOT_MEASURED>` | 維持／変更／未判定 |
| `OFFLINE`判定 | 30秒 | `<seconds-or-NOT_MEASURED>` | 維持／変更／未判定 |
| Lease更新不能から停止開始 | 60秒 | `<seconds-or-NOT_MEASURED>` | 維持／変更／未判定 |
| 停止開始からCheckpoint・正常停止の猶予 | 30秒以内 | `<seconds-or-NOT_MEASURED>` | 維持／変更／未判定 |

実測値が欠ける、試験回数が不足する、または境界の因果関係を説明できない場合は、B-08を変更せず未判定とする。承認済み実機を利用できないAttemptでは、表の実測値は`NOT_MEASURED`のままにし、`RELEASE_BLOCKER`／`DISABLED`を記録する。これを実測済みのEvidenceとして扱わない。

## 7. Attempt 3 のSynthetic測定記録

この記録は、現行Host上で無害なSynthetic Fixtureだけを使ったAttempt 3の測定結果である。表の`PASS`はSynthetic契約の確認結果であり、署名済み配布物を使った実macOS Evidenceの`PASS`ではない。

```text
Evidence ID: AWOP-05-10-C1-A03
Executed at UTC: 2026-09-08T05:33:51Z
Host alias: current-macos-arm64
Environment: Apple Silicon / macOS 26.6.2
Runner release: NOT_MEASURED
Bundled Node.js 24: NOT_MEASURED
Result: NOT_MEASURED
Release status: RELEASE_BLOCKER
Runner status: DISABLED
Measurements: Synthetic fixture only; real macOS measurements NOT_MEASURED
Reason code: DISTRIBUTION_RELEASE_NOT_AVAILABLE
```

HostのApple Silicon／macOS 26.x条件は確認できたが、承認済みの署名・notarization済みVersion付きZIP、Release Record、そこに同梱された固定Node.js 24 runtimeはこのAttemptで利用できなかった。C1の配布runtime Gate／BlockerはHostの開発用Node.jsバージョンではなく、承認済みVersion付きZIP／Release Recordに同梱された固定Node.js 24 runtimeの検証結果で判定する。今回はその配布物検証が未成立のため、配布runtime Gateを成功扱いにしない。

このAttemptの実macOS Evidenceは`NOT_MEASURED`であり、Synthetic結果から実機の成功を推論しない。

### Synthetic fixtureの試験結果

| ID | Synthetic結果 | 実macOS Evidence | 根拠 |
| --- | --- | --- | --- |
| D-01 | PASS | NOT_MEASURED | Version Directory展開と`current`切替 |
| D-02 | PASS | NOT_MEASURED | Login／LaunchAgent後の`PAUSED` |
| D-03 | PASS | NOT_MEASURED | Owner明示操作後だけ`AVAILABLE` |
| D-04 | PASS | NOT_MEASURED | 手動更新後の`PAUSED`再起動 |
| D-05 | PASS | NOT_MEASURED | migration失敗時の旧Version／旧state保持 |
| D-06 | PASS | NOT_MEASURED | Crash後の安全な再起動 |
| D-07 | PASS | NOT_MEASURED | 対象Runnerだけのuninstall境界 |
| R-01 | PASS | NOT_MEASURED | Heartbeat／Lease送信と受領可否境界 |
| R-02 | NOT_MEASURED | NOT_MEASURED | Control Serverの30秒`OFFLINE`判定 |
| R-03 | PASS | NOT_MEASURED | Lease更新不能60秒後の停止開始 |
| R-04 | PASS | NOT_MEASURED | Checkpointと停止猶予の境界 |
| R-05 | PASS | NOT_MEASURED | 同じRunnerでのSession／Execution再生成 |
| R-06 | PASS | NOT_MEASURED | Crash後の未確認処理だけの再実行 |
| C-01 | PASS | NOT_MEASURED | OS Keychainを開かないSynthetic native bridge |
| C-02 | NOT_MEASURED | NOT_MEASURED | Git credential helper個別拒否 |
| C-03 | NOT_MEASURED | NOT_MEASURED | Git credential store個別拒否 |
| C-04 | NOT_MEASURED | NOT_MEASURED | SSH agent個別拒否 |

Syntheticのchild／grandchild processでは、明示許可した環境変数だけが継承され、Credential・Git・SSHの禁止キーが渡らないことを確認した。これはC-01〜C-04の実OS境界を代替しない。実Credential値、実Keychain、helper、store、agent、外部Serviceは使用していない。

### Attempt 3 のB-08測定

| 項目 | Synthetic測定値 | 実機測定値 | 判定 |
| --- | ---: | ---: | --- |
| Heartbeat間隔 | 10.0秒 | NOT_MEASURED | B-08初期値を維持（Syntheticのみ） |
| `OFFLINE`判定 | NOT_MEASURED | NOT_MEASURED | 未判定 |
| Lease更新不能から停止開始 | 60.0秒 | NOT_MEASURED | B-08初期値を維持（Syntheticのみ） |
| 停止開始からCheckpoint・正常停止の猶予 | 30.0秒以内 | NOT_MEASURED | B-08初期値を維持（Syntheticのみ） |

実機のB-08判定は`NOT_MEASURED`であり、B-08の値は変更しない。署名・notarization・固定Node.js 24 runtime・実OS Credential境界・Control Serverの承認済み試験Fixtureがそろうまで、Releaseは`RELEASE_BLOCKER`、Production Runnerは`DISABLED`とする。

## 8. 完了判定と引継ぎ

次をすべて満たしたときだけ、このRunbookの対象範囲を`PASS`とする。

- D-01〜D-07、R-01〜R-06、C-01〜C-04の各結果が個別に記録されている。
- 署名、notarization、checksum、OS／CPU、固定Node.js 24、User scope、旧Version／旧state保持、uninstall非削除境界を確認できる。
- Heartbeat、`OFFLINE`、Lease、停止猶予の実測値とB-08判定が記録されている。
- Evidenceレビューで秘密値、Credential値、Token、Private Key、Raw Log、ローカル絶対Pathが含まれていない。
- 未成立項目がある場合、Production Runnerは`DISABLED`、Releaseは`RELEASE_BLOCKER`として残っている。

実機操作、実Credential、署名資材の取得・Import、Appleへの送信、配布物Upload、外部Service接続を行った事実がない場合、Runbookの作成・静的検証だけで実機試験を完了扱いにしない。実測を行う担当者は、承認済みHostと安全なFixtureを確認してからこの手順に従い、結果を別のEvidence Recordへ保存する。
