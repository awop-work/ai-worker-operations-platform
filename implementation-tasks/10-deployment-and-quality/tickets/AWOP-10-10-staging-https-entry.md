# AWOP-10-10: Staging基盤とHTTPS入口

- 状態：DONE
- 優先度：P0
- 見積もり：4人日
- 対応要件：[10](../../../requirements/10-deployment-and-quality.md) 17.1
- 対応AC：Release Readiness
- 親チケット：AWOP-10-01
- 依存：AWOP-01-01、B-07
- Execution Repository：`awop-control-plane`
- Environment Profile：`none`。外部Staging操作は個別承認後に限る

## Write Scope

- `deployment/staging/Caddyfile`（分割後のControl Plane RepositoryにあるCredentialなしの入口設定）
- `docs/dev/staging-https.md`（同Repositoryの構成・検証・外部操作手順）
- `tests/unit/awop-10-10-staging-https-config.test.ts`（同Repositoryの対象検査）

現Write ScopeはRepository分割後の`awop-control-plane`に対応する。外部VPS／Domain／DNS／TLSへの接続、Resource作成、契約、支払い、Credential発行、Data送信、外部設定変更、既存Application／DB／Artifactの配置は、対象と内容の個別明示承認まで行わない。`W25`のローカルStaging開始Gateが未成立の間は、外部環境の受入完了を記録しない。

## 目的

承認済みのStaging環境で、B-07承認済みのKAGOYA CLOUD VPS Ubuntu Server 26.04 LTS、Caddy、TLS、Reverse Proxyの安全な入口を`https://stg.awop.app`で成立させる。

2026-09-27現在、利用者によるVPS作成と`awop.app`取得は完了済み。作成・購入時の個別承認と価格確認も記録に対応付け済みである。`stg.awop.app`のDNS、公開TLS、Caddy、Web／Control Planeの実通信、W25ローカル開始Gateを確認して受け入れた。以下の未作成・未実施・承認未確認の記載は、各時点のローカル準備・Review履歴として読む。

## Staging Host決定（2026-09-25）

- Stagingの公開Hostは`stg.awop.app`とする。
- 実Stagingでは`STAGING_DOMAIN=stg.awop.app`を使用する。
- HTTPは拒否ではなく、同一HostのHTTPSへ`308` Redirectする方針を正式採用する。
- CaddyのAutomatic HTTPSで`stg.awop.app`のTLSを取得・更新する。
- 実Stagingの外部Browser/UI AccessはIP allowlistとBasic認証の両方を通過した利用者だけに許可する。Runner APIは同じIP allowlistを必須とし、Runner自身のBearer Credentialと競合するためProxy Basic認証を重ねない。VPS loopbackからのDeploy Health CheckはBasic認証CredentialをCIへ渡さずにCaddy/TLS/Reverse Proxyを確認するための内部経路として分離する。
- `staging.invalid`は外部接続を行わないローカル構文検査専用に残す。
- この決定自体はDNS Record作成、Domain購入、証明書取得、外部接続の許可を意味しない。

## 対象

- [x] Ubuntu Server 26.04 LTS上にCaddyとReverse Proxyを設定する
- [x] 承認済みの実環境または同等の実行環境でTLS設定とHTTPからHTTPSへのRedirectまたは拒否を検証する
- [x] TLS更新手順と構成検査の記録形式を用意する（実環境での検証完了を意味しない）

## 対象外

- Next.js、Controller、PostgreSQL、Artifact Volumeの配置
- B-07承認だけを根拠にした外部Resource作成、契約、支払い、Credential発行、Data送信
- 複数VPS、複数Active Controller、Kubernetes

## 受け入れ条件

- [x] 承認済みのStagingでHTTPS以外のApplication Accessを安全にRedirectまたは拒否できる
- [x] 承認済みのStagingで外部Browser/UI AccessがIP allowlistかつBasic認証で保護され、Runner APIは同じIP allowlistとRunner Credentialで保護され、許可外IPはApplicationへ到達しない
- [x] 承認済みのStagingでTLS設定と更新手順を実装担当以外が確認できる
- [x] 外部Resource作成前に、B-07の構成・価格・Data配置・Domain条件と、対象、設定、送信Data、費用、副作用の個別承認記録を確認できる

## 検証

- [x] CaddyとReverse Proxyの構成検査（ローカル公式Caddyと対象Test）
- [x] HTTP拒否またはRedirectの実環境Test（WebとAPI入口の`308`を確認）
- [x] TLS更新手順の実環境確認（運用者による設定・Scheduler・永続Metadataの確認。実更新は未到来）

