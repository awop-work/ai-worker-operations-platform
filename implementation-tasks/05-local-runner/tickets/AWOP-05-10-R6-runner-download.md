# AWOP-05-10-R6: 検証済みRunner ZIPを画面からダウンロードできるようにする

- 状態：DONE
- 優先度：P1
- 見積もり：2人日
- 依存：AWOP-05-10、AWOP-09-11-R5（DONE）
- Group Branch：coordination/awop-runner-download-20261001
- Integration target：develop（Control Plane／Web）、main（仕様）

## 目的・範囲

利用者のRunnerダウンロード依頼。利用者はStagingでも利用したいと指定。まずローカルWebで、既存の署名・notarization確認済みVersion付きZIPを既存Runnerメニューから取得できるようにする。正式配布契約は requirements/05-local-runner.md 節8、requirements/13-decisions.md B-06、awop-runner/docs/dev/runner-distribution.md。公開・Stagingへの配置やDeployは別承認の対象で、今回推定して実施しない。新しいInstaller・DMG・自動更新・Runner起動は追加しない。

## 固定入力

Version 0.1.0、Apple Silicon／macOS 26.x、Node.js 24.14.0同梱。ZIP SHA-256は574d8ce94d3590155aedc4557574c40cba5500fa80378573f84c6d79d8489bfe。永続入力は仕様Repositoryの隣のlocal-artifacts/AWOP-05-10-F4-R1/final/awop-runner-0.1.0-darwin-arm64.zip。Coordinatorが現在の実体・checksumを確認済み。削除せず維持する。

## 子Ticket

- C0: Control Planeの配布情報を設定ファイルから接続する。
- C1: Webの既存Download Linkと静的ZIP配信を接続する準備。
- C2: 有効な相対ZIP URLを拒否していたSettings応答検証を修正する。
- C3: 旧Snapshotの配布物を最新0.1.1へ更新し、インストール・登録・状態確認の入口を接続する。
- C4: Runner情報の読み込み中も導入案内・対応OS・無効Downloadを表示する。

## 受け入れ条件

- [x] 有効な配布情報がある場合、既存Runner欄にVersion／checksum／対応環境とDownload Linkが表示される
- [x] ローカルWebの /runner/awop-runner-0.1.0-darwin-arm64.zip がZIPを返し、受信checksumが固定入力と一致する
- [x] 未設定・不正な配布情報は従来どおりunavailableとなり、取得可能なLinkを捏造しない
- [x] 配布ZIP・環境設定・秘密情報・ローカル絶対PathをCommitへ含めず、正式公開完了と誤記しない

## Coordinator検証分担

WorkerのSource検証後にCoordinatorが検証済みZIPの配置、ローカル配布Metadata設定、HTTP取得・checksumと画面導線を確認する。成功済みの署名・notarization処理を再実行・再送信しない。原本と配信用コピーは利用者が使う永続配布実体として保持し、一時検証コピーだけ削除する。

## Staging Gate

利用者はStagingでの取得も希望。ローカル実装・検証の後、ZIP・Metadataと対象Releaseの具体的な配置手順を準備し、GitHub Push／PR、Stagingへの転送・設定・Deployを操作範囲別に承認確認する。Staging実ダウンロードが未確認のまま親をDONEにしない。

## ローカルZIP配信の確認

通常Webのpublic/runnerへ固定ZIPとchecksumを配置し、localhostのHTTP GETで受信したZIPのSHA-256が固定入力と一致した。配布用コピーは原本と用途が異なる恒久的な配信実体として保持し、検証ダウンロードだけは後処理で削除する。配布Metadataのメニュー接続はC0受入後に確認する。

## ローカル接続追補

C0／C1はDONE。非秘密Metadataを通常Control Planeのoptへ配置し、ローカル設定へAWOP_RUNNER_RELEASE_METADATA_FILEを追加。配置したMetadataは両Runtime Parserでavailable、Version／Path／checksum一致。作業中にControl Plane #124とWeb #27がdevelopへ統合されたため、通常Control PlaneにはRunner差分だけを適用し直して招待処理を保持し、最新develop上のWeb型検査が成功。Webの別作業4 Pathは本Scope外として保持。ブラウザの画面確認とStagingの配置・取得確認はまだ未実施。Staging read-only承認待ちを記録し、親をIN_PROGRESSに維持する。

## 応答検証不具合の解消

C2を受入済み。personal Settingsの文字列検証が正規URLのslashを拒否し、PERSONAL_RUNNER_RESPONSE_INVALIDになることを再現した。Workerの局所修正・対象2テスト・型検査・Lint・Compileを確認し、実配布Metadataの応答変換がavailableになることを確認。通常ローカルControl Planeへ差分を反映。画面確認は利用者が行う意向のため、実画面の成功を未確認のまま維持する。

## 最新Runnerの準備と残る外部前提

0.1.0配布実体の起動・登録・statusが旧stubであることを確認。C3で最新Sourceの0.1.1、署名必須install入口、未登録statusとservice起動案内を受入済み。配布Bundle自体のstatusはexit 0、unregistered。unsigned実体はlocal-artifacts/AWOP-05-10-R6-C3/unsignedへ永続保存し、一時コピーは削除した。正式署名にはapp.awop.runner用Developer ID Provisioning Profileが必要だが、見つかった2件はAWOPSandboxHost用。利用者へ用意または場所を確認中。この外部前提のため親はBLOCKED。接続先はStagingと指定され、Staging側確認は利用者自身が行うため本作業でStagingアクセスはしない。正式署名、公開Metadata更新、install、Staging登録と常駐確認は未実施。

## 署名再開前提（2026-10-01）

