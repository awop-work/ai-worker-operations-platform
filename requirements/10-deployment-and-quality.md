# デプロイ構成と非機能要件

[要件定義目次](README.md)

## デプロイ構成

```mermaid
flowchart TB
    Internet["Internet"]
    Caddy["Caddy<br/>TLS / Reverse Proxy"]

    subgraph VPS["Small VPS"]
        Web["Next.js Web / Internal API"]
        Controller["Workflow Controller<br/>Active 1台"]
        DB["PostgreSQL"]
        Artifact["Artifact Volume"]
    end

    Backup["東京リージョンのS3<br/>暗号化済みバックアップと削除台帳"]

    Internet --> Caddy
    Caddy --> Web
    Web --> Controller
    Web --> DB
    Controller --> DB
    Web --> Artifact
    DB --> SNAP["同じ時点のDBとArtifactを暗号化"]
    Artifact --> SNAP
    SNAP --> Backup
    Controller -->|Project削除を記録| Backup
```

## 17. デプロイ構成 <!-- awop-requirement-id: REQ-10-17 -->

### 17.1 初期構成

インターネットから接続できる小規模VPSへControl Serverを配置する。

一台のVPSで複数Projectを扱う。

状態を変更するWorkflow Controllerを一台だけActiveにする。

初期構成はKAGOYA CLOUD VPSのUbuntu Server 26.04 LTS、2 vCPU、2 GB memory、NVMe SSD 200 GBとする。初期費用は無料、料金は日額28円、月額上限770円で、初期契約は日額・月額を使い、途中返金のない年額契約を使わない。

Application、PostgreSQL、Artifact VolumeのData配置国は日本とする。契約直前に対象Instanceの国内配置、価格、構成を確認し、一つでも承認値と異なる場合は契約せず、B-07を`OPEN`へ戻して再決定する。

`AWOP-10-08`のLoad、Soak、再起動、Backup容量試験で2 GB構成が不合格の場合は、B-04のQuotaを変更せず、同じKAGOYA CLOUD VPSの4 vCPU、4 GB memory、NVMe SSD 600 GB、日額63円、月額上限1,760円へ変更して再検証する。4 GB構成でも不合格、または同一Instanceを安全に変更できない場合は、B-07を`OPEN`へ戻して再決定する。

2026-09-29の運用判断で`AWOP-10-08`の実機容量試験を受け入れ条件から外したため、この条件の合否は同Ticketでは判定しない。B-07の構成・料金・不足判明時の対応は変更しない。

```text
Internet
   │
   ▼
Caddy
   ├─ TLS
   └─ Reverse Proxy
        │
        ├─ Next.js Web／Internal API
        ├─ Workflow Controller
        ├─ PostgreSQL
        └─ Artifact Volume
```

