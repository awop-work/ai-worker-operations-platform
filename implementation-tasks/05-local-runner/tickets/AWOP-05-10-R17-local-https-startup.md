# AWOP-05-10-R17: ローカルHTTPS起動を既存開発手順へ接続する

- 状態：DONE
- 優先度：P1
- 見積もり：1人日
- 対応要件：requirements/05-local-runner.md のHTTPS通信、requirements/10-deployment-and-quality.md の開発起動
- 依存：AWOP-10-10-R3（DONE）、AWOP-05-10-R16（DONE）
- 所有Repository：ai-worker-operations-platform
- Environment Profile：none
- Group Branch：coordination/runner-setup-copy-20261002
- Integration target：main
- Base：main `2f9676ca`とCoordinator所有の正式Ticket記録

## 目的と確認済み原因

利用者の登録コード発行は実POSTで503。APP_BASE_URLがHTTP loopbackで、既存のRunner transportがUNAVAILABLEとなる設計と一致した。HTTP登録の例外を作らず、利用者が作成したmkcert証明書を使うHTTPS起動を開発入口へ追加する。Coordinatorは証明書の有効期限、localhost・IPv4／IPv6 loopback SAN、MacのSSL信頼成功を確認済み。

## 動作

- 一度の明示的な `make local-https` でHTTPS設定を準備し、以後 `make dev` でWebの公開入口を `https://127.0.0.1:3000` とする。Control Planeの内部Listenは従来のHTTP loopback 3001を維持する。既存HTTP設定は引き続き起動できるが、HTTPS設定時にHTTPへ黙ってfallbackしない。
- 証明書の既定位置は利用者HOMEの `.local/share/awop/https/localhost.pem` と `localhost-key.pem`。CLIで証明書／秘密鍵の別Pathも指定できる最小の入口を用意してよい。Path設定はGit対象外の `.env.https.local` 等へ置く。証明書・鍵そのものをRepositoryへコピーしない。
- HTTPS設定でControl PlaneとWebの `.env.local` のAPP_BASE_URLだけを同じHTTPS originへ揃える。既存のDB・HMAC・OAuth・その他の内容を保持する。通常の `local-config` がHTTPS loopback originを正しく検証し、HTTPへ戻さない。
- 書込み前にRepository、既存設定の整合、証明書の期限・対象IP／Host・秘密鍵との一致・読み取り可能性を確認する。秘密鍵は通常Fileで権限を絞ったものを使う。失敗時に秘密値やファイル内容を出力しない。複数設定の更新失敗は元の内容へ戻し、中途半端な切替を残さない。
- WebのHTTPS起動には既存Next.jsの `--experimental-https` と証明書／秘密鍵指定を用いる。秘密値をshellへ展開しない。実在するCommandで起動し、終了・exit codeを維持する。
- OSへのCA登録、証明書生成、依存Install、外部接続は行わない。HTTPS未準備／証明書不正は具体的な短い設定Errorとし、証明書検証を無効化しない。
- READMEに証明書作成後の設定・起動・HTTPS時のOAuth callback URLを局所追記する。別の古い機能説明全体の整理はしない。

## Write Scope

- Makefile
- README.md
- package.json
- scripts/local/setup-local-environment.ts
- scripts/local/setup-local-environment.test.ts
- scripts/local/configure-local-https.ts
- scripts/local/configure-local-https.test.ts
- scripts/local/start-local-web.ts
- scripts/local/start-local-web.test.ts

## 受け入れ条件

- [x] 明示切替後のmake devが証明書を使いWebをHTTPS、内部Control Planeを従来のHTTP loopbackで起動する
- [x] 同一HTTPS originの設定を保持し、秘密値・既存設定を上書きせず、更新事故を復元する
- [x] 欠落・期限切れ・不一致・対象外証明書を拒否し、HTTPSからHTTPへfallbackしない
- [x] 既存HTTP開発の起動と既存local-configの検証を維持する
- [x] 型検査・局所Test・diff checkが成功し、実GitHub・通常DBを操作しない

- [x] CoordinatorがHTTPS側の認証後に実登録コード発行成功を確認する

## 検証とCoordinator分担

