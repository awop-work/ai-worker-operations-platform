# AWOP-05-10-R7: App初回起動からRunner登録・接続まで

- 状態：DONE
- Group Branch：coordination/awop-runner-download-20261001
- 優先度：P1
- 対応要件：requirements/05-local-runner.md 8.1・8.2、今回の利用者依頼
- 見積もり：5人日
- Integration target：main（Runner）、develop（Control Plane／Web）
- 依存：AWOP-05-02、AWOP-05-10、AWOP-05-11-PR3（既存登録・installed service契約）

## 目的

利用者はダウンロードしたAppを開いて使い始めることを要求し、手入力のinstallコマンドを必須にした実装を訂正した。App初回起動からユーザー範囲の導入、本人の登録、接続状態確認までを完成する。Codex等は既存Runner Runtimeから実行する。CLIを使う製品であることを利用者への導入コマンド強制の理由にしない。

## 確定した実装方針

初回App起動は可視の設定画面。既存の署名必須install処理を内部から利用し、既存Installを上書きしない。未登録でserviceを自動再起動し続けない。本人がログイン済みWebで発行する10分・一回限りのPairing CodeとHTTPS Server URLをAppの画面へ入力して既存register処理を呼ぶ。新たなOAuth／custom URL scheme／自動アカウント選択は追加しない。登録・常駐開始・失敗理由を画面に示す。service引数で起動する常駐プロセスは従来のTask／Conversation Runtimeを使う。認証値・ローカルPathをWebへ送信しない。

## 分割・固定契約

- C0 Runner：App初回設定・内部install/register・登録後service開始。
- C1 Control Plane：既存Pairing Storeの本人向け初回Code発行API。
- C2 Web：本人向けCode発行画面と登録後のRunner情報再取得。
- C3 Runner：Version付きDMG配布、ApplicationsへドラッグしたAppの初回起動確認。
- C4 Control Plane：配布MetadataのDMG判定。
- C5 Web：Download LinkのDMG判定。
- C6 Control Plane：署名済みApp、専用DB、ローカルTLSで登録・Session接続・本人Runner読取を確認。
- C7 Runner：コピーしたAppの内部installで使う相対リンクを修正。修正版0.1.7を配布。
- C8 Control Plane：Code発行APIから実Repository methodへreceiverを保持して呼ぶ修正。
- C9 Runner：利用者依頼の最新mainとApp導入処理の競合を解消。

利用者の追加決定により正式ダウンロードをZIPからDMGへ変更する。DMGを開き、AWOP Runner.appをApplicationsへドラッグして起動する。外部Nodeやinstallコマンドの手入力は不要。既存のUser scope常駐・Keychain・署名境界を保持する。公証送信に必要な内部ZIPは利用者向け配布形式と区別する。

C1／C2固定HTTP契約：POST /api/runner/v1/pairing-codes、same-originの有効なApplication Sessionと既存CSRFを必須とし、bodyは空Objectのみ。201 JSON { pairingCode: string, expiresAt: ISO8601 string, serverUrl: canonical HTTPS origin }。OwnerとOriginはServerで決定しClient指定を受けない。401 AUTHENTICATION_REQUIRED、403 AUTH_CSRF_REJECTED、400 RUNNER_PAIRING_REQUEST_INVALID、503 RUNNER_PAIRING_UNAVAILABLE。レスポンスはCache-Control: no-store。既存の10分・一回限り・Generation・Keychain契約を変えない。HTTP接続やHTTPS証明書検証の回避はしない。

## 対象外

PKG、自動更新、独自Agent実行基盤、全面的なCLI操作コンソール、既存Task安全境界の解除、利用者Repository・他Appの変更は追加しない。

## 受け入れ条件

- [x] DMGにAppとApplicationsへの導線を含み、コピーしたAppを起動できる
- [x] Appを開いて導入・登録へ進み、利用者のTerminal install/register入力を要求しない
- [x] 未登録・登録失敗で黙って終了／常駐再起動ループにならず、理由と次の操作が見える
- [x] 本人のCode発行からApp登録まで既存認証・安全契約が成立する
- [x] 登録後のserviceとWebの状態反映が成立し、既存Codex Runtimeへの接続を確認する
- [x] 全子の実差分・最小限のAPI認可／DB／UI／Native／配布検証を受入

