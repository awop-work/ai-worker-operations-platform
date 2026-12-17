# 決定事項と設計開始条件

[要件定義目次](README.md)

## 21. 決定時期別の整理 <!-- awop-requirement-id: REQ-13-21 -->

設計に使う確定事項、機能ごとの運用条件、判断を保留する項目を分ける。第2リリースの機能別の判断は[21.4](#214-第2リリースの決定事項)、未決の詳細は[22章](#22-設計と公開の前に確認する事項)にまとめる。

### 21.1 実装開始前に決定する項目

| ID | 状態 | 決定項目 | 実装前に必要な理由 |
| --- | --- | --- | --- |
| A-01 | 確定 | Taskの明示AssigneeとRole／Permissionで操作範囲を管理する | 技術領域を担当や受領の条件に使わない |
| A-02 | 確定 | Task、Task Group、Execution、Claim、Lease、Change Reservation、Human Gate、Checkpointの区別 | 担当関係、実行枠、未統合の変更範囲、再開情報を分けて扱う |
| A-03 | 確定 | Impact Map、Code Graph、Task Impact、Map Version、Evidenceの最小構成 | 言語やFrameworkに依存しない共通形式とGeneric Analyzerを採用する |
| A-04 | 確定 | Conflict Engineの機械判定範囲、Supervisorへ渡す条件、Human Gateへ送る条件 | 要件はTask化前に質問し、技術範囲はExplore Taskで調査する。残る意味上の関係をConflict Review、仕様と優先順位の決定をHuman Gateで扱う |
| A-05 | 確定 | Private Repositoryから共有するArtifactの境界 | 構造化情報は自動送信し、Code Snippet、Diff抜粋、Log抜粋、Screenshotはユーザーが確認した場合だけ共有する。完全なDiffとRaw出力はLocal Runnerへ保持する |
| A-06 | 確定 | Runnerが統合を確認し、Control ServerがDONE条件を検査して状態を更新する | 第1リリースはリモートの基準ブランチ、第2リリースは[担当者が選んだPRの提出先](./04-workflow.md#79-doneへの遷移)で照合する。構成マップは引き続き基準ブランチで更新する |
| A-07 | 確定 | [公開条件](./11-release-plan.md)と受け入れ結果の確認 | 通信断とバックアップからの復旧を実際の公開判定に含める |
| A-08 | 確定 | [提供範囲と検証の範囲](./11-release-plan.md#194-提供目標と検証の範囲) | 提供目標と公開に必須の結果を区別する |
| A-09 | 確定 | Task停止、Runner切断、再開時の担当者と未統合変更の扱い | 同じRunnerがCheckpointとWorktreeを引き継ぎ、新しいExecutionとして再開する |
| A-10 | 確定 | Runner通信の再送と、再起動後の状態照合 | 操作IDで再送を識別し、Git操作はRepositoryとRemoteの実状態で完了を確認する |
| A-11 | 確定 | Project間の分離範囲 | Project参加前の招待、Browser、Runner、Queue、Artifactに同じ分離規則を適用する |
| A-12 | 確定 | Local Runnerの実行制限と信頼済みRepositoryの境界 | Project AdminのRepository登録とRunner Ownerの実行許可を分け、第三者の未知のRepositoryを対象外とする |
| A-13 | 確定 | Cancelと恒久Runner喪失時の安全な終了 | Executionを無効化して中央側の占有を解放し、Runner再接続時にローカル処理を終了する |
| A-14 | 確定 | 検証・Commit・リモート統合の一致と、マップ更新の独立した判定 | 不一致の更新案をマップに適用せず、条件を満たしたTaskは完了させる |
| A-15 | 確定 | Repositoryをまたぐ競合と解析範囲の扱い | 同じProjectに属する登録済みRepositoryをまたいで判定し、異なるProjectは比較しない。別Canonical IdentityのForkは同じProjectに属する場合だけRepository横断の対象とする。未登録Repositoryへの依存は判定を保留し、具体的な未確認事項がある場合だけExplore Taskを作成する |
| A-16 | 確定 | ApprovalとHuman Gateの区別 | Task作成前のContract承認とTask作成後の判断待ちを分けるため |
| A-17 | 確定 | Explore Taskの独立LifecycleとDONE条件 | 調査TaskをGit統合条件で滞留させず、Supervisorが調査結果を受理して次の処理を決定した時点で完了させる |
| A-18 | 確定 | 通信断とBackup復元をまたぐExecutionの失効と再開 | Local Runnerが失効した処理を自律停止し、CheckpointとWorktreeから新しいExecutionとして再開する。Backup復元前のSession、Credential、Command、Resultを拒否する |
| A-19 | 確定 | Cancel時に差異がある場合の二択Review | Task Assigneeが変更を残すかキャンセルするかだけを選び、Remoteの状態を確認するまでChange Reservationを維持する |
| A-20 | 確定 | Supervisorの実行場所と担当切替 | 各ユーザーのLocal RunnerにSupervisorを含め、Claim前はRequester、Claim後はTask AssigneeのRunnerで実行する。承認前のRequestを他ユーザーのRunnerへ自動転送しない |
| A-21 | 確定 | メール招待の対象IdentityとLifecycle | 未登録ユーザーもメールで招待し、GitHub Appでの本人確認と招待先メールの確認後に一回だけ参加させる。期限、取消し、再発行、発行者権限を受諾時に検査する |
| A-22 | 確定 | Control Server、AI Provider、メール配信サービス、Repository由来Commandの送信境界 | Secret検査をLocal Runner内の別枠で送信前に実行し、AI CLIはRunner Ownerがローカルで設定した認証済みCLIを使う。Project単位のProvider／Adapter個別許可は設けず、Task権限、Repository Binding、送信範囲を確認する。未検査データと許可していないRepository由来Commandの通信を外部へ送らない |
| A-23 | 確定 | Finalizerの自動実行をOFFにした場合の完了経路 | Task AssigneeがWebまたは受領時の対話から同じFinalizerを手動実行し、自動実行と同じ検証、操作ID、再送規則、Auditを適用する |
| A-24 | 確定 | Human Gateの条件付き承認を差し戻しへ統一する | 条件付き承認を設けず、必要なTaskとEvidenceを差し戻し時に指定する。対応後は同じHuman Gateを同じ承認者へ再提出する |
| A-25 | 確定 | Project単位のRepository所有境界とControl Serverの負荷境界 | Canonical Repository Identityのサービス全体一意性、登録競争の非開示、移動前安全条件、別Canonical IdentityのForkの同一／別Project独立所属と同一ProjectだけのRepository横断Conflict／FIFO、Project・サービス全体のbounded admission、予約安全容量、Project公平Schedulerを実装開始前に固定するため |

### 21.2 実装中に決定する項目

| ID | 決定項目 | 決定期限 |
| --- | --- | --- |
| B-01 | サービス名と実際に取得するDomain名 | 画面のBrandingと公開環境の構築前 |
| B-02 | Capabilityを設けない方針 | AWOP-13-14で廃止方針を反映済み |
| B-03 | Cancel後に再接続したRunnerで後処理に失敗した場合の再試行回数と画面文言 | 複数ユーザーでのEnd-to-End Test前 |
| B-04 | Artifactの容量上限、保持期間、削除手順、保存時暗号化の具体方式 | Artifact保存機能と本番DBの構築前 |
| B-05 | 通常Projectにおける自動Commit、自動Push、Draft PR作成の初期値 | Project設定画面の実装前 |
| B-06 | macOS Runnerの配布方法とCode Signing | Mac版の配布テスト前 |
| B-07 | VPS、Domain、外部バックアップ先の契約先と最新料金 | 公開環境の構築前 |
| B-08 | Heartbeat、OFFLINE判定、Lease失効、停止猶予の初期値を実測結果から見直すか | 複数ユーザーでのEnd-to-End Test前 |
| B-09 | Runnable／高負荷Job QueueのProject・サービス全体上限、同時実行数、安全処理Workerの分離・Concurrency・Batch Size・Poll Interval、Project公平Schedulerの初期値とProduction判断条件 | Revision 1でSafety Worker部分を2026-10-01に確定。残るProduction上限・容量判断はProduction開始前 |

#### B-02 廃止決定

B-02は、AWOP-13-14でCapabilityを設けない方針として承認済みである。User、Task、Task GroupにCapabilityまたはrequired Work Areaを保存せず、技術領域を担当候補、割当、受領条件に使わない。

Taskは明示された担当者本人が受領する。未割当ならProject AdminまたはMemberが本人への割当と受領を一度に確定できる。ViewerはRequest／Taskの作成、割当、受領、実行ができない。Task Groupは子Taskごとに担当と受領を管理する。

#### B-01 承認済み決定

B-01 Revision 1は、Product責任者が2026-08-30T13:07:46Zに決定し、運用担当が必須Reviewを完了した。

- Service表示名：`AWOP`
- 正式展開名：`AI Worker Operations Platform`
- サービスのCLI名は `awop` とする。devコンテナ版Runnerの操作には [pair、allow、status、update、uninstall](../detailed-design/ui/README.md#ui-16-開発コンテナの登録と置き換え) を使う。
- Production origin：`https://awop.app`
- URL構成：初期リリースではLanding、Login、認証後の画面を`https://awop.app/`の同一Origin配下のRouteで提供し、別Application subdomainを設けない
- 招待URL：`https://awop.app`配下
- TLSのDomain：`awop.app`
- 取得不能または取得価格が受容できない場合：代替Domainへ自動移行せず、B-01を`OPEN`へ戻して再決定する

**第2フェーズの追加決定（2026年12月17日）**　[AWOP管理](./16-awop-feedback.md#243-お問い合わせの閲覧)のログイン、画面と管理用APIを `https://admin.awop.app` に分ける。管理者は通常のAWOPやGitHubと独立したアカウントを使う。通常のログイン、招待、Runnerの接続・配布先は従来どおりとする。同じ本番VPSのCaddyで両ホストのTLSを扱う。初期の承認記録は維持し、[本番DNSの準備](../detailed-design/infrastructure/README.md#管理画面の公開準備)と公開操作の承認を分ける。

`awop.app`の取得可否と価格は契約時にRegistrarで再確認する。
Domain調査の承認Evidenceは、2026-08-30時点でGoogle Registry RDAPの`awop.app`照会がnot foundだったことである。
B-07 Revision 3で、`awop.app`のRegistrar、VPS事業者、料金、Data地域、Backup先、VPS OSなどの外部Resource条件を承認した。ただし、購入直前の登録可能性・非Premium・価格確認、および契約・Resource作成・Data Uploadの個別承認は別に必要である。条件不一致時はB-01とB-07を`OPEN`へ戻して再決定する。

#### B-03 承認済み決定

B-03 Revision 1は、Product責任者が2026-08-30T19:23:00Zに決定し、Local Runner実装担当と運用担当が必須Reviewを完了した。Decision Hashは、管理簿の現在値および最新承認履歴と一致させる。

- 対象：Cancel済みTaskを持つRunnerが再接続した際のローカル後処理。旧ExecutionのAI CLI、Test、Build、Repository由来Commandのprocess groupを終了して消滅を確認し、stale Resultと再開を拒否し、Task用Worktreeを破棄対象として記録する
- 実行回数：再接続直後に1回実行し、失敗時は5秒固定間隔で3回再試行する。合計4 attemptとする
- 失敗時：再試行中と上限到達後はRunner接続を維持してAvailabilityを`PAUSED`にし、新しいTask受領と`AVAILABLE`遷移を拒否する。上限後の理由Codeは`CANCEL_CLEANUP_FAILED`とする。Heartbeat、状態表示、手動再試行は許可し、全段階の完了確認後だけ`AVAILABLE`へ戻せる
- 画面：Titleは「Cancel後のローカル整理を完了できませんでした」とする。失敗段階、安全な理由Code、attempt数、最終試行日時、Task ID、Runner表示名を示し、絶対Path、Raw Log、Command出力、Secretを表示しない。操作は「再試行」と「手順を表示」に限定する
- 解除手順：process終了失敗ではRunner再起動、必要ならMac再起動、Worktree破棄対象化失敗ではDisk、Repository access、Permission確認を案内する。解消しなければ診断IDとVersionを運用担当へ渡す
- 対象外：Worktree自動削除、PR Close、Remote Branch削除、Revert、Task retry、新しいCheckpoint・Test・Diff作成

#### B-04 承認済み決定

B-04 Revision 2は、運用担当が2026-09-24T17:25:00Zに容量、Artifactの保持と暗号化、Backupと復元の条件を決定し、Security担当とProduct責任者がReviewを完了した。Decision Hashは管理簿の現在値および最新承認履歴と一致させる。

- 保存対象：Control Serverへ保存するのは構造化ArtifactとUser確認済み添付だけとする。完全Diff、Raw Log、Build Artifact、未加工SessionはLocal Runnerに置き、QuotaとBackup対象から除外する
- Quota：Project合計`1 GiB`、User確認済み添付1件`25 MiB`、構造化Artifact1件`1 MiB`。上限到達時は新規保存を拒否して自動削除せず、完了必須Artifactを保存できないTaskは完了させない
- 保持と削除：構造化Artifact MetadataとArtifact lifecycle AuditはProject存続中に自動削除しない。添付本体の保持起点は、関連Taskが終端状態になり、かつTask、Human Gate、Decision、Release Evidence等の有効参照がなくなった時点の遅い方とする。0〜60日は通常保持、60日目に`PENDING_DELETION`、60〜90日は30日の猶予、90日目に有効参照を再確認して削除する。猶予中に有効参照が戻れば削除予定を自動解除する。削除失敗は`DELETE_FAILED`として本体を保持し、翌日に再試行する。予定化、解除、成功、失敗、再試行をAuditへ追記し、添付本体削除後もArtifact ID、種別、容量、Hash、作成者、作成日時、削除日時、削除理由、Audit Eventを保持する
- 暗号化と鍵：DBとArtifact Volumeは暗号化Storageを使う。添付本体はArtifactごとのrandom IVと認証Tagを持つAES-256-GCMで暗号化する。Artifact暗号化鍵はVersionを持ち、Repository、DB、Artifact、Backupへ保存せず、運用担当のmacOS KeychainとOffline recovery copyで管理する。VPS外Backupは送信前に既存のApplication側AES-256-GCM Backup暗号化を必須で使用し、Artifact暗号化鍵とは分離したBackup専用鍵で暗号化する。Backup専用鍵は環境ごとに一つのactive keyだけを使用する。Control PlaneはVPS上のRepository外Secret file `/etc/awop/secrets/backup-encryption-key.json`から鍵を読み込み、fileは`version`と`keyBase64`だけを持ち、`keyBase64`はBase64 decode後32 bytesでなければならない。Secret directoryはControl Plane実行ユーザーだけがアクセスできる`0700`、fileは同じ実行ユーザー所有の`0600`とし、Repository、DB、Artifact、Backup、Log、Auditへ内容を保存・出力しない。VPS消失時の復旧用として同じkey/versionのOffline recovery copyを別保管し、鍵ローテーションを行わない。Secret fileが欠落、読取不能、形式不正、32 bytes不一致の場合は未暗号化でS3へ送信せずBackupを失敗させる。外部Backup保存先側でも保存時暗号化を有効にし、TLSで送受信し、公開状態にしない。Secret、鍵、IV、認証Tagその他の暗号化内部値を画面・Log・Auditへ出さない
- Backupと復元：本番ではDBとArtifactを同じ整合点で12時間ごとにBackupし、RPOは最大12時間とする。直近5回の成功世代を保持し、6世代目の成功後に最古を削除する。Backup失敗時は既存の最終成功世代を削除せず異常を通知する。古いBackupを部分書換えせず、削除済みArtifactを新世代へ含めず、削除記録をBackupへ含め、復元時はArtifactを提供する前に削除記録を再適用する。復元は障害復旧時に運用者が手動実行し、本番公開前に復元Testを一度行う
- 対象外：Download／Export、個別Artifact復元、User向け復元、自動復元、強制削除、外部KMS。外部Backup先、契約先、配置地域、実際に使うStorage／Backup製品はB-07に残す

#### B-05 承認済み決定

B-05 Revision 1は、Product責任者が2026-08-30T20:24:35Zに決定し、Workflow・Git実装担当とSecurity担当が必須Reviewを完了した。単独で開発を進める同一の開発責任者が各役割を記録上分離して完了したものであり、人数を増やしたものではない。

- 通常Project作成時の自動Commit、自動Push、Draft PR自動作成はすべてOFFとする
- Demo Projectは自動Commit、自動Push、Draft PR自動作成をすべてONとする
- 三つの設定はProject単位の独立したON／OFFとして保持し、OFFは操作禁止を意味しない。Task AssigneeはWebまたは受領時の対話Sessionから同じFinalizerを手動実行できる
- 自動／手動を問わず、Commit完了後だけPush、Push完了後だけDraft PRを許可し、後段だけをONにしても前段未完了を自動補完または迂回しない。自動／手動のどちらにもTaskごとの追加Human Gateを設けず、既存のSnapshot照合、Operation ID、再送、Audit、安全停止を共通利用する
- 通常Projectの初期値は三操作が無効で、必要に応じてProject設定で有効化でき、無効のままでも手動実行できると説明する
- Force Push、自動Merge、Git CredentialのControl Server保存、GitHub操作の新規実行、外部Repository接続は本決定に含めない

#### B-06 承認済み決定

B-06 Revision 1は、運用担当が2026-08-30T20:53:20Zに決定し、Local Runner実装担当とSecurity担当が必須Reviewを完了した。同一の開発責任者が各役割を記録上分離してReviewを完了したものであり、人数を増やしたものではない。Decision Hashは管理簿の現在値および最新承認履歴と一致させる。

- 正式な配布入口：`awop.app`と同一OriginにあるRunner設定・CLI利用手順ページ。現行Version、対応環境、SHA-256 checksum、署名・notarization確認方法、Version付きDMGへのDownload Link、install・手動更新・uninstall手順を掲載する
- 初期配布物：Apple Silicon上のmacOS 26.x向けの署名・notarization済みRunner Host bundleと、RepositoryのNode.js engine条件を満たす固定VersionのNode.js 24 runtimeを含むVersion付きDMG。利用者はAWOP Runner.appをApplicationsへドラッグして起動し、Appの初回設定から導入・登録する。利用者にNode.js事前導入やinstallコマンドの手入力を要求しない
- Mac版の対応環境はApple Silicon上のmacOS 26.xとする。devコンテナ版の配布と検証は[8.9](./05-local-runner.md#89-devコンテナ内のrunner)に従う。
- 署名：Runner Hostと同梱実行物をDeveloper ID Applicationで署名し、各VersionをApple notarizationへ提出して成功を確認し、取得物でGatekeeper検証可能にする
- Key管理：Code Signing証明書とPrivate Keyは運用担当が管理する。Private Keyは運用担当のmacOS KeychainとOffline recovery copy以外へ保存せず、Repository、Control Server、配布物、Log、Audit、Summaryへ含めない
- install・更新：User scopeのみとし、管理者権限やSystem-wide installを要求しない。検証後にAWOP所有のVersion付きDirectoryへ展開し、current Versionを原子的に切り替え、User LaunchAgent登録とアプリからのPairingを案内する。手動更新の失敗時は旧Versionと旧stateを保持して安全停止し、自動Updateや無確認の上書きを行わない
- uninstall：対象Runnerを停止し、User LaunchAgent、AWOP配布物、AWOP所有local state、対象Runner Device Credentialを対象確認して削除する。Repository、通常Worktree、Git／AI CLI Credential、他Runnerの状態は削除しない。Server側のRunner失効を確認できなければ利用可能状態として扱わず、Ownerによる削除・失効を要求する
- 安全側：未署名、notarization未成功、checksum不一致、未対応OS／CPU、migration失敗を成功扱いにせず、Production Runnerを`DISABLED`／`RELEASE_BLOCKER`に保つ。PKG Installer、Homebrew、GitHub Releases、自動Update、差分Update、System-wide daemon、root実行は対象外とする
- 本Decisionで実行しない操作：署名証明書の取得・Import、Apple notarization、配布物Upload、実Keychain操作、LaunchAgent永続登録、実macOS試験、外部Service接続。これらは後続Ticketで対象、送信Data、副作用を確認し、別途明示承認を得てから行う

Decision Hash: `sha256:df24e588fcb6c00af71e29cadf02ae6c722862b344fce4bd2d16b399afcd6b39`

#### B-07 承認済み決定

B-07 Revision 3は、運用担当が2026-09-26T07:44:00ZにVPS OSをUbuntu Server 26.04 LTSと定め、Security担当とProduct責任者がReviewを完了した。同じ開発責任者が役割ごとに判断を記録した。Decision Hashは管理簿の現在値および最新承認履歴と一致させる。

- VPS：KAGOYA CLOUD VPSのUbuntu Server 26.04 LTS、2 vCPU、2 GB memory、NVMe SSD 200 GBを初期採用する。初期費用は無料、日額28円、月額上限770円で、日額・月額契約を使い、途中返金のない年額契約は使わない
- VPSの再検証：`AWOP-10-08`のLoad・Soak・再起動・Backup容量試験で2 GBが不合格の場合、B-04のQuotaを変更せず、同じKAGOYA CLOUD VPSの4 vCPU、4 GB memory、NVMe SSD 600 GB、日額63円、月額上限1,760円へ変更して再検証する。4 GBでも不合格、または同一Instanceを安全に変更できない場合はB-07を`OPEN`へ戻して再決定する
- Data配置：Application、PostgreSQL、Artifact VolumeのData配置国は日本とする。契約直前に国内配置、価格、構成を確認し、不一致なら契約しない
- Domain：Production Domain `awop.app`はPorkbun LLCで1年登録する。購入直前に登録可能、非Premium、初年度8.75 USD以下、更新・移管14.93 USD以下を再確認し、一つでも満たさなければ購入せずB-01とB-07を`OPEN`へ戻して再決定する。自動更新、Registrar Lock、2要素認証を有効にし、登録者Emailと支払方法を更新可能に保つ。更新価格と支払方法は更新日の60日前までに再確認し、RegistrarとAuthoritative DNSを固定結合せず、移管用Authorization Codeを取得できる契約を維持する
- 外部Backup：Amazon S3 StandardのAsia Pacific (Tokyo)、Region code `ap-northeast-1`を使う。Backup BucketはS3 Block Public Accessの4設定を有効にして公開せず、SSE-S3による保存時暗号化を使う。Backupの送受信はTLSを使い、Backup用IAMは対象Bucketへの必要最小限の権限だけを与える。VPS外送信前には既存のApplication側AES-256-GCM Backup暗号化を必須で使用し、Artifact暗号化鍵とは分離したBackup専用鍵をVersion付きで管理する。DB、Artifact、Checksum、削除記録を同じ整合点の一世代として保存し、直近5回の成功世代を保持し、6世代目成功後だけ最古を削除する。S3 Versioning、Object Lock、追加Replication、Glacier、複数Backend、SSE-KMSは初期構成へ追加しない。S3料金、Data transfer、復元時Request費用は契約直前と運用中にAWS公式Pricingで確認する。
- 運用と移行：契約、支払、自動更新、月次請求確認、解約・移行の責任者は運用担当とする。専用Account、2要素認証、最小権限、Offline recovery情報を使う。VPS移行は最終Backup、Checksum、隔離環境での復元、DNS切替、旧VPSからの書込み停止、新VPSの受入確認後だけ旧VPSを削除する。Domain移管は登録状態、移管Lock、DNSSEC、Authorization Code、更新期限を確認する。Backup先移行は暗号化済み5成功世代を新規S3 Bucketへ移し、Checksumと復元成功を確認した後だけ旧Bucketと旧契約を削除する
- 実行境界：契約、Account作成、Domain購入・移管、VPS・S3・DNS・TLS Resource作成、支払情報登録、Credential発行、Data Upload、削除、外部設定変更は本Decisionで実行しない。各操作は後続Ticketで対象Resource、送信Data、費用、副作用を示し、別途明示承認を得る。Password、API Key、支払情報、個人情報、SecretはRepository、Ticket、Summary、Log、Auditへ保存しない

Decision Hash: `sha256:9c233cafc54b40a6e794a8ecca6451fe690b16b769ca1e19cba2b52b17264860`

#### B-09 Revision 1：Safety Worker分離と初期値

Control Serverの安全処理は、受付容量で外部操作を拒否する一つの共通Safety Queueではなく、認証・入力検証後に永続化して受付を完了し、その後の処理を同一Control Plane Process内の常駐Workerへ分離する。WorkerはLiveness（Heartbeat／Lease失効）、Cancel（Cancel／safe stop）、Result（Execution Result／Report）の3系統とし、系統間のHead-of-line blockingを避ける。Cancel／Resultの候補選択はProject公平とし、受付済み操作を混雑だけを理由に破棄または外部再送へ戻さない。

Safety Workerの初期値は次の7項目とする。

- `AWOP_LIVENESS_CONCURRENCY=2`
- `AWOP_LIVENESS_BATCH_SIZE=50`
- `AWOP_CANCEL_CONCURRENCY=2`
- `AWOP_CANCEL_BATCH_SIZE=10`
- `AWOP_RESULT_CONCURRENCY=2`
- `AWOP_RESULT_BATCH_SIZE=20`
- `AWOP_SAFETY_POLL_INTERVAL_MS=100`

Batch Sizeは一度のDB取得上限、Concurrencyは同時処理上限とする。個々のTask／Execution状態変更は原則として操作単位のTransactionで確定し、Batch Size件を一つの巨大Transactionへまとめない。Worker失敗時は未完了状態をDBへ残し、Control Plane内部で再試行する。Control Plane停止時は新規取得を止め、未完了操作を永続状態から再開できることを必須とする。

Rustの適用範囲は[17.2 実装上の前提](./10-deployment-and-quality.md#172-実装上の前提)に定める。[互換性の検証記録](../research/migrations/rust/compatibility-matrix.md)

本Revisionで確定するのはSafety Workerの処理境界と上記7値だけであり、Runnable Queue／高負荷Job QueueのProduction上限、2 GB／4 GB構成の容量合否、4 GB切替判断などB-09の残項目は未決定のまま維持する。容量不足が判明した場合はB-07の条件に従う。

### 21.3 検討を保留する項目

| ID | 決定項目 | 適用する動作 |
| --- | --- | --- |
| C-01 | Map推定の確度ごとの自動判定閾値 | ノードの対応を確定できなければマップを維持する。競合の判断に必要な不明点は調査する |
| C-02 | Dashboardの進捗率 | Task状態、内部工程、完了済み工程を表示する |
| C-03 | Project AdminによるTask Assigneeの強制引き継ぎ | 自動移行せず、元のTask AssigneeとRunnerの復帰を待つ |
| C-04 | Task AssigneeがいないTaskを再ReviewするRunnerの自動選択 | Task作成元または最後にReviewしたRunnerが再接続するまでWAITINGにする |
| C-05 | GitHub CI結果の取得範囲とDashboard表示 | Commit、Push、PRとAuditだけを記録する |
| C-06 | macOS Runnerの自動Update | 新版を通知し、本人がアプリで更新を指示する |
| C-07 | 他のRequesterのTask変更やProject全体の優先順位判断をMemberへ委任する機能 | 要件・仕様チケットのRequesterが自分のTaskを判断し、他者のTask変更やProject全体の優先順位はProject Adminへエスカレーションする |
| C-08 | Project AdminによるHuman Gateの担当者変更 | 指定された承認者の対応または再エスカレーションを待つ |

### 21.4 第2リリースの決定事項

| 対象 | 決定 | 確認先 |
| --- | --- | --- |
| 依頼と調査 | 未選択の候補は本人だけが30日間閲覧できる。調査が必要なら実装と同時に起票し、結果反映まで実装の受領を止める。 | [依頼と初期計画](./03-request-contract.md) |
| 受領 | 対象と本人の意思が明確なら追加の最終確認を必須としない。Webでの他人への割当・解除と本人の受領は別APIとし、受領時にRunner IDを指定する。受領できる候補の中で優先度を使う。 | [手動受領](./06-task-assignment.md#91-手動受領) |
| 継続と承認 | 自動修正は最大3回。本人の再指示直後の修正を含め、改めて最大3回とする。契約変更時はTask全体を停止する。 | [自動修正](./04-workflow.md#710-自動修正と担当者の判断)・[再承認](./07-conflict-and-gates.md#114-仕様の再承認と計画の見直し) |
| 実行環境 | 本人がMac版とdevコンテナ版のRunnerを選べる。登録コード発行時に本人が名前を決める。置き換え時は旧Runnerも指定する。各工程の専門性は権限を増やさない。 | [Runner名](./05-local-runner.md#85-画面上のrunner表示)・[実行先](./06-task-assignment.md#96-実行先の選択)・[専門性](./04-workflow.md#711-工程ごとの専門性) |
| 認証とGit | GitHub Appはログインと連携時の権限確認に使う。PushとドラフトPR作成は受領者本人のローカル認証を使う。 | [セッション](./02-project-access.md#47-github-appとセッション)・[Git操作](./09-interface-and-artifacts.md#157-pushとドラフトpr作成) |
| マップ | 統合後に根拠が一致した変更だけを反映する。マップ更新をTask完了の条件に含めない。 | [増分更新](./08-maps.md#135-増分更新) |
| 改善 | 顧客の改善提案を同時採用しても依頼は1件。AWOP本体の改善は管理画面で扱い、顧客のTaskを作らない。 | [顧客側](./15-improvement-proposals.md)・[AWOP側](./16-awop-feedback.md) |
| 運用 | 削除保留中はProjectを開いた後に理由と操作制限を示す。本番の定期バックアップ失敗は運営にメールし、管理画面ではAWOP本体の開発Projectの現参加者全員に限って知らせる。 | [削除保留](./02-project-access.md#48-projectの削除保留)・[復旧](./10-deployment-and-quality.md#189-定期バックアップと復元) |
| DB保存 | 一時的な利用不能、保存失敗、保存結果が不明な場合を区別する。結果が不明なら再試行の前に照合する。 | [保存結果の判別](./09-interface-and-artifacts.md#165-git操作の監査と保存失敗) |

<a id="2026-10-09-phase-1"></a>

## 22. 設計と公開の前に確認する事項 <!-- awop-requirement-id: REQ-13-22 -->

| 対象 | 設計上の決定と残る確認事項 |
| --- | --- |
| devコンテナ版 | [専用ユーザーでの情報保護、工程別の読み書き・通信の分離、固定公開鍵での署名検証](../detailed-design/infrastructure/README.md#配布物の確認)を採用。再作成時は再登録する。分離できなければ実装を受領しない。 |
| 専門性 | [6分野の適用条件](../detailed-design/sequence/README.md#工程ごとの確認手順と実行結果)に従う。最大の比重で並ぶときはSecurityを優先し、同率の候補にSecurityがなければ表の順で決める。選択理由は運営用の定型コードだけで記録する。顧客リポジトリにSummaryを追加しない。 |
| 配布 | 環境ごとに承認した配布用CIと導入処理だけに書き込みを許す。成果物・サービス定義のダイジェスト、版、環境、CI実行IDを[検証時、導入直前、導入後に照合](../operations/deployment/release-operations.md#配布一式の照合)する。 |
| 負荷 | 検証環境での実測後に性能の合否基準を決める。B-09の本番上限と同時実行数などは本番開始前に判断する。 |
| 報告と運用記録 | 顧客情報が混入する状況を実際に確認した後に追加対策を判断する。存続するProjectの復元後に報告収集を保留する案は未決。障害調査用の追加ログの要否も運用後に判断する。 |

[公開の判定](./11-release-plan.md)では、未検証の動作を検証済みとして扱わない。[検討資料](../archive/requirements/requirements-phase-2-draft.md#未決事項)にある方式の例は、採用が決まるまで実装条件には含めない。
