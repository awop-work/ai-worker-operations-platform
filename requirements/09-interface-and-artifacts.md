# Dashboard、内部API、Artifact

[要件定義目次](README.md)

## Project／参加者の削除操作

管理者のProject設定にProject削除ボタンを設置する。確認モーダルから正式なProject名の入力を求める最終確認モーダルへ進む。最終入力が一致しない間は削除ボタンを無効にする。参加者一覧には管理者用の削除ボタンと対象名を示す確認モーダルを設ける。日本語で対象と削除の影響を示し、処理中、拒否、削除保留、失敗、実際の完了を区別する。成功後はProject切替と参加者一覧を最新のServer状態に合わせる。削除の認可と安全条件は[Project削除](./02-project-access.md#46-project削除と管理者による参加者削除)に従う。Project切り替えメニューには名前だけを表示する。[削除保留中](./02-project-access.md#48-projectの削除保留)のProjectを開いたら、各画面の上部に「削除保留」と理由を表示し、制限対象の操作を無効にする。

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
- Web ChatからのRequest・作業計画の相談とTask Contract承認。Local RunnerのAI CLIから開始した会話も同じProjectのRequest・Task Planへ反映する
- 本人の担当と引き受けられる未割当Taskの照会・受領。対話からの指示はLocal Runnerが取り次ぎ、受領後のWorker結果と追加判断は同じ対話に返す。正式状態と成果はWebにも反映する
- [Markdownのプレビューと候補選択](./03-request-contract.md#markdownからの依頼作成)、[優先度と実行先の選択](./06-task-assignment.md#95-次に着手するチケットの提案)
- [AIからの提案と改善解析](./15-improvement-proposals.md)、[AWOPへの報告と管理画面](./16-awop-feedback.md)
- Task DetailとTask関係図（利用者向けTask状態、依存関係、着手可能性、解除条件だけを示す）
- Taskの着手可能性、Task Assignee、Task Group
- Runner状態と実行枠
- Artifact、Evidence、Validation
- ApprovalとHuman GateのInbox
- Repository Map／Code Graph
- Impact Map
- `admin.awop.app` を直接開き、管理者専用アカウントでログインする。システム管理者と開発管理者が「AWOPの改善」で利用者の報告を扱う。各報告の「履歴を見る」から、その報告の閲覧と移動を確認できる。「AIからの提案」で各提案の詳細を確認する。AI提案の一覧と詳細には提案元のProject名を表示しない。システム管理者だけが「管理者設定」で登録リンクの発行、権限の解除と変更履歴の確認を行う。本人のパスキー登録が済むまで「登録待ち」と表示する。[利用条件](./16-awop-feedback.md#243-お問い合わせの閲覧)
- Project Adminだけが開けるProject設定。参加者の管理用Roleの割当を扱う

### 14.2 Project Dashboard

Dashboardの概要は認証済み本人が担当するTaskに絞り、次の実行判断に必要な情報を表示する。Projectへ公開されたTask BoardはProject参加者が全Taskを確認できる画面として維持する。本人識別情報を取得できない場合、他人のTaskを本人の担当として表示しない。Runner接続状態と導入は本人メニューで本人所有分だけを表示する。

承認画面の詳細は、現在の承認者本人または対象TaskのAssigneeに限って閲覧できる。未割り当てのOPEN Gateは、承認者を割り当てるProject Adminも閲覧できる。URLの直接指定やAPI呼び出しでも同じ条件を適用し、関係のないGateの判断内容・Evidence・履歴を返さない。

- READY、IN_PROGRESS、WAITING、REVIEW、CANCELING、DONE、CANCELEDのTask
- Task Assignee
- Task Group、依存関係、着手可能性、競合とdisabled理由
- WAITINGまたはdisabledを解除するための条件、その条件を満たす担当者または操作
- RunnerのAVAILABLE、PAUSED、OFFLINE
- Human Gate
- 自分が承認者となっているHuman Gateの優先表示
- リモート統合の確認が必要な理由と、構成マップの確定版・更新状況
- WAITINGの理由、次に操作するユーザー、再開可否
- 最新Artifact、検証結果、Runner再接続の状態
- 権限とTask状態に応じたCancel操作と影響確認
- Cancel後のローカル整理に失敗した場合のTitle、失敗段階、安全な理由Code、attempt数、最終試行日時、Task ID、Runner表示名。絶対Path、Raw Log、Command出力、Secretは表示しない
- Cancel後の失敗画面の操作は「再試行」と「手順を表示」に限定し、全段階の完了前にRunnerをAVAILABLEへ戻さない
- Mapの初期化状態と更新状態

DashboardとTask Boardは、Queueへ投入された時刻や数値順位を表示しない。Taskの着手可否は、Task状態、Assignee、依存Task、競合、Human Gateまたは承認、Runnerの状態、必要な検証結果など、現在の実行条件から判定する。順番待ちを表示する場合も、数値順位ではなく、先に満たす必要がある条件と解除主体を表示する。

Task Detailでは、Project参加者がそのTaskにテキストコメントを投稿し、投稿者と投稿日時付きで時系列に閲覧できる。コメントはTaskとProjectに紐付けて永続化し、Project外の利用者には閲覧・投稿させない。VIEWERを含むTask閲覧可能なProject参加者は投稿できる。空白だけの本文と長すぎる本文はServerで拒否し、投稿の成否と再試行方法を画面に示す。コメントの投稿だけでTask状態、Workflow、Human Gate判断、Request Chatを変更しない。初期範囲ではコメントの編集・削除、添付、通知を扱わない。

Project設定には操作権限の編集、権限マトリクス、「現在のユーザーの権限」一覧を置かない。管理用Roleの権限は全Projectで同じ固定値とし、Project Adminが参加者ごとに管理用Roleを割り当てる。Project AdminとMemberはRequestを作成でき、作成・計画見直し専用のRoleは割り当てない。

Task Detailには、既存の確定済みTask情報に基づく概要、利用者向けTask状態、Assignee、着手可能性、必要な解除条件を表示する。概要の根拠がない場合は推測で生成しない。Dashboard、Task Board、Task Detailの通常の見出し、一覧、主要操作には内部工程名、Queueの数値順位、内部IDの羅列、状態から自動生成した冗長な「次の操作」を表示しない。内部識別子が必要な場合は詳細情報へ分離する。

Task Detailでは、実行可否とその理由を一つの簡潔な説明として示し、依存Task、競合、Human GateまたはApproval、Runner、検証結果のうち該当する解除条件へ導線を付ける。関連するTask Group内のTask、作成済みのCommitまたはDraft PR、Integration Confirmation、Map Change Approvalなどは、存在する場合にそれぞれの詳細へ遷移できるよう整理する。存在しない成果物や承認を推測してリンクを生成しない。

Task Assigneeが権限と前提条件を満たす場合、Task Detailから、未Commit変更の検証、Commit、Push、Draft PR作成を一つの明示操作として開始できる。これはTaskの表示状態や内部工程を追加するものではなく、既存のFinalizerを順序どおりに実行する操作である。検証不合格、内容不一致、認証エラー、Remote Branch更新、競合などの場合は後続操作を表示または実行せず、TaskをWAITINGとして理由、再開条件、再開できる担当者を示す。Project設定で自動Commit、自動Push、Draft PR作成がOFFでも、この手動操作は禁止しない。ただし、自動設定のON／OFF、既存の権限、検証Snapshot照合、操作ID、再送、Audit、安全停止、Force Push禁止、自動Merge禁止の条件を変更しない。

TaskをAI CLIで受領したTask Assigneeは、同じ対話Sessionから前段落と同じ手動Finalizerを明示的に開始できる。RunnerとControl ServerはWebからの開始と同じ認可、検証、操作ID、順序、Audit、安全停止を適用する。

進捗率の算出方法は未決定とする。

工程数だけで機械的に百分率を出すと誤解を招くため、利用者向けTask状態と完了条件を先に表示する。

Webでチケットを開いたとき、そのチケットと、そこに紐づいているチケットをひと目で把握できるようにする。[追加調査が必要な場合](./03-request-contract.md#67-追加調査と実装チケットの受領条件)は、実装チケットから調査チケットとその結果を確認でき、調査チケットからも対象の実装チケットを開ける。複数のチケットが紐づいている場合も、どのチケット同士がつながっているかを画面上で見分けられるようにする。[Task詳細とTask関係図](./09-interface-and-artifacts.md#141-主要画面)

Task Boardには依頼者本人の再承認を待つTaskを示す。Task詳細から[追加修正のコメントと承認](./07-conflict-and-gates.md#111-同じ責務内の範囲変更)や[自動修正後の判断](./04-workflow.md#710-自動修正と担当者の判断)に進める。

### 14.3 Baseline Map初期解析画面

WebのProject設定でRepositoryと基準Branchを登録した時点で、そのRepositoryの初期解析を永続的に予約する。登録したProject Adminの現在の権限、Runner所有者の現在のProject権限、Repositoryへの実行許可、ローカルフォルダ接続、現在のRunner Session・CLIの利用可能状態が揃ってから、既存の読み取り専用初期解析を自動で開始する。Runnerが未接続または利用不可の場合は予約を保持し、本人が停止したRunnerを自動再開しない。既存Repositoryを変更の導入だけで一斉に解析せず、同じRepositoryへの重複受付と不確定な委譲結果による自動再実行を防ぐ。

初期解析は自動で予約する。[確定マップ・実行中の解析・下書きがない場合](./08-maps.md#137-既存repositoryの初期解析)は構成画面で再解析を選べる。初期解析の準備待ち・進捗は、構成画面へのアクセスと表示Repositoryの切り替え時に進捗専用モーダルで確認できるようにする。開始条件・Runner選択・開始操作はモーダルに表示しない。閉じた後は同じRepositoryの進捗更新や再取得だけでは開き直さず、「解析の進捗」から再表示できる。構成画面を開いたことや表示Repositoryを切り替えたことを解析開始の契機にしない。作成された下書きの提出・確定は既存の権限に従う明示操作とする。

確定Mapの再分析は手動操作を維持する。開始前に対象Repository、基準Branch、実行ユーザー、読み取り専用であることを確認し、AI利用量を表示しない。Runner状態と開始確認にはプロフィールと同じ本人Runner Availability APIと表示判定を使う。モーダルを開いている間は5秒間隔を目安に確認し、本人による停止・再開・手動再取得後も再取得する。状態不明・取得失敗・利用不可時は開始を許可せず、状態変更で古い確認と取得応答を無効にする。Projectとの連携状態は現在の稼働状態と区別する。

構成マップの下書き確認では、解析相関ID、任意監査メモ入力、表示名・説明の編集欄を表示しない。編集項目がないため下書き保存ボタンも表示しない。Project Adminが自分の下書きを確定する操作は解析結果の内容を変更せず提出・確定を順に行い、Memberの提出と権限境界を維持する。操作の監査記録はサーバーで自動保存する。

ダッシュボードのRepository一覧カードは「プロジェクト構成」とする。Repositoryごとの「分析済み」は確定済みの現行Mapがある場合だけ表示し、下書きが保存されているだけの場合は「未分析」とする。「プロジェクト構成を開く」の共通ボタンは設けず、各Repository行から構成画面を開き、選択したRepositoryを表示対象として引き継ぐ。

初期解析の受付済みとRunnerでの解析開始を区別する。解析中の段階、開始時刻、最後に進捗報告を受け取った時刻を表示する。AnalysisBindingのACTIVEと委譲受付だけを解析中の根拠にしない。結果送信中、Control ServerがDraftを保存した下書き確認待ち、明示失敗、要求の期限切れを区別し、下書き保存とMap確定を混同しない。

選択中Repositoryが下書き確認待ちになったら、同じAnalysisBindingにつき一度だけ下書き本体を再取得し、下書きを表示する。再分析モーダルを表示していた場合は閉じて下書き欄へ移動する。取得失敗をモーダルの裏に隠さず、手動で再取得できるようにする。既に表示している下書きの編集内容を自動取得で上書きせず、解析の再実行・下書き保存・提出・確定も自動で行わない。

プロジェクト構成へのアクセス時と表示Repositoryの切り替え時は、初期解析の準備待ち・進捗だけをモーダルに表示する。下書き確認待ちになったら進捗モーダルを閉じて下書きを表示する。下書き確認待ちや確定Mapの表示時には進捗モーダルを自動表示しない。

Runnerは処理中の進捗を10秒間隔を目安に報告する。最後の報告から60秒以上経過した場合は、最後に確認した段階と時刻を示して「進捗を確認できません」と表示する。報告途絶だけで解析停止や失敗を断定しない。画面は自動解析の準備待ちまたは進行中の選択対象だけ5秒間隔を目安に再取得し、ページ移動後も永続記録から状態を確認できる。Browser離脱による解析取消、自動再実行、進捗率と残り時間予測、部分Draftの保存・承認は追加しない。

[一括再解析](./08-maps.md#1314-一括再解析)では閲覧中の下書きと位置を維持し、別のリポジトリの下書きが届いたことを通知する。構成画面から[コードグラフ](./08-maps.md#1315-コードグラフ)と[確定版ごとのファイル](./08-maps.md#1316-構成マップからファイルを読む)を確認できる。

### 14.4 担当者への通知と既読

追加修正の承認依頼、仕様の再承認後の計画見直し、自動修正の上限に達した後の判断依頼は、いずれもそのTaskを受領した担当者本人だけに通知する。

通知のたびに対象チケットに未読の印を付ける。AWOPのWebを開いている端末では、トーストに対象Taskと次の内容を表示する。

- 追加修正の承認依頼では、追加ファイルと理由を記載したコメント本文を表示する。
- 仕様の再承認が済んだときは、担当者が計画を見直せるようになったことを知らせる。依頼者とSupervisorの会話は表示しない。[会話の公開範囲](./03-request-contract.md#63-公開範囲)
- 3回目の修正後も合格に至らなければ、上限に達し、担当者の判断が必要なことを知らせる。

Webを閉じていた端末では、次に開いたときに未読の印だけを表示する。閉じている間に届いた分のトーストは表示しない。

Control Serverは、担当者ごとに各チケットのどの通知まで既読かを記録する。担当者がいずれかの端末で対象チケットを開くと、その時点までの通知が本人の全端末で既読になる。後からWebを開いた端末にも既読を反映する。トーストが消えたり、ほかの人が同じチケットを開いたりしても、担当者の未読の印は消えない。

Control Serverは通知の配信時と未読の表示・既読の記録時に、担当者本人であることとProjectへの参加を確認する。Projectを外れた人に通知や未読の印を表示しない。[Projectの権限](./02-project-access.md#45-project-scopeの強制)

同じチケットに次の通知が届けば、再び未読の印を付ける。以前の通知に対する既読の反映が遅れても、新しい通知は未読のままにする。既読にしても承認状況は変わらず、計画の見直しや作業の再開も始まらない。

## 15. 内部APIと外部連携 <!-- awop-requirement-id: REQ-09-15 -->

### 15.1 内部API

Web BrowserとControl Server、Local RunnerとControl Serverの通信には内部APIが必要である。

BrowserはSession Cookieを使い、Local RunnerはRunner Tokenを使う。

Webでは、ほかの人への割当と担当の解除に担当者変更APIを使う。このAPIにはRunner IDを送らず、受領も実行も開始しない。本人が未割当のTaskを引き受けるときも、既に自分が担当するTaskを受領するときも、実行先のRunner IDを添えて受領専用APIを一回呼ぶ。 [受領条件と実行先の選択](./06-task-assignment.md#96-実行先の選択)

Runnerが受領済みのTaskの実行指示を取得する操作は、本人がTaskを受領する操作と区別する。実行の直前にWebの担当者変更APIや受領専用APIを呼び直さない。

Runnerとの通信はRequestの会話とTask Contract承認、承認済みTask Contractに沿った作業計画の相談、候補照会とTask受領、改善解析、通知と既読、Heartbeat、状態通知、Artifact転送、Map Version通知を扱う。CLIからの作成・承認・計画操作はRunner経由でControl Serverへ送信し、Control Serverが本人とProjectの権限を再確認して永続化する。

CLIからのTask受領もRunner経由でControl Serverへ送信し、Web受領と同じ認可・競合・Claim・Lease・Change Reservationの判定を使う。Runnerは受領、実行開始、WAITINGと解除条件、再開、検証、Commit／Push／Draft PR、完了・中止の正式な結果をControl Serverへ送り、Webに反映する。CLIに表示した会話全文、許可画面、未加工Session出力はWebへ自動転送しない。

Control ServerはRunnerへ送る操作ごとに変更されない操作IDを発行する。同じ操作IDと同じ実行内容を再受信したRunnerは処理を繰り返さず、保存済みの結果を返す。同じ操作IDで実行内容が異なる場合は拒否する。

異なる操作IDは別操作として扱い、自然言語の意味が似ているという理由では重複と判定しない。

Commit、Push、PR作成の結果通知が失われた場合、RunnerはRepository、Branch、Commit、PRの実状態を確認してから結果を再送する。Git操作を無条件に再実行しない。

再接続時は、最後に処理した操作、Checkpoint、Worktree、Local Git、Remoteを照合する。一致を確認できないTaskはWAITINGにして、確認または復旧の手順を表示する。

Task表示と手動FinalizerのRuntime実装に入る前に、後続Runtime Ticketで次のContractを確定する。以下は未決定事項であり、この要件だけではAPI、DB、Protocol Schemaの変更を受入済みとしない。

- Browserから手動Finalizerを開始するRequestの認可条件、操作ID、冪等性、受付・進行・失敗・再開の結果、disabled理由の表現
- Taskの着手可能性、依存・競合・承認・Runner・検証結果、解除主体をDashboardとTask Detailへ返すRead Modelと、関連Task／Commit／Draft PR／Approvalへの参照形式
- 自動Finalizer設定と手動の一括操作の境界、検証から各Git操作までのCheckpoint、部分完了後の再開規則、Audit／Integration Evidenceの記録項目
- 未Commit変更、検証Snapshot、Worktree、Commit、Remote Branch、Draft PRの内容照合を既存Contractで表現できるか、できない場合の最小限のVersion／Migration方針

### 15.2 外部向けAPI

外部プログラムがAPI Tokenを使ってRequestを作成する機能を提供しない。

Request作成、質問回答、Task Contract承認、承認済みTask Contractに沿った作業計画の相談はWeb ChatとLocal Runner上のAI CLIの両方で扱う。会話を始めた入口でチケット化まで進める。Human Gateの判断はWebアプリケーションで扱う。

### 15.3 GitHubとRepository

ログインとリポジトリ連携には[同じGitHub App](./02-project-access.md#47-github-appとセッション)を使う。利用者はリポジトリのURLを指定してProjectを作成できる。個人所有とOrganization所有の非公開リポジトリを扱う。

連携には、GitHub Appと本人の両方に対象リポジトリへのアクセスが許可されている必要がある。個人所有の場合、この条件を満たす共同作業者も連携できる。ログイン本人と対象リポジトリはそれぞれGitHubの数値IDで照合する。既存Projectへの追加は、そのProjectのProject Adminが行う。[認証と参加](./02-project-access.md#42-認証と参加)・[Project管理用Role](./02-project-access.md#43-project管理用role)

Private Repositoryを含むGit操作は、Local Runner上のCloneとローカルのGit、SSH、GitHub CLI認証を使う。

Control ServerはRepositoryをCloneせず、RunnerのGit認証情報を保存しない。

Control Serverは、正規化したRepository識別子、基準Branch、Commit SHA、Map、Taskの読み書き範囲を保存する。

### 15.4 AI CLI

必須AdapterはCodex CLIとClaude Codeとする。RunnerとControl Server間の会話・Task・Execution結果は共通の契約を使い、各CLI固有の起動方法と入出力はLocal Runner内のAdapterで吸収する。受け入れ時に両CLIへの実接続を検証する。

Runner Ownerは自分のLocal Runnerに設定した認証済みCLIを選択する。Project AdminによるAI ProviderまたはAdapterのProject単位の個別許可と、Runner OwnerによるProvider AccountのProject単位の追加許可は要求しない。Taskを実行する場合、対応するAdapter、ローカル認証、Runner／Repository Binding、Taskの実行権限を満たさない場合はAI CLIを起動しない。Task受領前の操作には[操作別の権限と実行範囲](./05-local-runner.md#87-local-runnerの実行境界)を適用する。

AI CLIのLogin情報とAPI KeyはLocal Runner側に保持し、Control Serverへ送信しない。

AI CLIは、Task Contract、Taskに必要なファイルまたはコード断片、Test結果の抜粋を外部AI Providerへ送信できる。Repository全体、Taskと無関係なファイル、認証情報、Secret候補、Raw Logを意図的なContextとして渡さない。

AI CLIが読み取った内容は外部AI Providerへ送信され得る。Runner OwnerはCLIの設定と選択時に送信対象とProviderの利用条件を確認する。Project設定にProvider／Adapter許可の入力や一覧を設けず、実行ごとの追加許可も求めない。

Local Runnerは、Providerとの暗号化通信を後から検査する方式に依存せず、AI CLIへ渡すPath、Context、環境変数を起動前に制限する。Control ServerにはTask実行に使ったProviderとAdapterを記録し、Provider Accountの認証情報は記録しない。

### 15.5 メール配信

招待メールで配信サービスへ送る情報は、招待先メールアドレス、招待URL、招待Token、確認コードに限る。Project名とProject内データは送らない。

運営宛てには[本番の定期バックアップ失敗](./10-deployment-and-quality.md#189-定期バックアップと復元)を通知する。運用通知の本文にProject名、Project内のデータ、個人情報、秘密情報、内部ログを含めない。

### 15.6 リポジトリの連携条件

Organization所有の非公開リポジトリをAWOPに初めて連携するときは、新規Projectの作成時も既存Projectへの追加時も、操作する本人にGitHub側で対象リポジトリの管理権限を求める。Organization全体の管理権限は不要とする。連携に必要な権限を確認できない場合、AWOPはリポジトリを登録せず、初期解析も予約しない。

リポジトリの管理者が自分でGitHub Appを導入できるように、AWOPのGitHub AppはOrganizationの権限とリポジトリのAdministration権限を要求しない。Organizationがリポジトリ管理者によるGitHub Appの導入を制限している場合は、GitHub側でOrganizationのオーナーが導入または承認するまで連携できない。

連携後、担当者は通常の受領条件を満たせば自分のRunnerでTaskを受領できる。個々のTaskの受領にGitHub側のリポジトリ管理権限や管理者による再承認は求めない。[Taskの担当と受領条件](./02-project-access.md#44-taskの担当と受領条件)

対象リポジトリと基準ブランチの登録時に初期解析を予約する。Runnerが利用可能になり、必要な権限、リポジトリの実行許可、ローカルフォルダとの接続が確認できたら、Runnerが読み取り専用の解析を開始する。解析結果は構成マップの下書きとして保存し、Project Adminが確定する。すでに連携済みのリポジトリを別のProjectへ重複登録することはできない。[ProjectとRepositoryの境界](./02-project-access.md#41-管理階層)・[初期解析の予約と開始](./09-interface-and-artifacts.md#143-baseline-map初期解析画面)

#### GitHub Appがアクセスを失った場合

連携済みの非公開リポジトリからGitHub Appが外れた場合や、Appが必要な権限を失った場合、AWOPのWebではそのAppの権限を必要とする操作を停止する。既存の連携情報と保存済みの構成マップは維持する。AWOPでマップの閲覧権限を持つ人は、引き続きマップを見られる。

Control Serverは、リポジトリ連携時に必要な権限を確認できなければ、理由と対処方法を表示する。Appの導入や対象リポジトリへの許可が必要な場合は、その設定を確認するよう案内する。次の連携操作で権限を再確認し、条件を満たせば操作を再開できる。Appのアクセスが失われても、[GitHub上での閲覧](./08-maps.md#1316-構成マップからファイルを読む)には利用者自身の権限が適用される。

Appのアクセス喪失だけを理由にRunnerの作業は止めない。コミットには手元のGitを使う。PushとドラフトPR作成では、[担当者本人の認証と権限](./09-interface-and-artifacts.md#157-pushとドラフトpr作成)を操作ごとに確認する。AWOPのProjectから外れた利用者には、[Projectの権限失効](./02-project-access.md#45-project-scopeの強制)を適用する。

### 15.7 PushとドラフトPR作成

Webと受領時のCLIで、対象リポジトリ、作業ブランチ、[今回のPRの提出先](./04-workflow.md#77-finalizer)を区別して表示する。提出先を変更する要求には、対象Task、リポジトリと変更前の選択の版を含める。古い版からの上書きは拒否する。

RunnerがTaskの変更をPushしてドラフトPRを作成するときは、AWOPにログインしてそのTaskを受領した担当者本人のGitHub権限を使う。手動実行でもProject設定による自動実行でも、Pushには本人のGit認証を、ドラフトPR作成には本人として認証されたGitHub CLIを使う。

各操作の前に、Runnerが使う認証が担当者本人に対応することを確認する。別アカウントで認証されている場合、本人の認証を確認できない場合、または必要な権限が不足する場合は、その操作で停止し、Taskを待機中にする。担当者は理由と再開条件を確認できる。Push済みであれば、再開時にリモートの状態を照合し、未完了の段階から進める。[Finalizerの実行と再開](./04-workflow.md#77-finalizer)

GitHubでドラフトPRの作成に成功し、Control Serverに成功通知が届かなかった場合、再接続後にRunnerが対象リポジトリ・作業ブランチ・提出先・コミットと既存のPRを照合して結果を再送する。GitHub上の該当PRは1件のまま、AWOPの対象TaskにそのPRの作成成功が記録される。[結果通知の再送](./09-interface-and-artifacts.md#151-内部api)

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
- Validation結果（今回実行した検査と再利用元の区別、照合に使った識別子と理由）
- [条件ごとの評価と次の確認内容](./04-workflow.md#未確認の条件を次の実行に引き継ぐ)、[判定の正誤を確かめた根拠](./15-improvement-proposals.md#評価の見逃しと誤った差し戻し)への参照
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

構造化Artifact MetadataとArtifact lifecycle AuditはProject存続中に自動削除しない。添付本体の保持起点は、関連Taskが終端状態になり、かつTask、Human Gate、Decision、Release Evidence等の有効参照がなくなった時点の遅い方とする。0〜60日は通常保持し、60日目に`PENDING_DELETION`、60〜90日は30日の猶予とし、90日目に有効参照を再確認して削除する。猶予中に有効参照が戻れば削除予定を自動解除する。削除失敗は`DELETE_FAILED`として本体を保持し、削除済みと記録せず翌日に再試行する。強制削除機能は対象外とする。

添付本体を削除した後もArtifact ID、種別、容量、Hash、作成者、作成日時、削除日時、削除理由、Audit Eventを保持する。Download／Exportなど未定義の利用機能、個別Artifact復元、User向け復元、自動復元、復元UIは追加しない。

DBとArtifact Volumeは暗号化Storageを使う。添付本体はArtifactごとのrandom IVと認証Tagを持つAES-256-GCMで暗号化し、BackupはVPS外送信前に別鍵で暗号化する。鍵はVersionを持ち、Repository、DB、Artifact、Backupへ保存しない。添付の暗号化鍵は運用者のmacOS KeychainとOffline recovery copyで管理し、Backup専用鍵は[17.1の管理条件](./10-deployment-and-quality.md#171-初期構成)に従う。Secret、鍵、IV、認証Tagその他の暗号化内部値を画面・Log・Auditへ出さない。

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
- Task実行に使ったAI CLI、Adapter、Provider
- Repository由来Commandの外部通信許可
- Secret検査による送信拒否、隔離、再送
- 参加者の管理用Roleの割当・解除
- Mapの作成、編集、確定、Version更新
- Commit、Push、PRなどのGit操作
- Artifactの作成、変更、削除
- 添付本体の削除予定、予定解除、削除成功、削除失敗、翌日再試行
- Runnerの登録、失効
- Cancelと恒久Runner喪失時の処理
- AWOP管理者の初回登録、登録リンクの発行・再発行・取消し、登録完了と権限付与、解除、復旧、問い合わせの閲覧・移動。登録リンクの原文は記録しない。実行者、日時、対象、操作、権限の変更前後を記録する。権限の変更履歴はシステム管理者だけに返し、問い合わせの本文・報告元の名前を記録に複製しない。

### 16.5 Git操作の監査と保存失敗

対象Taskから、Finalizerが行ったコミット、Push、ドラフトPR作成の監査記録と、担当者のLocal Runnerが行った統合確認の監査記録をそれぞれたどれるようにする。Finalizerは自動マージを行わない。[Finalizerの役割](./04-workflow.md#77-finalizer)・[統合の確認](./04-workflow.md#79-doneへの遷移)

Git操作や統合確認が成功し、監査記録の保存だけに失敗した場合は、実際の結果と保存の失敗を区別する。存在しない監査イベントIDを返さず、すでに満たしたTaskの完了条件は維持する。[監査対象のGit操作](./09-interface-and-artifacts.md#164-監査対象)

Control PlaneはDBへの保存に関する次の三つの結果を、HTTPステータスと安定したエラーコードの組み合わせでWebとLocal Runnerに伝える。DB内部のエラー本文や秘密値は返さない。

| 分類 | 判定条件と利用者への案内 |
| --- | --- |
| 一時的に利用不可 | DBが一時的に利用できず、保存されていないことが分かる。利用可能になってから再試行するよう案内する。 |
| 保存失敗 | 一時的な利用不能以外の理由で保存できなかったことが確定している。保存に失敗したことを伝える。 |
| 保存結果が不明 | DBとの通信断などで保存の成否を確認できない。結果が不明であることを伝え、元の操作と保存済みの状態を照合する。成否が分かるまで同じ操作を繰り返さない。 |
