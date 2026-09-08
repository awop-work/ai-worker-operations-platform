# RunnerHost 配布 Artifact の組立手順

この手順は `AWOP-05-10-R1` の開発用 Artifact 組立を定める。入力は明示的に渡された外部 `RunnerHost.app`、Repository の Runner 実行物、固定 Node.js 24 runtime だけとし、Host を推測・生成しない。署名、notarization、Upload、Keychain、LaunchAgent、外部 Service 接続はこの手順から実行しない。

## 固定する配布契約

組立後の ZIP は、次の Path を含む Version 付き配布物とする。

```text
RunnerHost.app/
bin/awop-runner
runtime/bin/node
```

C0 の正式 Manifest と同じ契約を組立結果へ記録する。

- Apple Silicon (`arm64`) 上の macOS 26.x (`darwin`) だけを対象にする。
- Node.js runtime の Version は `24.x.y` とし、事前インストールを要求しない。
- Artifact 名は `awop-runner-<version>-macos-arm64.zip` とする。
- Download URL は `https://awop.app/runner/<artifact-name>` とする。
- checksum は ZIP 全体の `sha256:<64桁の小文字hex>` とする。
- Host の署名 identity は `Developer ID Application` として記録する。

Version、OS／CPU、Node.js major、必須 Path、Manifest、入力 checksum のどれかが不一致なら、ZIP を Release 成功扱いにしない。入力 Path が symlink、必須ファイルが欠落、または `RunnerHost.app` が Directory でない場合も同じ判定にする。

## 入力境界

`assembleRunnerArtifact` へ次の入力を渡す。`hostBundlePath`、`runnerExecutablePath`、`nodeRuntimePath`、`outputDirectory` は明示した絶対 Path とし、生成物の Release Record へは書き込まない。

```ts
{
  version: "1.2.3",
  hostBundlePath: "<explicit RunnerHost.app path>",
  runnerExecutablePath: "<explicit awop-runner path>",
  nodeRuntimePath: "<explicit Node.js 24 path>",
  nodeRuntimeVersion: "24.14.0",
  platform: "darwin",
  architecture: "arm64",
  macosVersion: "26.1.0",
  signatureStatus: "VERIFIED" | "FAILED" | "NOT_RUN",
  notarizationStatus: "VERIFIED" | "FAILED" | "NOT_RUN",
  verificationSource: "APPROVED_EXTERNAL" | "SYNTHETIC",
  outputDirectory: "<explicit output directory>",
  expectedArtifactSha256: "sha256:<optional expected digest>",
  manifest: "<optional complete C0 Manifest>"
}
```

`verificationSource: "SYNTHETIC"` は開発用入力である。署名・notarizationが入力上 `VERIFIED` でも、Synthetic 結果だけでは Release を `READY` にしない。`APPROVED_EXTERNAL` は、別途承認された外部検証で得た結果を引き渡すための入力境界であり、この Script 自身は検証コマンドを実行しない。

## 組立と出力

1. 明示入力を検証する。C0 Manifest が渡された場合は Version、Artifact 名、Download URL、OS／CPU、Node.js 24、notarization 状態、checksum を組立条件と照合する。
2. `RunnerHost.app`、`bin/awop-runner`、`runtime/bin/node` を staging 用の固定相対 Pathへ読み込む。symlink、未対応環境、必須 Path不足は fail-closed にする。
3. 固定 Pathを含む deterministic ZIP を組み立て、ZIP全体の SHA-256 を計算する。
4. `expectedArtifactSha256` または C0 Manifest の checksum がある場合、計算結果と一致することを確認する。不一致なら出力を作成しない。
5. 成功した組立だけを、指定した Output Directoryへ次の3ファイルとして新規作成する。既存ファイルは上書きしない。

```text
awop-runner-<version>-macos-arm64.zip
awop-runner-<version>-macos-arm64.zip.sha256
awop-runner-<version>-macos-arm64.release-record.json
```

checksum ファイルは次の形式で、絶対 Pathを含めない。

```text
sha256:<64桁の小文字hex>  awop-runner-<version>-macos-arm64.zip
```

Release Record には Version、Artifact 名、checksum、対応環境、Node.js 24 Version、必須相対 Path、署名・notarizationの入力状態、Evidence境界、`NOT_PERFORMED` の signing／notarization／Upload 状態だけを記録する。Credential、Token、秘密値、Host名、ユーザー名、Repository Path、Artifactの絶対 Path、Raw Logは記録しない。

## Release 判定

次のすべてが成立した場合だけ、Release Record は `releaseStatus: READY`、Runner は `ENABLED` になる。

