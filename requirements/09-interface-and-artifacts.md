# Dashboard、内部API、Artifact

[要件定義目次](../requirements-draft.md)

## Artifact送信フロー

```mermaid
flowchart TB
    WORKER["WorkerがArtifactを作成"]
    QUEUE["Local RunnerのSecret Scanner Queue"]
    SCAN{"検査を完了し<br/>既知形式のSecretがないか"}
    ISOLATE["Local Runnerへ隔離"]
    REDACT["Task Assigneeが伏字または修正"]
    SEND["Control Serverへ送信"]
    STORE["ArtifactとAudit Eventを保存"]
    NEXT["後続工程が参照"]

    WORKER --> QUEUE --> SCAN
    SCAN -->|いいえ| ISOLATE --> REDACT --> QUEUE
    SCAN -->|はい| SEND --> STORE --> NEXT
```

## 14. Dashboardと操作画面 <!-- awop-requirement-id: REQ-09-14 -->

### 14.1 主要画面

- 参加中のProjectを選ぶ操作。独立したProject一覧画面は置かず、利用画面下部の現在利用者表示から開くメニュー内で切り替える。メニューは画面端で切れず、本人向け操作とRunner接続状態も扱う
- Project Dashboard
- 自分の非公開Request
- Projectへ公開されたTask Board
- Request ChatとTask Contract承認
- Task DetailとWorkflow Graph
- Queue、Task Assignee、Task Group
- Runner状態と実行枠
- Artifact、Evidence、Validation
- ApprovalとHuman GateのInbox
- Repository Map／Code Graph
- Impact Map
- Project設定、Role、Permission

### 14.2 Project Dashboard

Dashboardの概要は認証済み本人が担当するTaskに絞り、次の実行判断に必要な情報を表示する。Projectへ公開されたTask BoardはProject参加者が全Taskを確認できる画面として維持する。本人識別情報を取得できない場合、他人のTaskを本人の担当として表示しない。Runner接続状態と導入は本人メニューで本人所有分だけを表示する。

- READY、IN_PROGRESS、WAITING、REVIEW、CANCELING、DONE、CANCELEDのTask
- Taskの現在の内部工程
- Task Assignee
- Task Groupと依存関係
- Queue順序
- 競合相手とdisabled理由
- RunnerのAVAILABLE、PAUSED、OFFLINE
- Human Gate
- 自分が承認者となっているHuman Gateの優先表示
- Integration ConfirmationとMap Change Approvalの区別
- WAITINGの理由、次に操作するユーザー、再開可否
- 最新Artifact、検証結果、Runner再接続の状態
- 権限とTask状態に応じたCancel操作と影響確認
- Cancel後のローカル整理に失敗した場合のTitle、失敗段階、安全な理由Code、attempt数、最終試行日時、Task ID、Runner表示名。絶対Path、Raw Log、Command出力、Secretは表示しない
- Cancel後の失敗画面の操作は「再試行」と「手順を表示」に限定し、全段階の完了前にRunnerをAVAILABLEへ戻さない
- Mapの初期化状態と更新状態

Task Detailでは、Project参加者がそのTaskにテキストコメントを投稿し、投稿者と投稿日時付きで時系列に閲覧できる。コメントはTaskとProjectに紐付けて永続化し、Project外の利用者には閲覧・投稿させない。VIEWERを含むTask閲覧可能なProject参加者は投稿できる。空白だけの本文と長すぎる本文はServerで拒否し、投稿の成否と再試行方法を画面に示す。コメントの投稿だけでTask状態、Workflow、Human Gate判断、Request Chatを変更しない。初期範囲ではコメントの編集・削除、添付、通知を扱わない。

Task Detailには、既存の確定済みTask情報に基づく概要を表示する。概要の根拠がない場合は推測で生成しない。利用者向けの見出しと説明は内部用語や識別子の羅列を避け、必要な内部識別子は詳細情報として保持する。

進捗率の算出方法は未決定とする。

工程数だけで機械的に百分率を出すと誤解を招くため、状態と完了済み工程を先に表示する。

### 14.3 Baseline Map初期解析画面

Repositoryと基準Branchの登録後、Project Adminに初期解析操作を表示する。

実行前に、対象Repository、基準Branch、実行ユーザー、読み取り専用であること、AI利用量が発生することを確認する。

RunnerがOFFLINE、基準Branchが未設定、Repositoryへアクセスできない場合、操作をdisabledにして解除手順を表示する。

## 15. 内部APIと外部連携 <!-- awop-requirement-id: REQ-09-15 -->