このローカル準備時点ではUbuntu Server上の実構築を行わず、Caddy実構文を外部ネットワークを無効にした試験用コンテナで確認した。

## ローカル準備Evidence（Coordinator確認）

- [x] Credentialなしの`deployment/staging/Caddyfile`テンプレートを作成した。
- [x] `docs/dev/staging-https.md`へ、構成確認、HTTP→HTTPS、TLS更新、外部操作前の承認確認手順を記録した。
- [x] 設定と手順の静的・ローカル検査を実行した。
- この時点のローカル準備は正式なStaging受入の代替ではなく、実StagingのHTTP／HTTPS、TLS証明書取得・更新、W25ローカルStaging Gate、および対象・設定・送信Dataの個別承認は未確認だった。

## PR #84 Review Follow-up

レビューで、正式なW25ローカルStaging Gateおよび実Caddy／実HTTP・HTTPS検証前に本Ticketを`DONE`としていたことを確認した。ローカル準備の成果物は保持するが、AWOP-10-10の実環境受入は完了扱いに戻さず、AWOP-10-11の依存解放も行わない。このReview時点で本Coordinatorは外部VPS／Domain／DNS／TLS操作、Resource作成、Data送信を実施していなかった。

## 実装メモ

親チケットの一台VPS構成を直接表現し、Cluster用の抽象化や未承認の外部接続を追加しない。分割後のCaddy入口はWebの`127.0.0.1:3000`とControl Planeの`127.0.0.1:3001`へPathを保持して振り分ける。初期VPSはKAGOYA CLOUD VPSの2 vCPU、2 GB memory、NVMe SSD 200 GBとし、契約直前にUbuntu Server 26.04 LTS、価格、国内Data配置を再確認する。`awop.app`はPorkbun LLCの1年登録条件と購入直前の登録可能性・非Premium・価格Gateを確認する。B-07の承認は実際の契約やResource作成の許可を含まない。

## 最新main照合（2026-09-25）

仕様Repositoryの最新`main`で`stg.awop.app`とHTTP 308の決定、AWOP-01-01およびW25対象AWOP-09-11／12-04／12-06の`DONE`を確認した。Control Planeの最新`main`にCaddyfile・手順書・対象Testがあり、直近のPR #97では`check` CIが成功している。正式なStaging開始GateにはWeb／Controller／DB／Artifact／Runner／Local Gitの代表経路とMigration／DB resetの統合確認が残る。Control Planeの実行先とWrite ScopeをRepository分割後の配置へ訂正したが、外部Resourceの個別承認を推定しない。

Docker HubのCaddy公式Image `caddy:2.11.4-alpine`を利用者の許可後に取得した。外部Network DeviceとHost公開Portを持たず、Caddyfileを読み取り専用にした一時コンテナで`STAGING_DOMAIN=staging.invalid`の`caddy validate`が成功した。同じ環境のloopback HTTP `/api/health`は`308`で同HostのHTTPSへ転送され、内部TLSのHandshakeが成立した。HTTPS先はWeb／Control Plane未起動のため`502`であり、Application到達の証明ではない。コンテナは停止済み。対象Unit Testは4 pass／0 fail／0 skip。このローカル測定では、実HostのDNS、ACME証明書取得・更新、Web／Control Plane到達性、Ubuntu上の運用は未測定だった。

当時、利用者はKAGOYA VPS、`awop.app`、`stg.awop.app`のDNSがいずれも未作成と回答した。その時点では実StagingのHTTP／HTTPSと証明書更新の実施先がなく、W25のローカル統合Gateだけを継続確認した。後に利用者が外部Resourceを用意した結果は「Staging環境の提供」以降へ記録する。

W25の追加局所測定では、Docker VMの未使用Build Cacheだけを利用者承認の上で回収し、専用`awop_test`のresetと51 Migrationの適用状態を確認した。最新Control Plane `main`で、12-02 Fixture 1 pass、09-08 Artifact実DB 19 pass、05-07 Runner Binding実DB 3 pass、12-06 Local bare Git 5 pass（すべてfail／skip 0）。Webの`/projects` Routeはローカル起動でHTTP 200だが、Control PlaneのProduction Auth Owner標準起動が失敗しWeb経由`/api/health`はHTTP 500であった。DB Client注入経路は起動するため、Credential File標準起動との差を[AWOP-10-10-R1](./AWOP-10-10-R1-local-auth-startup-gate.md)へ分離した。Web起動時の自動生成差分は元のcleanな状態へ戻し、Serverは停止した。W25の実疎通・主要画面Gateおよび実Staging受入は未完了である。

