# AWOP-05-10-R7-C3: DMG配布とApplicationsからの起動

- 状態：DONE
- Group Branch：coordination/awop-runner-download-20261001
- 優先度：P1
- 親：AWOP-05-10-R7
- 所有Repository：awop-runner
- 対応要件：requirements/05-local-runner.md 8.1・8.2、利用者によるDMG変更決定
- 見積もり：1人日
- 依存：AWOP-05-10-R7-C0

## 目的

今回の継続は未完了のdistribution/manifest.ts・verifier.ts・index.ts・Signing Integration fixtureのDMG化と、packaging/release.tsのイメージ容量算出/HFS+指定の修正。過去のScope不足は解消済みであり下記Write Scopeを利用する。成功済みの全面Testを繰り返さず、今回変更した境界だけ検証する。実DMG生成はCoordinatorが担当する。

正式な利用者向け配布をVersion付きDMGへ変更する。DMGにはAWOP Runner.appとApplicationsへのリンクを置く。利用者はAppをApplicationsへドラッグし、そこから起動してC0の初回設定を行う。外部Nodeや手入力installを要求しない。既存署名・公証・Keychain・User LaunchAgent境界を保持し、DMGの読取専用VolumeやコピーされたAppから既存内部installを呼べるよう必要最小限に調整する。manifestや固定Node等の必要入力をAppから欠落させない。管理者権限をアプリ自身から要求しない。Applicationsへの書込権限がない場合はユーザーのApplicationsを案内する。

既存release toolingを使い、新しい依存・PKG・自動更新は追加しない。Apple公証用の内部ZIPは必要なら維持できるが正式DownloadはDMG。戻り値、checksum、manifest、検証、文書を実際の配布形式へ合わせる。既存未Commit成果を保持する。実署名・公証送信・ユーザーApplicationsへのコピー・Web公開ファイルの置換はCoordinatorの最終GateとしWorkerが実行しない。

## Write Scope

- `packaging/release.ts`
- `.github/workflows/ci.yml`
- `.github/workflows/runner-release.yml`
- `distribution/verifier.ts`
- `distribution/manifest.ts`
- `tests/integration/awop-05-10-c0-distribution-signing.test.ts`
- `distribution/index.ts`
- `tests/unit/awop-05-10-c0-distribution-signing.test.ts`
- `src/installation/installation-lifecycle.ts`
- `src/runtime/runner-onboarding.ts`
- `native/runner-host.swift`
- `native/runner-onboarding.swift`
- `package.json`
- `README.md`
- `docs/dev/runner-distribution.md`
- `tests/unit/runner-release-entrypoint.test.ts`
- `tests/unit/awop-05-10-r7-dmg-distribution.test.ts`

## 受け入れ条件

- [ ] Version付きDMG生成とSHA-256出力が成立しAppとApplicationsリンクを含む
- [ ] DMGからコピーしたAppが固定Node・必要manifestを解決しC0の初回設定へ進む
- [ ] 利用者向け手順がDMG→Applications→App起動で統一されTerminal installを要求しない
- [ ] 型検査と配布境界の最小検証に成功し実署名・公証・実コピー等の未検証Gateを明示

## 制約・Handoff

C0とScopeが重なるためC0回収・受入後にDispatchする。正式Ticket／Summary変更・Commit・外部取得・Apple送信・ユーザーHOME／Staging変更は禁止。成果の恒久保管・署名済みDMGの配信URLとWeb/Control Plane metadata照合はCoordinatorが行う。DMG生成が実行環境の制限でできない場合は原因と実行Commandを引き渡し、業務Blockerにしない。

## attempt 1回収後の限定継続

DMG生成実行はCoordinatorがsandbox外で担当するため再試行不要。ZIP専用のCI/release workflowと公開Metadata検証をScopeへ追加した。現行0.1.6の正式downloadをDMGへ揃え、SHA-256・artifact handoffと検証Commandを更新する。新規依存や不要な互換Layerは追加しない。公証用内部ZIPは維持可能。要件13のZIP/DMG除外は利用者の明示決定に従いCoordinatorが改訂する。既存20件成功を全面再実行せず、変更したMetadata拒否/許可とCI設定の最小確認だけ行う。

## attempt 2回収と実DMG生成結果

CI/release workflowのDMG化と対象19件成功、YAML解析成功を確認。追加Scopeはdistribution/manifest.tsと既存Signing Integration fixture。公開形式と呼出元をDMGで揃える。
Coordinatorはsandbox外で生成を実行したがhdiutilがDMG内node/bin/nodeコピー時に容量不足で失敗。ホストは322GiB空き、payloadは117MiBのためMac本体不足ではなく生成Volumeの自動見積もり不足。packaging/release.tsで十分な容量とファイルシステム設定を指定する最小修正を行う。容量に安全な余白を取り巨大な固定容量や外部依存を追加しない。実DMG生成はCoordinatorが再実行するのでsandbox内の反復試行は不要。

Coordinator診断: 同じApp payloadにhdiutil create -fs HFS+ -size 512mを指定するとDMG生成成功。固定512mをそのまま製品へ埋めず、payloadサイズと余白から十分な容量を算出する方針で修正する。診断DMGは正式署名配布ではない。

## 永続Artifact引渡し先

Coordinator生成の0.1.6 DMG・SHA-256・配布Directoryはimplementation-tasks/acceptance-artifacts/AWOP-05-10-R7/unsignedへ保存する。親の実署名・公証・配信/接続GateのConsumer受入まで保持し、一時診断DMGとは区別する。署名済み最終成果は同Groupのsignedへ保存する。

## 実DMG検証の追加修正

Coordinatorが修正済みbuildから実payloadのDMG生成/検証を実行したところ、verifyRunnerDmgのfinallyでvolume Directory削除がEBUSYとなった。mount後のverificationが失敗しdetach失敗がcleanupに隠れた可能性を切り分ける。検証対象は明示した一時mountだけとし、他Volumeや利用者Appを触らず、detach成功を確認後に今回一時Directoryを削除する。失敗時は元のverification/detachエラーを上書きせず安全な種類と実行段階を返す。強制detachで他処理を止めない。実DMGはCoordinatorが再実行、sandbox内反復は不要。

## Coordinator局所受入Evidence

修正済みBuildから実App/固定Nodeを含む0.1.6 unsigned DMG生成とverifyRunnerDmgを実行し成功。checksum sidecar、Applications link、内包manifest/App/NodeとJIT検証、読取mount、detachとcleanupが成立し、hdiutil infoで残存imageなしを確認。SHA-256は8d6ee8c8ebf18d53739d53eb2a740860bfc7fd1bc6f43a170c70b389b1e75da8。上記永続引渡し先に実体とsidecar/配布Directoryを保持。型検査、Metadata/DMG対象17件とIntegration3件、cleanup対象5件と実差分を確認。署名/公証済み配布・Applications実コピー/登録/接続は親のGateとして保持し、unsigned成功を正式配布成功とは扱わない。