- 必須入力と C0 Manifest が一致する。
- ZIP、checksum、Version、OS／CPU、Node.js 24、必須 Pathが検証済みである。
- `signatureStatus` と `notarizationStatus` がともに `VERIFIED` である。
- `verificationSource` が `APPROVED_EXTERNAL` である。

それ以外は、ZIPの組立自体が完了しても `releaseStatus: RELEASE_BLOCKER`、Runner `DISABLED` とする。署名・notarizationが `NOT_RUN` または `FAILED` の場合に、組立結果から `success` へ昇格させない。失敗した入力や必須 Path不足では ZIPを作成しない。

R1 の通常の Synthetic Test は、ZIP構造と fail-closed 判定の確認までを Evidence 境界とする。これは署名済み・notarization済みの正式配布物、実macOS、C1の実機Evidence、Apple Uploadの代替ではない。C1へ引き渡すときは、ZIP、checksum、Release Recordの3者を同じ Versionとして扱い、署名・notarization・OS／CPU・固定Node.js 24・User scopeを別PC側で再検証する。

## 別PCへの引渡しと再検証

別PCへは、同じ Version の ZIP、`.sha256`、Release Record入力の3ファイルを一組として渡す。受取側で次を順番に確認し、どれか一つでも成立しなければ展開・起動・Pairingへ進まず、`RELEASE_BLOCKER`／`DISABLED`を記録する。

1. ZIP名、Release Recordの `version`／`artifactName`、checksumファイルの対象名が一致することを確認する。
2. `shasum -a 256 awop-runner-<version>-macos-arm64.zip` の結果が、`.sha256` と Release Recordの `artifactSha256` に一致することを確認する。
3. `uname -m` が `arm64`、`sw_vers -productVersion` の major が `26` であることを確認する。Intel Mac、macOS 25以前、Windows、Linuxは初期対応環境として扱わない。
4. `codesign --verify --deep --strict --verbose=2 RunnerHost.app`、`spctl --assess --type execute --verbose=2 RunnerHost.app`、`xcrun stapler validate RunnerHost.app` を対象物へ実行し、Developer ID Application署名とApple notarizationの成功を確認する。検証結果のRaw LogはRelease RecordやEvidenceへ転載しない。
5. 展開した `runtime/bin/node --version` が Release Recordにある固定 `24.x.y` と一致することを確認する。別PCへNode.jsを別途導入する手順は追加しない。
6. User scopeだけへVersion付きDirectoryとして展開し、`current`切替とLaunchAgent登録を確認する。`sudo`、root、System-wide install、System LaunchDaemonを使わず、Repository、通常Worktree、Git／AI CLI Credential、他Runnerの状態へ変更を加えない。
7. 検証結果には、Version、checksumの一致／不一致、対応環境、固定Node.js 24 Version、User scope、`READY`／`RELEASE_BLOCKER`、`ENABLED`／`DISABLED`だけを記録する。Host名、ユーザー名、絶対Path、Credential、Token、Pairing Code、Private Key、Raw Logは記録しない。

## 安全側の判定コード

組立結果または Release Recordに記録する理由は固定コードだけにする。代表例は次のとおりである。

| 条件 | 判定 |
| --- | --- |
| `RunnerHost.app` または必須実行物がない | `RUNNER_ARTIFACT_HOST_BUNDLE_MISSING` / `RUNNER_ARTIFACT_REQUIRED_PATH_MISSING`、`RELEASE_BLOCKER`、`DISABLED` |
| Node.js major が 24 でない | `RUNNER_ARTIFACT_NODE_RUNTIME_INVALID`、`RELEASE_BLOCKER`、`DISABLED` |
| Version、Manifest、checksum が不一致 | `RUNNER_ARTIFACT_VERSION_MISMATCH` / `RUNNER_ARTIFACT_MANIFEST_MISMATCH` / `RUNNER_ARTIFACT_CHECKSUM_MISMATCH`、`RELEASE_BLOCKER`、`DISABLED` |
| 署名または notarization が未成立 | `RUNNER_ARTIFACT_SIGNATURE_NOT_VERIFIED` / `RUNNER_ARTIFACT_NOTARIZATION_NOT_VERIFIED`、`RELEASE_BLOCKER`、`DISABLED` |
| Synthetic Inputだけで成立 | `RUNNER_ARTIFACT_SYNTHETIC_EVIDENCE`、`RELEASE_BLOCKER`、`DISABLED` |

これらの判定を解除するために、Scriptから署名資材を取得したり、Appleへ送信したり、配布物をUploadしたりしない。承認済みの外部Evidenceが別Ticketの境界から引き渡された場合だけ、その状態を Release Recordへ反映する。