翌日の再測定で、初回の合成DB Credential Fileに環境変数表記が未展開で残っていたことを確認した。専用`awop_test`用に展開した一時Credential FileではProduction Auth Ownerの標準起動とClient注入起動が両方成功し、欠落・未展開Credentialは拒否された。[AWOP-10-10-R1](./AWOP-10-10-R1-local-auth-startup-gate.md)は受入済み。Control PlaneをNext開発サーバーのWebpack方式で起動した際は`node:child_process`のModule読込エラーで`/api/health`がHTTP 500となった。これは開発サーバー構成での失敗で、Production Bundleの判定ではない。Serverを停止し、自動生成された`AGENTS.md`追記だけを利用者の了承を得て除去した。Web→Control Planeの実疎通と主要画面Gateは未完了のまま。

同じ合成Credentialと専用`awop_test`でControl Planeを既定のTurbopack開発サーバーとして起動すると、直接`/api/health`はHTTP 200。WebをWebpack開発サーバーとして同時起動し、Web rewrite経由`/api/health`と`/projects`もHTTP 200だった。これはローカルのHealth到達と画面Routeの応答確認であり、認証済み画面操作、Runner、実Stagingの受入ではない。両Serverを停止し、Next起動による通常Checkoutの自動生成差分だけを除去して、Control Plane／Webがともにcleanであることを確認した。

## Staging環境の提供（2026-09-27）

利用者からStaging環境は用意済みで通信も確認済みとの申告を受けた。上記の「実施先がない」という記録は当時の状況であり、現在の開始条件には適用しない。接続先、確認済みの通信範囲、個別の外部接続許可と検証Evidenceを照合してから、実環境の受け入れ条件を判定する。未検証の項目は引き続き`IN_PROGRESS`とする。

利用者の個別許可を得て`stg.awop.app`へ認証情報なしの読み取り専用接続を実施した。`http://stg.awop.app/api/health`は同PathのHTTPSへ`308`、HTTPSの`/`と`/api/health`はTLS検証成功でいずれも`401`だった。公開証明書の対象は`stg.awop.app`、発行者はLet's Encrypt、有効期間は2026-09-26 17:11:58 UTCから2026-12-25 17:11:57 UTC。利用者によるとWebとControl Planeの両方にIP制限を設けており、許可された経路から両者の通信を確認済み。こちらの匿名リクエストはApplication到達性、Caddyの実配置、証明書の自動更新を証明しない。利用者確認はその旨を区別してEvidenceへ残し、W25ローカルGateと残る実環境条件を確認するまで`IN_PROGRESS`とする。

Web入口の`http://stg.awop.app/`も同PathのHTTPSへ`308`で転送された。

利用者から、実StagingのAutomatic HTTPS有効、`tls internal`不使用、公開CA証明書、証明書Store永続化、更新Scheduler稼働、更新Metadata永続化の確認結果を受領した。実際の証明書更新は更新時期が未到来のため未観測であり、受入Evidenceにその限界を残す。VPS上のUbuntu／Caddy配置、B-07の個別承認記録、W25ローカルGateは引き続き照合する。

## 実配置の追加確認（2026-09-27）

利用者の確認結果では、Caddy v2.11.4が有効・稼働中で外部80/443を待ち受け、Webは`127.0.0.1:3000`、Control Planeは`127.0.0.1:3001`、PostgreSQLは`127.0.0.1:5432`に配置されている。実Caddy設定の検査は成功し、`tls internal`は使っていない。許可された経路から`/`はWeb 200、`/api/health`はControl Plane 200、許可外IPは403、許可IPでBasic認証なしの場合は401との報告を受けた。これは利用者による実環境確認結果であり、こちらの公開経路からの308・証明書確認とは区別する。

当時の実配置確認では、報告されたOSはUbuntu 26.04.1 LTSで、B-07 Revision 1および本TicketのUbuntu 24.04 LTSと一致しなかった。その時点ではOS値とB-07の整合判断が終わるまで、Ubuntu 24.04の対象項目と実環境の受け入れ条件を未完了とし、外部Resource作成時の個別承認記録とW25ローカルGateも未確認のため、Ticketを`IN_PROGRESS`に保った。