本番では、案内、通常のログイン、利用者向け画面とAPI、招待URLを `https://awop.app` にまとめる。AWOP管理者向けのログイン、画面、管理用APIは `https://admin.awop.app` に分ける。各画面は同じオリジンのAPIだけを呼び出し、[管理用のセッション](./02-project-access.md#47-github-appとセッション)を通常画面と共有しない。

同じ本番VPS・IPを使い、Caddyでホストごとに接続先を制限する。両ホストをTLSの対象とする。[管理画面の公開準備](../detailed-design/infrastructure/README.md#管理画面の公開準備)に沿って、隔離試験を終え、本番でHTTPSと管理者ログインを確認する前にDNSの設定を依頼する。

Stagingの公開Hostは`stg.awop.app`とする。本番の管理画面の検証にStagingの接続先や認証情報を流用しない。実Stagingでは`https://stg.awop.app`を使用し、HTTPは同一HostのHTTPSへRedirectする。

TLS証明書はCaddyを使って取得、更新する。

本番のDBとArtifactは同じ整合点で12時間ごとに取得する。RPOは最大12時間とする。保存世代、通知と削除台帳は[定期バックアップと復元](#189-定期バックアップと復元)に従う。

VPS外Backupは送信前に既存のApplication側AES-256-GCM Backup暗号化を必須で使用し、Artifact暗号化鍵とは分離したBackup専用鍵で暗号化する。Backup専用鍵は環境ごとに一つのactive keyだけを使用する。Control PlaneはVPS上のRepository外Secret file `/etc/awop/secrets/backup-encryption-key.json`から鍵を読み込み、fileは`version`と`keyBase64`だけを持ち、`keyBase64`はBase64 decode後32 bytesでなければならない。Secret directoryはControl Plane実行ユーザーだけがアクセスできる`0700`、fileは同じ実行ユーザー所有の`0600`とし、Repository、DB、Artifact、Backup、Log、Auditへ内容を保存・出力しない。VPS消失時の復旧用として同じkey/versionのOffline recovery copyを別保管し、鍵ローテーションを行わない。Secret fileが欠落、読取不能、形式不正、32 bytes不一致の場合は未暗号化でS3へ送信せずBackupを失敗させる。外部Backup保存先側でも保存時暗号化を有効にし、TLSで送受信し、公開状態にしない。古いBackupを部分書換えせず、削除済みArtifactを新世代へ含めない。削除記録はBackupへ含め、復元時はArtifactを提供する前に削除記録を再適用する。

Production Domain `awop.app`のRegistrarはPorkbun LLCとし、1年単位で登録する。購入直前に登録可能、非Premium、初年度8.75 USD以下、更新・移管14.93 USD以下であることを再確認し、一つでも満たさなければ購入せず、B-01とB-07を`OPEN`へ戻して再決定する。Domainは自動更新、Registrar Lock、2要素認証を有効にし、登録者Emailと支払方法を更新可能な状態に保つ。Domain更新価格と支払方法は更新日の60日前までに再確認する。RegistrarとAuthoritative DNSを固定結合せず、移管用Authorization Codeを取得できる契約を維持する。

VPS外Backup先はAmazon S3 StandardのAsia Pacific (Tokyo)、Region code `ap-northeast-1`とする。Backup BucketはS3 Block Public Accessの4設定を有効にして公開せず、SSE-S3による保存時暗号化を使用する。Backupの送受信はTLSを使い、Backup用IAMは対象Bucketへの必要最小限の権限だけを与える。DB、Artifact、Checksum、削除記録を同じ整合点の一世代として保存し、直近5回の成功世代を保持し、6世代目成功後だけ最古を削除する。Backup失敗時は既存の最終成功世代を削除しない。S3 Versioning、Object Lock、追加Replication、Glacier、複数Backend、SSE-KMSは初期構成へ追加しない。S3料金、Data transfer、復元時のRequest費用は契約直前と運用中にAWS公式Pricingで確認する。

契約、支払、自動更新、月次請求確認、解約・移行の責任者は運用担当とする。専用Account、2要素認証、最小権限、Offline recovery情報を使い、Password、API Key、支払情報、個人情報、SecretをRepository、Ticket、Summary、Log、Auditへ保存しない。

VPS移行時は最終Backup、Checksum、隔離環境での復元、DNS切替、旧VPSからの書込み停止、新VPSの受入確認を行い、確認後だけ旧VPSを削除する。Domain移管時は登録状態、移管Lock、DNSSEC、Authorization Code、更新期限を確認する。Backup先移行時は暗号化済み5成功世代を新規S3 Bucketへ移し、Checksumと復元成功を確認した後だけ旧Bucketと旧契約を削除する。

B-07の承認は、契約、Account作成、Domain購入・移管、VPS・S3・DNS・TLS Resource作成、支払情報登録、Credential発行、Data Upload、削除、外部設定変更の実行許可を含まない。各操作は後続Ticketで対象Resource、送信Data、費用、副作用を示し、別途明示承認を得る。B-04で承認した暗号化、Backup頻度、成功世代、削除記録の扱いは、外部Resourceの選定とは分離する。

### 17.2 実装上の前提

Control Plane、Local Runner本体および対象の運用ToolingはRust、データベースはPostgreSQLを使う。WebはTypeScript／Next.jsを使用する。ProtocolはOpenAPIとJSON Schemaを共通契約とし、RustとTypeScriptの利用側に同じ契約を提供する。公開APIと既存の永続形式を維持する。段階的な切替条件と性能計測は[互換性検証記録](../research/migrations/rust/compatibility-matrix.md)に従う。

Repository構成、Process分割、排他方式、Docker Composeの使用範囲は、前節までの要件を満たすよう設計段階で決める。

## 18. 非機能要件 <!-- awop-requirement-id: REQ-10-18 -->

### 18.1 Security

- Web、Runner、Queue、Artifactの全操作で[Project間の分離](./02-project-access.md#45-project-scopeの強制)を守り、参加していないProjectの存在も推測させない。例外は[管理画面で閲覧できる次の2種類](./16-awop-feedback.md#243-お問い合わせの閲覧)に限る。取得のたびに管理者専用セッションと、システム管理者または開発管理者としての現在の権限を確認する。元のProject、Task、会話へのアクセス権は付与しない
  - 受付済みのお問い合わせでは、AWOPの手順名、症状、改善案、報告時点のProject名だけを表示する。報告元の削除後は名前を「削除済みのProject」に置き換える。閲覧と移動の監査記録を残す
  - 「AIからの提案」では、未報告の提案も含め、要約と対応状況を表示する。詳細には発生箇所（工程や操作）、問題の内容、改善案、改善の確認方法を管理画面向けにまとめて加える。一覧にも詳細にもProject名・ID、元のチケットの識別子やリンク、原文、非公開の会話、コード、ファイルパス、個人情報を含めない。安全に表示できない項目は原文で補わない。管理者の権限で採用・見送りはできない
- RepositoryのCanonical Identityはサービス全体で一意にし、Branch、表示名、SSH／HTTPS aliasを使ったProject越境登録を許可しない。登録競争の拒否は他Projectの情報を開示しない
- 登録時に発行するRunnerの認証情報は、[Mac版](./05-local-runner.md#81-導入)ではmacOS Keychainに、[devコンテナ版](./05-local-runner.md#89-devコンテナ内のrunner)ではコンテナ内のAWOP専用領域に保存する。devコンテナ版ではTask中のAI CLIやリポジトリのコマンドから読み取れないようにする。両環境で[登録から失効まで](./05-local-runner.md#86-runner-credentialとmessage認可)を管理し、GitとAI CLIの認証情報はControl Serverへ送らない
- Project Adminが登録し、Runner Ownerが許可した信頼済みRepositoryだけをTask用Worktreeで実行する
- AI CLIとTest CommandへTaskに不要な認証情報を渡さない
- BrowserとRunnerの通信をTLSで保護し、権限、承認、外部Git操作、Runner失効、Cancelを監査する
- DBとArtifact Volumeは暗号化Storageを使い、添付本体はArtifactごとのrandom IVと認証Tagを持つAES-256-GCMで暗号化する。添付暗号化鍵はVersionを持ち、Repository、DB、Artifact、Backupへ保存しない。運用担当のmacOS KeychainとOffline recovery copyで管理する
- Secret、鍵、IV、認証Tagその他の暗号化内部値を画面・Log・Auditへ出さない

### 18.2 整合性

- 一つのTaskに複数の有効なClaimを作らず、重なるChange Reservationを同時に取得させない
- 受領時にQueue順、競合、Runnerの空き枠を再確認し、失効したExecutionと古いMap Versionからの更新を拒否する
- Task Contract、Task、Execution、Artifact、Map変更を追跡できるようにする
- 検証対象、Commit、Remote統合内容、Baseline Map更新対象の一致を確認する
- 再送による状態変更やGit操作の重複を防ぎ、同じ入力に対する機械判定は同じ結果にする
- Runnable Queueと高負荷Job QueueをProject単位・サービス全体の両方でboundedにし、上限到達時の拒否をAtomicな状態変更、安定した理由Code、再試行可能時刻とともに返す
- Heartbeat、Cancel、Lease失効、safe stop、Execution Result／Reportは、認証・入力検証後にまず永続化して受付を完了し、処理待ちを理由に呼び出し元へ再送を要求しない。常駐WorkerはLiveness（Heartbeat／Lease失効）、Cancel（Cancel／safe stop）、Result（Execution Result／Report）の3系統へ分離し、系統間のHead-of-line blockingを避ける。Cancel／Resultの候補選択はProject公平とし、受理済み操作を黙って破棄しない。

### 18.3 復旧性

- 状態を変更するWorkflow Controllerは一台だけActiveにする
- 再起動、Runner切断、Backup復元後は、Checkpoint、Worktree、Local Git、Remoteを照合するまで新しい実行と外部書き込みを止める
- Runner切断時もWorktreeと差分を保持し、別Runnerへ自動移行せず、新しいExecutionとして再開する
- DBとArtifactをBackupから復旧でき、WAITINGの解除条件、再開工程、照合結果を保存する
- 復元は障害復旧時に運用者が手動実行する。本番公開前に復元Testを一度行う。個別Artifact復元、User向け復元、自動復元、復元UIは提供範囲に含めない

Control ServerをBackupから復元するたびに新しい復元世代を発行する。Command、Result、Event、Artifactには復元世代を対応付け、現在と異なる世代の更新を拒否する。

Backup復元時は、復元前のExecution、Lease、Browser Session、Runner Session、未完了Command、Runner Device Credentialを失効させ、実行中だったTaskをWAITINGにする。

VPSまたはBackup先を移行するときは、最終Backup、Checksum、隔離環境での復元、DNSまたは接続先の切替、旧環境からの書込み停止、新環境の受入確認を順に行い、確認前に旧VPS、旧Bucket、旧契約を削除しない。Domain移管では登録状態、移管Lock、DNSSEC、Authorization Code、更新期限を確認する。新しい外部Resourceへの契約、作成、Upload、設定変更は、B-07の承認とは別に対象、送信Data、費用、副作用の明示承認を必要とする。

Browser利用者は再ログインする。Runner OwnerはWebから既存Runnerを再認証し、新しいRunner Device Credentialを発行する。Runner IDは維持する。

#### 復旧RunbookとRTO測定境界

Backup復旧は、全PayloadのIntegrity検証、書込み停止、DB復元、削除記録再適用、Artifact復元、Restore Generation更新と旧状態失効、Application／Migration確認、Browser再ログイン、Runner再認証、Checkpoint／Worktree／Local Git／Remote照合の順で行う。途中失敗では再開せず、安全境界を維持する。

RTOの具体値は復旧演習前に推測で固定しない。RTO測定は、運用担当が障害復旧を開始して最初の安全化操作へ着手した時刻を開始点とし、Restore Generation更新、旧状態失効、Application／Migration確認、Browser／Runner再認証、ローカルとRemoteの照合をすべて終え、新しいExecutionを許可できると判定した時刻を終了点とする。Application Process起動やHealth Check成功だけをRTO終了点にしない。

具体的な操作順、失敗時停止条件、Evidence項目は `operations/backup/control-plane-recovery.md` を正本Runbookとする。

障害時の入口判断は `operations/recovery/rollback-recovery-decision.md` を正本とする。まず新規Executionと外部書込みを停止し、(1) DB／Migration状態を安全に確認できるか、(2) 現Schemaと対象Application／直前の検証済みReleaseが互換か、(3) Dataを保持したForward修正が可能か、(4) 検証済みRestore Candidateへ戻す必要があるか、の順に確認する。状態または互換性が不明な場合は停止継続し、推測によるRollback、Restore、Reset、Migration resolveを行わない。Application Rollback、Forward修正、Backup Restoreは別の復旧経路として扱う。

### 18.4 拡張性

- 一人のユーザーが複数Runnerを登録できる設計にする
- Runner OwnerがWorker種別ごとの上限を将来設定できるようにする
- 初期対応のCodex CLIとClaude Code以外のAgent Adapterを追加できるようにする
- ProjectとRepositoryを一対多で管理する
- Generic Analyzerへ言語やFramework別のAnalyzerを追加できるようにする

### 18.5 PC負荷とAI利用量

- Runner起動だけでは重い解析を開始しない
- ログイン直後はPAUSEDとし、本人の受領設定と実行準備を確認する。手動の一時停止は維持する
- MapはGit差分から増分更新する
- Code Graphで対象範囲を絞ってからAI CLIを使う
- 待機中Taskは実行枠を消費しない
- AIを使う解析の開始前に、実行ユーザーへ用途を表示する

### 18.6 Project公平な負荷境界とProduction判定

Runnable Queue、高負荷Job Queue、同時実行数、安全処理Worker、Project間の公平性を合成データと専用DBで検証する。テストの成功だけで本番環境の容量や応答時間を保証しない。

安全処理はAPI受付と実処理を分離し、受付時に永続化した後、同一Control Plane Process内で常駐する3系統のWorkerが処理する。初期値はLivenessをConcurrency 2／Batch Size 50、CancelをConcurrency 2／Batch Size 10、ResultをConcurrency 2／Batch Size 20、共通Poll Intervalを100 msとする。Batch Sizeは一度の取得上限、Concurrencyは同時実行上限であり、複数Taskの状態更新を一つの巨大Transactionへまとめる値ではない。個々の状態変更は原則として操作単位のTransactionで確定する。

B-09 Revision 1として上記Safety Worker初期値を承認する。これはB-09全体のProduction判断完了を意味せず、Runnable Queue／高負荷Job QueueのProduction上限・同時実行数・4 GB切替条件など未決定の項目はProduction開始前のGateとして残す。既存のProject分離とProject公平性は維持し、安全処理の混雑を理由に受付済みCancel／Result等を破棄または外部再送へ戻さない。2 GB／4 GB構成の容量合否は引き続き未判定であり、実測で容量不足が判明した場合はB-07の条件に従う。

### 18.7 配布物の検証とログアウト

- **SEC-01 WebとControl Planeの配布。** Stagingと本番ではCIが配布と検証を担当し、検証したファイル一式と実際にインストールした内容が一致することを確認する。サービス定義を含め、検証からインストールが完了するまで、配布を担当しない利用者が内容を変更できないようにする。
- **SEC-02 Mac版Runnerの導入と更新。** 配布物に含まれるプログラムを初めて起動する前に、配布元、署名者、Appleの公証、配布物の整合性を確認する。確認に失敗した場合は、配布物を起動する前に導入・更新を中止する。[Mac版Runnerの配布要件](./05-local-runner.md#81-導入)
- **SEC-03 Webからのログアウト。** ログアウトが成功した時点で、そのブラウザのセッションは失効する。たとえば利用者が別のタブでProjectを開いたままログアウトした場合、そのタブの通常のセッション更新と処理が重なっても、以後Projectにアクセスするには再ログインが必要になる。
- **SEC-04 devコンテナ版Runnerの導入と更新。** コンテナ内での導入、更新コマンド、チームでビルド時に組み込む場合のいずれでも、Runner CLIを初めて起動する前に、署名とチェックサムで配布元と配布物の整合性を確認する。確認に失敗した場合は、起動する前に導入・更新・組み込みを中止する。配布物とは別に用意した固定公開鍵でSHA-256一覧の署名を検証し、対象の版、CPU、ファイル名に対応する値と配布物のSHA-256を照合する。[devコンテナ内のRunner](./05-local-runner.md#89-devコンテナ内のrunner)

### 18.8 Stagingへのアクセス

許可された接続元からStagingを開いた検証者は、入口でBasic認証を1回入力する。同じブラウザでGitHubログインを終えてAWOPに戻ると、Basic認証を再入力せず、そのまま自分が参加するProjectを開ける。

### 18.9 定期バックアップと復元

東京リージョンのAmazon S3 StandardをAWOPのバックアップ保存先とする。12時間ごとの定期バックアップは本番だけで実行する。DBと添付ファイルなどのArtifactを同じ時点で取得し、送信前に暗号化して非公開のS3バケットへ保存する。Stagingと本番では、S3バケットとバックアップ用の暗号鍵をそれぞれ分ける。Stagingでバックアップを検証する際は、運用者が手動で実行する。

運用者は、保存した世代とチェックサムをS3上のバックアップと照合できる。直近5回の成功分を保持し、6回目以降は新しい世代の保存が成功してから最も古い成功分を削除する。保存に失敗した場合は直前の成功分を残し、運用者に知らせる。[保存先と暗号化](./10-deployment-and-quality.md#171-初期構成)・[バックアップと復元の受け入れ条件](./12-acceptance-scenarios.md#ac-17-backup復元後の旧実行拒否)

本番の定期バックアップに失敗した場合、AWOPは運営宛てにメールを送り、アカウントの「バックアップ通知」ではAWOP本体の開発Projectに現在参加している全員（Project Admin、Member、Viewer）に通知を表示する。通知を取得するたびに、サーバーで指定した開発ProjectのIDとログイン中の本人の所属を照合する。運用担当者も参加が必要で、退会・除外後は閲覧できない。通知を閲覧できても本番の操作権限は増えない。[お問い合わせの閲覧条件](./16-awop-feedback.md#243-お問い合わせの閲覧)は変えない。

[招待メール](./09-interface-and-artifacts.md#155-メール配信)に加えて、この運用通知を配信する。運営宛てのメール本文には本番の定期バックアップが失敗したことを記載し、Project名、Project内のデータ、個人情報、秘密情報、内部ログを含めない。

復元時は、バックアップ取得後の削除も含めて最新の台帳を自動で照合し、削除済みのProjectのデータと添付ファイルを復元対象から除く。[AWOPへの報告](./16-awop-feedback.md#241-報告の確認と確定)にもこの台帳を適用する。削除済みのProjectの収集待ちの報告は復元せず、バックアップ内の受付済みのお問い合わせは報告元を「削除済みのProject」に置き換えて復元する。最新の台帳を取得できない場合や、削除処理が未確定の場合は復元を止める。

復元世代の更新と旧実行の失効は[復旧性](#183-復旧性)に従う。公開前に[StagingでS3から復元する試験](./11-release-plan.md#193-s3からの復元)を行う。

### 18.10 システム全体の負荷対策

利用者の操作ごとにWebの描画・通信、Control PlaneのAPI・ジョブ処理、DB・ストレージの読み書き、RunnerとAI CLIの実行をたどる。データ量や同時利用の増加で処理が集中しそうな箇所を洗い出し、設計と実装で対策する。対策した箇所は、同じ操作とデータ量で、応答時間、処理待ち、読み書きの件数、転送量、CPU・メモリ使用量などから該当する指標を選んで効果を確認する。

一つのProjectで一括再解析や改善解析が集中しても、他のProjectの実行可能なTaskが進み、Control PlaneがRunnerの生存確認、キャンセル、実行結果の受領を処理できるようにする。[Project間の公平性と安全処理](./10-deployment-and-quality.md#186-project公平な負荷境界とproduction判定)

検証環境で、一括再解析や改善解析が集中したときのTask受領までの時間と、他のProjectで受領したTaskが実行を始めるまでの待ち時間を測る。Runnerの生存確認・キャンセル・実行結果の受領は、受付から処理の完了までを測る。大きな構成マップでは、初回表示とノード選択後の再描画にかかる時間を測る。各操作の応答時間、待ち時間、処理の失敗件数、転送量、CPU・メモリ使用量を記録し、性能の合否を決める数値は実測後に決定する。
