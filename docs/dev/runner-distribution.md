# AWOP Runner 配布・CLI 利用手順

このページを、Runner 配布の正式入口として扱う。本番ページは `awop.app` と同一 Origin で提供する。公開するリリースごとに、このページの現行 Version、SHA-256、検証済み配布物へのリンクを同じリリース記録から更新する。署名・notarization・Upload の承認がそろうまでは、配布リンクを有効化しない。

## 配布契約

- 対応環境は Apple Silicon（`arm64`）上の macOS 26.x だけ。
- 配布物は `awop-runner-<version>-macos-arm64.zip` のような Version 付き ZIP とする。
- ZIP には Developer ID Application で署名し、Apple notarization の成功を確認した Runner Host bundle と、固定 Version の Node.js 24 runtime を含める。
- Node.js の事前導入、管理者権限、System-wide install は要求しない。
- 現行 Version と Download Link はリリース記録から反映し、checksum は `sha256:<64桁の小文字hex>` 形式で掲載する。

## 配布物の検証

配布物を展開・切替する前に、次の順で確認する。いずれか一つでも失敗した場合は、Runner を `DISABLED`、リリースを `RELEASE_BLOCKER` とし、旧 Version と旧 local state を変更しない。

1. ZIP のファイル名と掲載した Version が一致していることを確認する。
2. 掲載した SHA-256 と取得した ZIP の checksum を比較する。
3. Runner Host bundle と同梱実行物を Developer ID Application 署名として検証する。
4. notarization の成功を検証する。
5. Apple Silicon、macOS 26.x、同梱 Node.js 24 runtime の固定 Version を確認する。

検証コマンドは対象リリースの実ファイルに対してだけ実行し、結果に秘密情報やローカル絶対 Pathを記録しない。例:

```sh
shasum -a 256 awop-runner-<version>-macos-arm64.zip
codesign --verify --deep --strict --verbose=2 RunnerHost.app
spctl --assess --type execute --verbose=2 RunnerHost.app
xcrun stapler validate RunnerHost.app
```

`codesign`、`spctl`、`stapler` のいずれかが成功しない配布物を公開しない。証明書と Private Key は運用担当の macOS Keychain と Offline recovery copy だけで管理し、Repository、Control Server、配布物、Log、Audit、Summaryへ置かない。

## Clean install

1. このページから Version 付き ZIP を取得する。
2. checksum、署名、notarization、対応環境を確認する。
3. `~/Library/Application Support/AWOP/Runner/versions/<version>/` へ展開する。`current` はその Version Directory を指す symlink とし、切替は一時 symlink からの atomic rename で行う。
4. Runner を `PAUSED` のまま起動できることを確認し、User LaunchAgent `com.awop.local-runner` を `gui/<current-user>` domainへ登録する。
5. 同じページの Pairing 手順に従い、Terminalから一度だけ登録する。

配布物に含まれる実行物は、`bin/awop-runner`、`RunnerHost.app`、`runtime/bin/node` の構成を維持する。`sudo`、root、System LaunchDaemon、無確認の上書きは使用しない。

登録後の既存 CLI は次の操作だけを受け付ける。

```sh
./bin/awop-runner status
./bin/awop-runner register --server-url https://awop.app --pairing-code '<one-time-code>'
./bin/awop-runner unregister
```

Pairing Code は一度だけ使用し、Terminal や Log に残さない。

## 手動更新・再配布

1. このページから新しい Version 付き ZIP を取得し、clean install と同じ検証を行う。
2. 現行 Runner を停止し、既存の `current` と local state の内容を保持する。
3. 新 Version を `versions/<version>/` へ展開する。
4. local state を現在の schema へ migration する。migration が失敗した場合は新 Versionを有効化せず、旧 Version、旧 stateを保持して `PAUSED`／`RELEASE_BLOCKER` で停止する。
5. migration 成功後、`current` を atomic に新 Versionへ切り替え、Runnerを `PAUSED` で LaunchAgentから再起動する。

LaunchAgent 登録または state 書込みが失敗した場合は、`current` と stateを旧値へ戻し、旧 Versionを再登録する。旧状態の復旧も確認できない場合は成功扱いにせず、Runnerを `DISABLED`／`RELEASE_BLOCKER` に保つ。自動 Update、差分 Update、無確認の上書きは行わない。

## Uninstall

1. 対象 Runner を停止し、対象 Userの LaunchAgentだけを解除する。
2. Control Server側で対象 Runnerの失効を確認する。確認できない場合は local state、配布物、Device Credentialを削除せず、Ownerへ削除・失効を依頼する。
3. 失効確認後、対象 Runner Device Credentialを Keychainから削除する。
4. 対象 Runnerの `current`、`versions/<version>/`、AWOP所有 local stateだけを削除する。

Repository、通常 Worktree、Git Credential、AI CLI Credential、他 Runnerの状態は削除しない。対象確認できない Pathへ再帰削除を行わない。uninstallで一部の削除が失敗した場合も、未確認の対象を広げず、再試行またはOwnerによる手動確認へ戻す。

## Local state schema と診断

現行 local state は `schemaVersion: 2` とし、`installedVersion`、`availability`、`taskReceiptAllowed` を持つ。旧 `schemaVersion: 1` は、Versionを保持したまま現行形式へ変換する。install、update、Login、再起動後の `availability` は `PAUSED`、`taskReceiptAllowed` は `false` とする。未知の schema、整合しない状態、migration失敗は成功扱いにしない。

診断では次の固定コードと解除手順だけを表示する。入力値、Artifact Path、Server URLの詳細、Command出力、Credential、Tokenを Error、Log、Auditへコピーしない。

| 状況 | Code | 解除手順 |
| --- | --- | --- |
| 対応OS／CPU外 | `RUNNER_DISTRIBUTION_ENVIRONMENT_UNSUPPORTED` | Apple Silicon上のmacOS 26.xで再確認 |
| checksum不一致 | `RUNNER_DISTRIBUTION_CHECKSUM_MISMATCH` | 正式入口から再取得し、再検証 |
| 署名不正 | `RUNNER_DISTRIBUTION_SIGNATURE_INVALID` | 配布を止め、運用担当が署名済みArtifactを確認 |
| notarization未成功 | `RUNNER_DISTRIBUTION_NOTARIZATION_FAILED` | notarization成功確認まで公開しない |
| local state migration失敗 | `RUNNER_DISTRIBUTION_SCHEMA_MIGRATION_FAILED` | 旧 Version／旧 stateを保持し、手動復旧後に再試行 |
| User scope不正 | `RUNNER_DISTRIBUTION_USER_SCOPE_INVALID` | `~/Library/Application Support/AWOP/Runner` 配下だけを使用 |
| 失効確認不能 | `RUNNER_DISTRIBUTION_REVOCATION_UNAVAILABLE` | Ownerへ Server側の削除・失効確認を依頼 |

証明書取得・Import、Appleへの送信、配布物 Upload、実 Keychain／LaunchAgent操作、外部 Service接続は、この開発手順の検証Fixtureでは実行しない。公開リリースで行う場合は、対象、送信Data、副作用、承認者を別途記録してから実行する。
