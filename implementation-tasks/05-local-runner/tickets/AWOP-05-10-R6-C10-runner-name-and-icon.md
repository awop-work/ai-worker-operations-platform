# AWOP-05-10-R6-C10: Runnerのバックグラウンド表示名とアプリアイコン

- 状態：DONE
- 優先度：P1
- 見積もり：1人日
- 親：AWOP-05-10-R6
- 所有Repository：awop-runner
- 依存：AWOP-05-10-R6-C9（DONE）
- Group Branch：coordination/awop-runner-download-20261001
- Integration target：main（Runner）

## 目的・利用者依頼と確認済み原因

利用者がシステム設定で表示されるKazuya AkehiをAWOPの名前へ変更し、アプリアイコンも設定するよう依頼した。現在のBackground Task登録はName awop-runner、Developer NameとParent Identifierが署名者名。LaunchAgentにAssociatedBundleIdentifiersがなく、Apple公式文書の説明どおり署名者名にfallbackしている。CFBundleNameは既にAWOP Runner。

根拠：https://developer.apple.com/documentation/servicemanagement/updating-helper-executables-from-earlier-versions-of-macos

## Write Scope

- `src/installation/launch-agent.ts`
- `src/installation/launch-agent-plist.ts`
- `packaging/release.ts`
- `assets/runner-icon.svg`
- `assets/runner-icon.icns`
- `tests/unit/awop-05-04-launchagent.test.ts`
- `tests/unit/runner-release-entrypoint.test.ts`
- `package.json`
- `package-lock.json`
- `node_modules/.cache/awop-05-10-r6-c10/`

## 範囲・制約

生成LaunchAgentに固定Bundle ID app.awop.runnerのAssociatedBundleIdentifiersを追加し、Parserの既知field検証も対応する。公開済み旧plistによるupdate/unregisterを壊さないため、関連付けがない既存plistも必要最小限で読めるようにするが、任意の別Bundle IDは許可しない。Label・ProgramArguments・署名・実行境界・再接続など実行動作は変更しない。Developer ID証明書名は変更しない。新しいSMAppService基盤やプロセス名変更は不要。

既存ブランド画像は見つからないため、落ち着いた青系背景に白いAの簡素なAWOP RunnerアイコンをSVGで作成し、macOS標準ToolだけでICNSに変換する。小サイズでも判別でき、不要な装飾を付けない。配布AppのResourcesへcopyし、Info.plistのCFBundleIconFileを設定する。外部画像生成・依存取得は不要。手書きTooling Sourceを新設する場合はTypeScriptのみ、不要なら新設しない。

Versionは0.1.4。既存C3〜C9の差分を保持。製品動作変更、通信先変更、Apple送信、実署名、Keychain、利用者HOMEへのupdate、CommitはWorkerが行わない。Coordinatorが署名・公証・実updateとSystem Settings登録を検証する。

## 受け入れ条件

- [x] plistがRunner Bundle IDと関連付けられ、旧plistの更新・解除と厳格な境界検証を保持する
- [x] AppにICNSを同梱しInfo.plistが参照、アイコンが小サイズで判別できる
- [x] 対象型検査・必要最小限の既存plist検証・Build・unsigned配布検証に成功する
- [x] 0.1.4 Artifactをchecksum付きで引き渡す

## Handoff

同じ既存Node Runtimeを使い、node_modules/.cache/awop-05-10-r6-c10へArtifactを作る。Coordinatorが仕様Repository隣local-artifacts/AWOP-05-10-R6-C10へ永続保存する。今回依頼は表示名・アイコンだけ。署名16件やinstall6件の反復は不要、変更したplist parser/serializerとicon配線の近い既存検証だけ実行する。macOS Toolでのasset変換がWorkerのsandboxで不可能ならSource SVGを返し、Coordinatorが同じmacOSで変換する。

## Attempt 1からの継続

partialを回収。CoordinatorがmacOS標準Quick Look・sips・iconutilでSVGをICNSへ変換し、1024px描画を目視確認した。入力ICNSは仕様Repository隣local-artifacts/AWOP-05-10-R6-C10/input/runner-icon.icns（119983 bytes）。Workerはこれをassets/runner-icon.icnsへcopyしてBuild・unsigned配布検証・Artifact生成へ継続する。同じSourceで成功済み16件や全体型検査を繰り返さず、Buildと配布構造／icon参照・checksumを確認する。手書きSwiftの一時変換Toolは製品Sourceへ含めない。

## Coordinator受入

Attempt 2を回収。通常Runnerとの比較で変更は名前の関連付け・アイコン・0.1.4に限定され、C7の署名検証は保持されている。既存16件、Build、unsigned配布検証が成功。Artifactをlocal-artifacts/AWOP-05-10-R6-C10/unsignedへ永続保存しSHA-256 e0d96d441e8c98eedd7a539c8053da97f451bec8676f7e148c9f75cb17ea3135を照合した。実署名・公証・Mac更新は親の配布工程として継続する。

## 実配布更新結果

0.1.4は署名・Apple公証・配布検証・Mac updateに成功。App名、ICNS同梱、LaunchAgent関連付けを確認。既存macOS BTMレコードは再登録後も署名者名を保持しており、System Settings実表示名の変更は親Ticketに残る。全体BTM resetは実行しない。