当時、利用者はUbuntu 26.04.1 LTSが実環境の値であると確認し、B-07改訂の検討を選択した。改訂候補はOS系列をUbuntu Server 26.04 LTSへ変更し、実機EvidenceにPoint Release 26.04.1を記録する最小範囲とした。Ubuntu公式Release Notesは26.04 LTSの標準サポートを2031年までとし、KAGOYAは2026-05-20からKAGOYA CLOUD VPS向け26.04テンプレートの提供を告知している。KAGOYAの公開料金表では2 vCPU／2 GB／200 GBの日額28円・月額上限770円が引き続き掲載されている。当時の調査は選択肢の確認であり、実Instanceの構成・契約・Data配置や必須Reviewの完了を証明するものではなかった。B-07 Revision 1は承認前まで維持し、B-07の改訂後も本Ticketは`DONE`にしない。

- Ubuntu Release Notes: https://documentation.ubuntu.com/release-notes/26.04/
- KAGOYA 26.04テンプレート告知: https://www.kagoya.jp/news/2026052035515/
- KAGOYA料金表: https://www.kagoya.jp/vps/function-plan/

利用者は実StagingがKAGOYAの2 vCPU／2 GB／NVMe 200 GB、国内配置、日額28円・月額上限770円の日額・月額契約であると確認した。OSをテンプレートから作成したか既存環境から更新したかは、この回答では特定できない。

### B-07 Revision 2提案時の記録（承認前）

- 変更候補は初期VPSのOS系列を`Ubuntu Server 24.04 LTS`から`Ubuntu Server 26.04 LTS`へ置き換えることに限定する。実Stagingの`26.04.1`はPoint ReleaseのEvidenceとして記録し、Decisionの固定値にはしない。
- KAGOYA 2 vCPU／2 GB／NVMe 200 GB、国内Data配置、日額・月額契約と料金、2 GB不合格時の4 GB再検証、Domain、外部Backup、外部操作の個別承認Gateは変更しない。
- 運用担当の決定とSecurity担当・Product責任者の必須Reviewを経てから、B-07のRevision、Decision Hash、承認履歴、要件、Decision表、未完了の影響Ticketへ整合して反映する。完了済みAWOP-13-18と過去の承認履歴は書き換えない。
- 実StagingのWeb／Control Plane応答とCaddy検査は確認済みだが、W25ローカルGate、外部Resource作成時の個別承認記録、OS変更後に必要な復旧・容量検証は別途確認する。B-07 Revision 2案だけでAWOP-10-10を受け入れない。

### B-07 Revision 2承認反映（2026-09-27）

B-07 Revision 2は2026-09-27T12:13:12Zに運用担当が決定し、Security担当とProduct責任者の必須Reviewが完了した。初期VPSのOS系列はUbuntu Server 26.04 LTSとし、実Stagingで確認したUbuntu Server 26.04.1 LTSはPoint ReleaseのEvidenceとして記録する。VPS仕様・価格・国内Data配置、Domain、外部Backup、2 GB不合格時の4 GB再検証、各外部操作の個別明示承認Gateは変更しない。

## 外部Resource承認記録の照合（2026-09-27）

利用者から、実作業における個別承認と実環境の確認結果を受領した。KAGOYA VPSはB-07 Revision 2の構成・料金・国内配置で構築済み。当初の整理表ではUbuntu 26.04での作成承認との対応が弱いとされていたが、その後、利用者が作成承認と記録への対応付けは完了済みと明示して訂正した。

`awop.app`はPorkbunで購入済みで、Auto Renew、Registrar Lock、2FAが設定済み。当初の整理表では購入直前の価格確認との対応付けが要補強とされていたが、その後、利用者が価格確認と承認記録への対応付けは完了済みと明示して訂正した。`stg.awop.app`のA Record設定と完了確認、公開TLSの対象・外部設定変更・80/443公開の承認とLet's Encrypt取得、IP allowlist／Basic認証の設定反映と401／200／403の実検証は、利用者の確認結果として記録する。Secret、設定全文、Raw Logは受領していない。

外部Resourceの個別承認に関する受け入れ条件は、利用者の訂正に基づき確認済みとする。利用者はAWOP-09-05、AWOP-09-11、AWOP-12-04、AWOP-12-06の完了を確認している。これら4件の状態をW25ローカルGateの未完了理由にしない。W25は個別Ticketの完了とは別に、Web・Controller・DB・Artifact・Local Runner・Local Gitを通る代表経路、認証済みの主要画面操作、対象Repositoryの`npm run check`成功を照合するGateである。この時点の記録にはDB reset・Migration・一部Integration・Health／画面Routeの応答はあったが、代表経路全体と認証済み画面操作の照合結果が揃っていなかったため、AWOP-10-10を`IN_PROGRESS`に維持した。