### 15.1 内部API

Web BrowserとControl Server、Local RunnerとControl Serverの通信には内部APIが必要である。

BrowserはSession Cookieを使い、Local RunnerはRunner Tokenを使う。

Runnerとの通信はTask受領、Heartbeat、状態通知、Artifact転送、Map Version通知を扱う。

Control ServerはRunnerへ送る操作ごとに変更されない操作IDを発行する。同じ操作IDと同じ実行内容を再受信したRunnerは処理を繰り返さず、保存済みの結果を返す。同じ操作IDで実行内容が異なる場合は拒否する。

異なる操作IDは別操作として扱い、自然言語の意味が似ているという理由では重複と判定しない。

Commit、Push、PR作成の結果通知が失われた場合、RunnerはRepository、Branch、Commit、PRの実状態を確認してから結果を再送する。Git操作を無条件に再実行しない。

再接続時は、最後に処理した操作、Checkpoint、Worktree、Local Git、Remoteを照合する。一致を確認できないTaskはWAITINGにして、確認または復旧の手順を表示する。

### 15.2 外部向けAPI

初期リリースでは、外部プログラムがAPI Tokenを使ってRequestを作成する機能を提供しない。

Request作成、質問回答、Task Contract承認、Human Gate解除はWebアプリケーションへ統一する。

### 15.3 GitHubとRepository

GitHub LoginとRepositoryアクセスを分離する。

GitHub Loginはユーザー本人の識別だけに使う。

Private Repositoryを含むGit操作は、Local Runner上のCloneとローカルのGit、SSH、GitHub CLI認証を使う。

Control ServerはRepositoryをCloneせず、Git認証情報を保存しない。

Control Serverは、正規化したRepository識別子、基準Branch、Commit SHA、Map、Taskの読み書き範囲を保存する。

### 15.4 AI CLI

初期の必須AdapterはCodex CLIとする。

Claude Code Adapterは、進捗に余裕がある場合またはハッカソン後に実装する。

AI CLIのLogin情報とAPI KeyはLocal Runner側に保持し、Control Serverへ送信しない。

Project AdminはProjectで利用できるAI ProviderとAdapterを許可する。Runner Ownerは、自分のLocal Runnerに設定したProvider AccountをProjectで使うことを許可する。両方の許可がない場合、AI CLIを起動しない。

AI CLIは、Task Contract、Taskに必要なファイルまたはコード断片、Test結果の抜粋を外部AI Providerへ送信できる。Repository全体、Taskと無関係なファイル、認証情報、Secret候補、Raw Logを意図的なContextとして渡さない。

AI CLIが読み取った内容は外部AI Providerへ送信され得る。Project AdminとRunner OwnerはProject単位の許可時に送信対象とProviderの利用条件を確認し、実行ごとの確認は求めない。

Local Runnerは、Providerとの暗号化通信を後から検査する方式に依存せず、AI CLIへ渡すPath、Context、環境変数を起動前に制限する。Control ServerにはProvider、Adapter、許可した方針のVersionだけを記録し、Provider Accountの認証情報は記録しない。

### 15.5 メール配信

メール配信サービスへ送る情報は、招待先メールアドレス、招待URL、招待Token、確認コードに限る。Project名とProject内データは送らない。

## 16. Artifact、State、監査 <!-- awop-requirement-id: REQ-09-16 -->

### 16.1 Control Serverへ保存する情報

- User、Project、Invite、メンバー、Role、Permission
- Request、Task Contract、Task Group、Task、Execution
- Queue、Claim、Lease、Change Reservation、Runner状態
- Approval、Human Gate、Blocker
- Repository Map／Code GraphとImpact Map
- Task Impact、Task Summary、調査結果、判断根拠、構造化したTest結果
- Repository識別子、Branch名、Commit SHA、PR番号などのGit MetadataとIntegration Evidence
- ArtifactのMetadataと、ユーザーが共有を確定した添付内容
- Artifact ID、種別、容量、Hash、作成者、作成日時、削除日時、削除理由、body stateなどのArtifact lifecycle Metadata
- Validation結果
- Audit Event。Artifact lifecycleの予定化、解除、削除成功、削除失敗、再試行を含む

### 16.2 Local Runnerへ保持する情報

- Repositoryのソースコード全体
- ローカル絶対Path
- Git認証情報
- AI CLI認証情報
- Worktree
- 完全なCode DiffとPatch
- AI CLIの未加工Session出力
- CheckpointとCommandの操作履歴
- Dependency Cache
- Raw LogとBuild Artifact
- 共有を確定していないCode SnippetとScreenshot