awop-typescript、choose-effective-testsを使う。使い捨てのWorkspaceと合成Certificate FixtureでHTTPS切替、元設定保持、失敗と起動引数を確認する。既存 `npm run local:test` と局所Commandを使い、手書きJavaScript Sourceを加えない。Fixtureの秘密鍵は合成のテスト用として一時生成し、実利用者の鍵を読まない。Coordinatorが実設定の切替・プロセス再起動・実HTTPS Healthと発行APIを確認する。外部OAuth設定変更はWorkerの範囲外。

## 開始Gate

Workerは全員IDLE。Specの対象Sourceはcleanで、既存dirtyはCoordinatorの正式Ticket・進捗記録だけ。R18はRunner Nativeだけを所有しScopeは重複しない。既存Group Branchを維持する。Commit／Push／PR／Deployは依頼に含まない。

## attempt-02: Coordinator統合で判明した修正

通常Webの既存 `.gitignore` は `.env` と `.env.local` を個別指定している。HTTPS実装がWebにも文字列 `.env*` の完全一致を要求したため、Git対象外の既存 `.env.local` が安全に設定されている実環境で事前検証を拒否した。実設定は未変更、同じTicketの実装不備として継続する。

Webの実際の対象File `.env.local` が既存規則で除外される場合を認める最小の修正を行う。既存Webの `.gitignore` や他Repositoryは変更しない。Specの新HTTPS設定とControl Planeの既存規則の保護は維持する。局所Fixtureを通常Webと同じ個別ignore規則にした回帰Caseで切替成功と元設定保持を確認し、必要な範囲だけ再検証する。事前検証の失敗は既存設定を書き換えず、秘密値・絶対Pathを出さない。

## Coordinator実環境確認

attempt-02のReportと差分を確認して回収。通常Webと同じ個別ignore規則の修正前失敗、修正後17Test／型検査／diff check成功を確認した。実 `make local-https` が成功し、切替前の私的backupと比較してControl Plane／WebともAPP_BASE_URL以外の全設定保持を確認した。続く `make dev` はWeb HTTPS 3000と内部Control Plane HTTP 3001でReadyとなった。固定Node 24.14.0のsystem CAを使い、証明書検証を有効にして両Health APIと実導入ページが200。ブラウザーでもHTTPS画面に警告なしで到達した。

実登録コード発行POSTは従来503から401へ変わり、画面はログイン状態の確認を案内する。HTTPS側のユーザーSessionが未認証のため、ログイン後の実発行成功は未確認。GitHubへのログイン確認は外部接続の承認範囲を確認してから進める。OS信頼設定、DB、Credential内容、外部OAuth設定は変更していない。Ticketは最終発行確認までIN_PROGRESSを維持する。

## GitHubログイン確認の結果

利用者の継続指示後、HTTPS側の既存GitHubログインを開始した。ローカルstart APIは302で応答したが、GitHubはHTTPS callbackが対象OAuthアプリに関連付いていないとしてInvalid Redirect URIを返した。戻り先は `https://127.0.0.1:3000/api/auth/github/callback`。この外部OAuthアプリのcallback設定更新が実ログイン・登録コード発行確認の前提であり、製品CodeのHTTP例外やTLS検証解除で迂回しない。

## Coordinator最終受入

利用者がGitHub OAuth設定をHTTPSへ変更した。実設定画面でHomepage URLとcallbackがローカルHTTPSの値であることを確認し、利用者が保存した設定から既存ログインを再実行した。start APIは302、callbackは303で成功し、ローカルAWOPへログインできた。元の対象Projectの導入手順で0.1.9のDownload Linkが表示されることを確認した。

実画面の「登録コードを発行」を実行し、POST `/api/runner/v1/pairing-codes` が201。ブラウザーで「接続先をコピー」「登録コードをコピー」、HTTPSの接続先、新版Download Linkが表示され、以前の発行失敗・未ログインErrorがないことを確認した。登録コード・Cookie・OAuth認証値をEvidenceへ含めていない。実RunnerのInstall／登録は行っていない。

WorkerのScopeと局所17Test／型検査／diff check、実HTTPS起動、既存設定保持、Mac／固定Nodeの証明書検証、実認証と発行API成功を合わせ、全受入条件を確認した。R18のsystem CA対応、R19の署名公証済み0.1.9配布と接続して、当該ローカル登録コード発行不具合の修正を完了とする。