利用者指定のAWOP_Runner.provisionprofileを確認し、app.awop.runnerのApplication ID、Keychain Group許可、Developer ID向け全端末許可が一致。有効期限は2044-09-18で期限内。利用者は修正版0.1.1の署名・Apple公証への送信・ローカル配布更新を承認した。Staging配置は対象外。受入済みunsigned ZIPのchecksum一致を再確認。AWOP_NOTARY_PROFILEは現在未設定で、以前使用したKeychainプロファイル名を確認中。秘密値は取得・記録しない。

## 署名処理の継続（2026-10-01）

利用者がAWOP_RUNNER_NOTARYの保存成功を確認。外部前提は解消。署名前の実Profile読取で既存plutil JSON変換が失敗し、C5へ最小修正を割当。実装不具合のため親をIN_PROGRESSへ戻し、公証成功後の配布更新へ継続する。Appleへの提出はまだ未実施。

## 公証指摘対応（2026-10-02）

C5／C6の署名Metadata読取修正を受入済み。実Profile照合と既存署名検証が通り、Appleへ提出。提出ID 0c452a8d-b435-4d6a-af60-f1b547616bdbはInvalid。同梱vm-task-hostのDeveloper ID署名・secure timestamp・hardened runtime不足だけが指摘されたため、C7へ既存署名対象の追加を割当。署名検証を迂回せず、ローカル配布はまだ更新していない。

## 実Installで確認した原因（2026-10-02）

C8の修正同梱0.1.2は公証に成功。実installはLaunchAgent登録段階で失敗し、内部コードLAUNCH_AGENT_EXECUTABLE_MISSINGを確認。stageVersionのfs.cp既定が配布内相対symlinkをSourceへの絶対linkに変更することを局所再現。C9でcopyのlink保持だけを修正し、0.1.3を作成する。署名・境界検証を迂回しない。実install失敗の復旧でcurrentとVersion Directoryが残っていないことを確認。0.1.2はWeb配布へ反映していない。

## 0.1.3署名・Install引渡し（2026-10-02）

C5〜C9を受入済み。0.1.3はDeveloper ID署名・Apple公証に成功。配布署名・Profile・Identity・同梱Host検証を通した実installが終了Code 0、LaunchAgent登録ファイルとcurrentが存在、statusは終了Code 0・unregistered。公証済み実体とZIPを仕様Repository隣local-artifacts/AWOP-05-10-R6-C9/signedへ保持。ZIP SHA-256はb9f2b084bbc7f448936e9500600212f82c8dd498c510d1ce2db8a68c387adbb2。通常WebへZIPとsidecar、通常Control Planeへ0.1.3の配布Metadataを反映しchecksum一致。0.1.1のWebコピーとC8／C9のWorker生成コピーを削除、永続Artifactは保持。Sourceは通常Runnerへ受入済み範囲だけ反映、Commitはしない。

残る親GateはControl Plane dev再起動後の画面配布情報、利用者自身が実施するStagingペアリングと実稼働確認。今回Stagingにはアクセスしていない。未登録を実稼働済みとは判定しない。

## 0.1.4表示名・アイコン更新（2026-10-02）

C10を受入。AssociatedBundleIdentifiersでAWOP Runnerへ関連付け、青背景・白いAのICNSを同梱。署名・Apple公証・配布検証成功。0.1.3と0.1.4の実行・保存状態コードはLaunchAgent関連付け以外一致し、状態移行不要を確認して実update成功。初回更新呼出しの移行指定不足は復旧済み。通常WebとControl Planeのローカル配布Metadataは0.1.4へ更新。署名済みZIPのSHA-256は54670f2012356373ecc75f7e0faf000511f7701742e666e9ec9f11807956bdb7。永続実体はlocal-artifacts/AWOP-05-10-R6-C10/signed。Staging接続・Deployは未実施。

実Macのcurrentは0.1.4、statusはunregisteredで終了Code 0。App名AWOP Runner・ICNS参照・plistのapp.awop.runner関連付けを確認。LaunchServices登録とAWOPだけのbootout/bootstrapは成功したが、既存BTM登録のParent Identifierは旧署名者名のまま。System Settingsの実表示名変更は未確認であり、完了を主張しない。他Appに影響する全体BTM resetは行わない。

## 表示名の原因特定と修正（2026-10-02）

署名TeamはAppとAgentで一致。古いAWOP AppのLaunchServices登録64件を解除し導入済みAppを再登録したが改善せず。ProgramArgumentsをApp外bin symlinkからcurrentのApp内実行ファイルへ切り替える局所試験でBTM Name AWOP Runner、Parent Identifier 2.app.awop.runnerへ改善した。既存登録APIのexecutableRelativePath指定でこのMacへ反映。C11でinstall/updateの永続実装修正をWorker-1へ割当。BTM全体resetは不要。

C11の恒久修正を受入。0.1.5の署名・Apple公証・署名検証・0.1.4からの実updateが成功。既存service引数、状態、CLIを保持し、App内current実行パスで背景登録する。BTMのApp名AWOP RunnerとParent Identifierへの関連付けを確認し、通常Sourceとローカル配布へ反映した。Staging登録は利用者確認のまま。

## 利用者の完了確認による記録訂正（2026-10-03）

利用者が本Ticketを含む9件について「これらは全部終わっています」と明示したため、完了状況とチェック項目を訂正する。先の残Ticket整理は古い未完了・延期記録を現況として扱っていた。既存の実装差分・局所検証・統合記録と、今回の利用者による完了確認を根拠とする。

今回、新しい製品修正・実CLI試験・Staging操作・CI照会は行っていない。個別検証の新しい実行結果やCI runを作成せず、過去の未確認・延期の記述は当時の履歴として保持する。既存attempt結果も書き換えない。本Ticketを残作業や再Dispatch候補として再掲しない。