B-07 Revision 2の改訂と外部Resource承認の照合だけでは、W25ローカルGateの代わりにならない。容量・復旧検証は後続Ticketで判定する。

## W25ローカルGate最終照合（2026-09-27）

- 専用`awop_test`のresetと51 Migration、Control Planeの実DB Artifact 19 pass、Runner Binding実DB 3 pass、Local bare Git 5 passは既存の局所測定で確認済み。Web rewrite経由のControl Plane `/api/health`とWeb `/projects`はローカルでHTTP 200を確認済み。
- 試験専用Runnerと合成Taskの実TCP／TLS LoopbackでSession、Claim、Task ingress、Heartbeat／Result、再接続のIntegration 3 pass。これは実macOS Network遮断のEvidenceではなく、AWOP-12-05の残件を完了扱いにしない。
- Webの`npm run check`はLint、型検査、標準Test 8 pass、Production Buildまで成功。別設定の既存TSX Loaderで画面の状態、Role別不可視性、Error回復、WAITING、Runner設定などRender Test 23 pass。利用者はAWOP-09-05、AWOP-09-11の画面作業を実作業で確認済みと申告した。`npm run check`による自動生成の追跡対象差分は検証後に戻した。
- Control Planeの`npm run check`は終了コード0。Architecture、型検査、通常Test 1219 pass／0 fail／101 skip、Production Buildを確認した。DB統合Testは通常Suiteのskip対象であり、上記の専用`awop_test`実測を代わりに照合する。Build中にNode module診断が出たが、Build自体は成功し、既存のTurbopack開発サーバーでHealth応答を確認済み。

これらは単一の通しE2Eではなく、Web→Control Plane、Control Plane→DB／Artifact、Runner通信、Local Git、画面操作の代表経路を個別の実測と利用者の手動確認で照合したEvidenceである。W25のローカル開始GateとAWOP-10-10の最終受入は、Coordinatorがこの範囲と実Stagingの証跡を最終Reviewして判定した。成功済みの同一Snapshot検証は繰り返していない。

## 変更後Caddy構文検査とGate判定（2026-09-27）

attempt 2でWorkerは`tls internal`を除いたCaddyfile、Automatic HTTPSの手順書、対象Unit TestをWrite Scope内で確認した。対象Unitは4 pass、`git diff --check`は成功。Worker HostにCaddy CLIがなかったためattempt結果は`partial`だった。Coordinatorが既存の`caddy:2.11.4-alpine`を外部Networkなし・公開Portなし・Read-only一時Containerで実行し、`STAGING_DOMAIN=staging.invalid`に対する変更後Caddyfileの`caddy validate`で`Valid configuration`を確認した。Format警告は出たが構文エラーはなく、実Stagingへの接続・変更は行っていない。

Coordinatorは上記のローカル接続、DB／Artifact／Runner／Local Git、画面、Web・Control PlaneのCheck結果をW25の代表経路・検証条件へ照合した。W25は単一の通しE2Eを要求しておらず、既存の個別実測と利用者の主要画面の手動確認を組み合わせて開始Gateを満たすと判断する。AWOP-12-05の実macOS Network遮断、後続の容量・復旧検証、証明書の将来の実更新は本Ticketの受入条件へ含めない。

## 最終受入（2026-09-27）

Worker attempt 3の`completed` Reportを回収し、変更後のCaddyfile・手順書・対象Unit Testの差分がWrite Scope内であること、受け入れ条件と上記の検証結果を照合した。`git diff --check`は成功。Coordinatorが`_accept AWOP-10-10`を実行して`DONE`にした。証明書の実更新は時期未到来のため観測しておらず、次回更新時に運用確認する。親AWOP-10-01の受入には後続AWOP-10-11と親のStaging全体確認が残る。

外部Access保護の受け入れ条件は、Control Plane PR #101（`develop`へMerge済み）のIP allowlist／Basic認証／Runner Bearer分離の設定・Testと、利用者が実Stagingで確認した許可外IPの`403`、許可IPからBasic認証なしの`401`、許可IPからのWeb／API応答を根拠とする。`main`向けPRにはこの承認済み設定を含め、保護条件を落とさない。