完全なCode Diff、Raw Log、Build Artifact、未加工Session出力はControl ServerのQuotaおよびBackup対象に含めない。

### 16.3 Artifactの内容

Control Serverは、Task Summary、調査結果、判断根拠、構造化したTest結果、再現結果、推定原因を自動送信のArtifactとして保存する。

後続Workerは、未加工のSession出力をそのまま使わず、構造化されたArtifactとEvidenceを参照する。

Taskが既存のコード要素へ与える影響は、Artifact内へ相対PathやSymbolを複製せず、Task ImpactからMap Node IDを参照する。

完全なCode Diff、Raw Log、Build Artifact、AI CLIの未加工Session出力はLocal Runnerへ保持し、自動送信しない。

Control Serverへ保存するのは構造化ArtifactとUser確認済み添付だけとする。Project合計Quotaは`1 GiB`、User確認済み添付は1件`25 MiB`、構造化Artifactは1件`1 MiB`とする。上限到達時は新規保存を拒否し、自動削除せず、完了必須Artifactを保存できないTaskは完了させない。

構造化Artifact MetadataとArtifact lifecycle AuditはProject存続中に自動削除しない。添付本体の保持起点は、関連Taskが終端状態になり、かつTask、Human Gate、Decision、Release Evidence等の有効参照がなくなった時点の遅い方とする。0〜60日は通常保持し、60日目に`PENDING_DELETION`、60〜90日は30日の猶予とし、90日目に有効参照を再確認して削除する。猶予中に有効参照が戻れば削除予定を自動解除する。削除失敗は`DELETE_FAILED`として本体を保持し、削除済みと記録せず翌日に再試行する。強制削除機能は初期リリースに含めない。

添付本体を削除した後もArtifact ID、種別、容量、Hash、作成者、作成日時、削除日時、削除理由、Audit Eventを保持する。Download／Exportなど未定義の利用機能、個別Artifact復元、User向け復元、自動復元、復元UIは追加しない。

DBとArtifact Volumeは暗号化Storageを使う。添付本体はArtifactごとのrandom IVと認証Tagを持つAES-256-GCMで暗号化し、BackupはVPS外送信前に別鍵で暗号化する。鍵はVersionを持ち、Repository、DB、Artifact、Backupへ保存しない。初期リリースでは運用者のmacOS KeychainとOffline recovery copyで管理し、Secret、鍵、IV、認証Tagその他の暗号化内部値を画面・Log・Auditへ出さない。

Artifactを作成できるユーザーは、選択したCode Snippet、Diff抜粋、Log抜粋、Screenshotを明示操作で共有できる。

共有画面は送信前に内容を表示し、ユーザーの確認後にControl Serverへ保存する。

Local Runnerは、自動Artifactと手動添付の各項目を送信直前にSecret Scannerで検査する。Repository全体は検査せず、送信する文章、Metadata、添付だけを対象にする。

既知形式のSecret候補を検出した場合、または検査を完了できない場合は、その送信データをLocal Runnerへ隔離してControl Serverへ送らない。Task Assigneeは伏字後の内容を確認し、修正後に再送できる。

Secret検査中もAI Workerは作業を継続できる。工程完了に必要なArtifactは、検査と送信が完了するまで次工程へ渡さない。

Secret Scannerの実行枠は8.3に従う。Queueが上限に達した場合は送信を待機させ、未検査のデータを送らない。

Control Serverへ保存した添付内容は、Artifact閲覧権限を持つProject参加者へ表示する。

添付内容の共有者、対象Task、種別、日時をAudit Eventへ記録する。

### 16.4 監査対象

- Task Contractの作成、承認、再承認
- Task作成、受領、解放、引き継ぎ
- Claim、Lease、Change Reservationの取得と解放
- Workerの開始、停止、失敗、再開
- Human Gateの作成、判断、解除
- Inviteの発行、再発行、受諾、拒否、取消し、失効
- AI ProviderとAdapterの許可、Runner OwnerによるProvider Account利用許可
- Repository由来Commandの外部通信許可
- Secret検査による送信拒否、隔離、再送
- RoleとPermissionの変更
- Mapの作成、編集、確定、Version更新
- Commit、Push、PRなどのGit操作
- Artifactの作成、変更、削除
- 添付本体の削除予定、予定解除、削除成功、削除失敗、翌日再試行
- Runnerの登録、失効
- Cancelと恒久Runner喪失時の処理