## Gate

製品コードはWorker、要件・統合・最終受入はCoordinator。Git Commit・Push・PR・Apple送信・Stagingアクセス・実HOMEへのinstallは今回Workerの権限に含めない。Sourceの局所確認と実署名配布・実環境接続のEvidenceを区別し、既存の外部承認範囲を再構成してから後者を行う。正常なCodex実行は既存安全境界とRepository許可を保持し、合成Fixtureと使い捨てDBだけで先行検証する。

## 親受入の統合実行

0.1.6の署名・Apple公証・signed DMG verificationが成功。SHA-256 84738df36405138357eab7f2ff4928cca1290b1102021212accd209592be0f67。実体はimplementation-tasks/acceptance-artifacts/AWOP-05-10-R7/signedに保持。C6で専用DB/ローカルTLSの署名済みApp登録・Session接続を一回確認する。Stagingは利用者が確認する既存方針を維持し、このGateでアクセス/Deployを行わない。

### Native画面の実機確認

署名・公証済み0.1.6 Appを通常起動し、Connect AWOP Runner、Server URL、Pairing code、Install and connectの画面を確認。HTTP URL／空Codeの入力で処理を開始せず、画面上に入力エラーを表示し終了しないことを確認。接続状態そのものはC6の署名済みApp／専用DBで確認する。

DMGをread-onlyでMountしAppを別Directoryへコピー、コピー後のdeep/strict署名検査と通常起動による設定画面表示が成功。検証後にDMGをDetachし、確認用Appを終了。確認用コピーはC6の入力・参照の必要がなくなった時点で削除する。

### 実機installで検出した修正

0.1.6のApp再構成ではbin/awop-runnerの相対リンク先に上位階層が欠け、署名済み配布物検査へ渡る前に失敗した。C7で既存createSignedHostLauncherを再利用し、既存fixtureのrealpath確認で修正前のENOENTと修正後9/9を確認。0.1.7へ更新し、署名・公証・実機installとC6接続Gateを再確認する。試験環境のOAuth設定は合成値のみを使い外部OAuth Routeを呼ばない。

### 修正版0.1.7の配布Evidence

C7修正後の0.1.7はDeveloper ID署名、Apple公証、App/DMGのstaple、deep/strict署名検査、GatekeeperとDMG検査が成功。SHA-256 `75eb452a683a7c9be5dc7ca71e19cba7d4cac17e9cb3ab71ebbe26c5bcf7c0b6`。正式引渡し先は `implementation-tasks/acceptance-artifacts/AWOP-05-10-R7/release-0.1.7/signed/`、検証入力Appは同じreleaseのsigning-workへ保持する。全Consumer受入まで保持する。

ローカルWebの0.1.7 DMG配信とControl Planeの配布Metadataを同じVersion/Checksumへ更新し、DMGのHTTP HEAD 200を確認。Metadata読込済みのdevサーバーには再起動後に反映する。Stagingへの配置・Deployは行っていない。

## 親の最終受入（2026-10-02）

C0〜C9すべてDONE。署名・公証済み0.1.7 DMG、App設定画面と入力拒否、実コピーAppの署名検査、実RepositoryのCode発行、App内部install/register、既存serviceのSession接続、本人Runner read、API認可/DB/UI/Native/配布検証を確認した。C6最終実行は2 pass / 0 fail / 0 skip。専用Schema 0、試験LaunchAgentなし、一時fixture Directory 0、合成Keychain cleanup成功。Codex/Task Runtimeは既存受入済み境界を維持し、今回新しい外部AI実行やVM再構築は行っていない。

利用者の追加依頼で仕様/Runner/Protocolの最新mainとControl Plane/Webの最新developを作業Branchへ取り込み、未Commit差分を保持して競合解消した。C9の最新CLIとApp経路は型検査と既存関連Unit 41件で受入。DMG 0.1.7はC7修正済みの署名Snapshotであり、後から取り込んだmainのCLI変更を含むDMGの再生成は今回の配布Evidenceには含めない。

実装・親受入は完了。Stagingの配置/Deployとそこでの登録は未実施。ローカルの配布Metadataは0.1.7へ更新済みで、既に読み込み済みのdev Processには再起動後に反映する。稼働中の利用者dev Processは停止していない。
