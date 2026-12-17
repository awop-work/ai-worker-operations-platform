# Project、認証、権限

[要件定義目次](README.md)

## 招待からProject参加まで

```mermaid
sequenceDiagram
    actor Admin as Project Admin
    actor User as 招待先ユーザー
    participant Web as Web Application
    participant Server as Control Server
    participant GitHub
    participant Mail as メール配信

    Admin->>Web: メールアドレスとRoleを指定
    Web->>Server: 招待を発行
    Server->>Mail: Project情報を含まない招待メール
    Mail-->>User: 招待URL
    User->>Web: 招待URLを開く
    Web->>GitHub: GitHub Appでログイン
    GitHub-->>Web: ユーザーIdentity
    Server->>Mail: 一回限りの確認コード
    User->>Web: 確認コードを入力
    Web->>Server: 招待受諾
    Server->>Server: 状態・期限・発行者権限を再確認
    Server-->>User: 指定RoleでProjectへ参加
```

## 4. Project、ユーザー、権限 <!-- awop-requirement-id: REQ-02-04 -->

### 4.1 管理階層

一つのサービスに複数のProjectを登録できる。

Projectは、メンバー、Role、設定、Repository、Taskを共有する最上位の管理単位であり、Project間のデータ分離単位でもある。

ユーザーは複数のProjectへ参加できる。

Project数が増えてもProjectごとにVPSを増やさず、同じControl Serverで管理する。

RepositoryのCanonical Identityはサービス全体で一意に管理する。基準Branch、表示名、SSH／HTTPSなどの接続方式が異なっても、同じ正規化IdentityのRepositoryを複数Projectへ同時に登録できない。登録競争はControl ServerのTransactionとDatabaseの一意制約で直列化し、同じIdentityの同時登録では一つだけを成功させる。拒否応答、画面、Auditの公開範囲には、先に登録したProjectのID、名前、Member、Task、登録者を含めない。

Canonical Identityが異なるForkは、同じProjectまたは別Projectへ、別Repositoryとして独立して所属できる。同じProjectに属するForkだけを、Repository横断のConflict、依存、FIFO、Change Reservationの意味比較に含める。別Projectに属するForkはそのProjectの管理対象として扱い、Project間の比較対象にしない。

Project間でRepositoryを移す場合は、実行中Task、Claim、Lease、Change Reservation、Runner Binding、未確認の外部Git操作を解消してから、監査可能なunregisterを行い、その後に新しいProjectへregisterする。Repositoryを直接別Projectへ再割当する操作は設けない。

### 4.2 認証と参加

- ユーザー登録、ログイン、リポジトリ連携の権限確認に同じGitHub Appを使う
- 新規ユーザーは自分でProjectを作成できる
- 既存Projectへの参加は招待制とする
- Project AdminはメールアドレスとRoleを指定して招待する。招待先メールのユーザーが未登録でも招待できる
- 招待URLは7日間有効とし、一つの招待から参加できるユーザーは一人に限る
- 招待の状態はPENDING、ACCEPTED、DECLINED、REVOKED、EXPIREDとする
- 招待URLを開いたユーザーはGitHub Appで登録またはログインする。その後、招待先メールへ送った一回限りの確認コードでメールの所有を確認する
- 確認コードは発行から10分間有効とし、再発行時は以前の確認コードを失効させる。入力の試行回数を制限する
- 受諾時は、招待がPENDINGか、有効期限内か、確認コードが有効か、発行者が現在もProject Adminかを再確認する
- Project AdminはPENDINGの招待を取り消せる。同じProjectとメールアドレスへ再発行する場合は以前のPENDING招待を失効させる
- 招待を受けたユーザーには受諾と拒否の操作だけを表示し、参加完了まで招待メールと画面にProject名やProject内データを表示しない
- 招待Tokenと確認コードの平文は保存せず、照合用のハッシュを保存する
- 本人確認後にAWOPのセッションを発行する。GitHub Appの認証情報は[ログイン中の認証と有効期限](#47-github-appとセッション)に従って管理する
- ユーザーの内部識別には変更されにくいGitHubの数値IDを使う
- 画面にはアプリケーションのユーザー名を優先して表示し、未設定時はGitHubアカウント名を表示する

### 4.3 Project管理用Role

Project管理用Roleとその操作権限は次の固定値とする。ProjectごとにRoleの定義や操作権限を編集しない。

| Role | 固定の責務 |
| --- | --- |
| Project Admin | メンバー、Project設定、Roleの割当、初期Baseline Mapの確定、複数Taskの優先順位を管理 |
| Member | 許可されたTask受領、実行、閲覧を行う |
| Viewer | 閲覧とTaskコメントを行う。Request／Taskの作成、割当、受領、実行はできない |

Project作成者にはProject Adminを付与し、この管理用Roleを固定する。作成者本人も他のProject Adminも、作成者をMemberまたはViewerへ変更できない。Webは作成者のRoleを変更できない表示とし、Control Serverも保存済みProjectの作成者情報に基づいて変更を拒否する。他の参加者のRole変更と既存の最後のAdmin保護は維持する。

一つのProjectに複数のProject Adminを設定できる。

Project AdminはProject参加者にProject管理用Roleを割り当てられるが、Roleごとの操作権限は変更できない。

ACTIVEなProject AdminまたはMemberは、AIとの会話から自分をRequesterとするRequestとTask Contract Draftを作成できる。作成・計画見直し専用の追加Roleは設けない。

承認済みTask Contractの計画見直しは、対象と本人の関係で許可する。Queue登録前で担当Taskが未成立のRequestはRequester本人が見直せる。Taskに明示Assigneeが設定された後は、そのAssignee本人が承認済みTask Contractの範囲内で自分のTaskの計画を見直せる。Task Plan全体に他のAssigneeのTaskが含まれていても、担当者であることだけで他人のTaskを変更できない。計画見直しはTaskの割当、受領、実行、他ユーザーのRequest／TaskやTask Contractの変更権限を与えない。

Requestの作成権限は管理用Roleで決まり、Project AdminとMemberに許可し、Viewerには許可しない。参加者ごとの作成権限の付与・解除操作は設けない。RequesterまたはTask Assigneeとしての計画見直しも追加Roleを要求しない。

Web ChatとLocal Runner上のAI CLIから行う作成・見直し操作の両方について、Control Serverは現在のACTIVE Project Membership、管理用Role、Request本人またはTask Assignee本人、対象Task Contractの範囲、対象の状態・Version・競合を検査する。Viewerを拒否し、Runner本人を認証済み操作主体として確認する。Runner TokenだけでRequester／Assigneeの本人性や作成権限を代用しない。

[改善提案](./15-improvement-proposals.md)は参加者全員が閲覧できる。期間を指定した改善解析、採用・見送り、AWOPへの報告・収集前の取消しは、対象ProjectのProject Adminが行う。

Projectの管理用RoleはProject Admin、Member、Viewerの3種類とする。[AWOP管理者](./16-awop-feedback.md#243-お問い合わせの閲覧)はProjectの役割とは独立して個人に付与する。システム管理者と開発管理者のどちらも、Projectの参加者や権限を上書きできない。Project設定でAWOP管理者を追加・解除することもできない。

デプロイ、認証方式、サーバー、アプリケーション更新は運用者が管理する。AWOP管理者の初回登録と緊急復旧は、基盤側で権限を付与された運用責任者が行う。通常の追加と解除はシステム管理者が行う。[バックアップ失敗の通知](./10-deployment-and-quality.md#189-定期バックアップと復元)はAWOP本体の開発Projectへの現在の参加で判定し、通知の閲覧用に別の担当者一覧は設けない。

### 4.4 Taskの担当と受領条件

RoleはWebアプリケーションとLocal Runner上のCLIを通じた操作権限を表す。Taskの担当は、Taskごとに保存された明示Assigneeで決める。

TaskまたはTask Groupに、Work AreaやCapabilityのような技術領域の設定項目を持たせない。技術領域を担当候補の選択、割当、受領可否の判定に使わない。

Taskを受領できるのは、本人に割り当てられたTaskを選ぶか、未割当Taskを明示的に引き受ける参加中のProject AdminまたはMemberに限る。未割当の場合は[本人への割当と受領](./06-task-assignment.md#91-手動受領)を同時に確定する。ほかの人の担当Taskをそのまま受領することはできない。

Control Serverは、受領者が明示Assignee本人であること、対象ProjectのMembership、Role／Permission、依存関係、競合、Queue順、Runner／Repository Binding、実行枠を受領Transaction内で再確認する。条件のいずれかが満たされない場合は受領を拒否し、理由と解除手順を表示する。

ViewerはRequest／Taskの作成、割当、受領、実行を行えない。Project AdminとMemberの操作範囲も、現在のMembership、Role／Permission、対象Projectの状態で毎回判定する。

Task Groupは複数Taskをまとめる枠であり、Group自体に単一Assigneeを要求しない。子Taskにはそれぞれ別のAssigneeを設定でき、同じAssigneeを設定することもできる。子Taskの受領、Claim、Lease、Runner Bindingは子Taskごとに行い、Group全体への暗黙の一括割当は行わない。

### 4.5 Project Scopeの強制

Task、Execution、Artifact、Map、Runner Bindingなど、Projectに属するデータはProject IDを持つ。

Control Serverは、Browser SessionまたはRunnerの認証情報とProjectへの参加状況から操作範囲を判断する。Clientが送信したProject IDだけを認可根拠にしない。

Web、Runner、Queue、Artifactの各操作で同じ分離規則を適用し、参加していないProjectのデータや、その存在を推測できる情報を返さない。

システム管理者と開発管理者は、管理者専用のセッションで、参加していないProjectについても[次の2種類の情報](./16-awop-feedback.md#243-お問い合わせの閲覧)を閲覧できる。いずれの場合も、元のProject、Task、会話を開く権限は付与しない。

- 受付済みのお問い合わせでは、AWOPの手順名、症状、改善案、報告時点のProject名を表示する。報告元のProjectを削除した後は名前を「削除済みのProject」に置き換える。
- 「AIからの提案」では、報告の有無にかかわらず、AIによる提案の要約と対応状況、選んだ提案の詳細4項目を管理画面向けにまとめて表示する。一覧と詳細にProject名やProject IDを含めない。

ユーザーをProjectから外した場合、そのProjectに対するBrowserとRunnerの権限を失効させる。実行中のTaskは安全に停止してWAITINGにし、別ユーザーへ自動移行しない。

同じユーザーが参加している他Projectの権限とRunner Bindingは維持する。

Repositoryの所有判定、登録競争、移動前の安全条件はサービス全体の境界で検査する。一方、TaskのQueue順、依存関係、Conflict、Change Reservationの意味比較は所属Projectを越えて行わない。別ProjectのRepository、Task、Memberの存在を確認するための探索や照会も行わない。

### 4.6 Project削除と管理者による参加者削除

Project AdminはProject設定からProjectと参加者を削除できる。Serverは現在のBrowser Session、対象Projectへの参加と管理用Roleを検査する。Member、Viewer、Project外の利用者には削除を許可しない。

Project削除は設定の削除ボタン、削除意思の確認モーダル、Project名を入力する最終確認モーダルの順に行う。入力が現在の正式なProject名と完全一致した場合だけ削除でき、Server側でも名前と状態を再確認する。実行中Task、保持中のClaim／Lease／Change Reservation、未完了のGit操作が残る場合は削除を拒否し、部分的に削除しない。

削除対象はAWOP内のProject関連DataとAWOPが保存する関連ファイルであり、復元不可の削除とする。GitHubのRepository、Branch、PR、ユーザーの実RepositoryとLocal Task Worktreeは削除しない。別Projectとユーザーアカウントは維持する。参照制約、ファイル削除失敗、重複要求を安全に扱い、実際の削除が未完了の状態を削除成功と表示しない。

参加者の削除は対象の表示名を示す確認モーダルから行う。最後の有効なProject Adminを失う操作を拒否する。解除後のBrowser／Runner権限失効とTaskの安全停止は§4.5に従い、Requester／Human Gate承認者の不在は既存規則に従う。別Projectの参加と権限は維持する。本人の脱退操作は今回の追加範囲に含めない。

### 4.7 GitHub Appとセッション

[AWOP管理者](./16-awop-feedback.md#243-お問い合わせの閲覧)は `https://admin.awop.app` で個人別の管理者専用アカウントを使う。管理者ID、本人確認、復旧手段を通常のAWOPアカウントとGitHubから独立させる。管理者IDを入力し、端末に登録した管理者用パスキーで本人確認を行う。指紋認証に対応する端末では指紋を使える。サーバーはパスキーの署名、本人確認の結果と有効な管理者登録を照合してから短時間の管理用セッションを発行する。通常のログインやリポジトリ連携の情報は読み書きしない。2人目以降の登録リンクの発行と権限の解除は、システム管理者が自分の管理用パスキーで再認証して行う。リンクを受け取った本人が自分のパスキーを登録すると、事前に承認された権限が有効になる。ログインには改めて本人確認が必要になる。

Control Serverは、AWOPへのログイン時にGitHub Appから取得した本人のユーザーアクセストークンと更新用トークンを、ログイン中だけ暗号化して保持する。ユーザーアクセストークンの用途はログインとリポジトリ連携時の権限確認に限る。更新用トークンは認証情報の更新にだけ使う。RunnerのPushやドラフトPRの作成にはどちらも使わない。

AWOPのセッションと本人のユーザーアクセストークンが有効な間は、リポジトリ連携のたびに再ログインを求めず、Control Serverが本人の権限を確認する。

GitHubのユーザーアクセストークンの期限が切れたら、Control Serverが自動で更新する。更新に成功すれば、利用者は追加の操作なしでリポジトリ連携を続けられる。

更新できなかった場合も、AWOPのログインは維持する。リポジトリを連携するときにGitHubでの再認可を案内し、再認可が済むまで連携を止める。[構成マップからGitHubを開く操作](./08-maps.md#1316-構成マップからファイルを読む)にはこのトークンを使わない。

AWOPからログアウトしたとき、またはブラウザのセッションが失効したときは、そのセッションの両トークンを破棄する。失効後に更新結果が届いても、その結果を保存したり利用したりしない。[ログアウト時のセッション失効](./10-deployment-and-quality.md#187-配布物の検証とログアウト)

再認可ではGitHubの数値IDをAWOPにログインした本人のIDと照合する。本人と確認できた場合にだけ、その時点の権限で[リポジトリの連携](./09-interface-and-artifacts.md#156-リポジトリの連携条件)を再開する。アカウント名が変わっても、同じ数値IDの利用者には既存の担当TaskとRunner登録を維持する。

### 4.8 Projectの削除保留

Control Serverは[Project削除の条件](./02-project-access.md#46-project削除と管理者による参加者削除)を確認する。実行中のTask、保持中のClaim・Lease・Change Reservation、未完了のGit操作などがあり削除を拒否した場合は、Projectの状態を変えない。

削除条件を満たしたら、AWOPはS3の削除台帳を更新する。S3に接続できないなどの理由で台帳への記録を確認できず、DBにProjectが残っている場合は、Projectのステータスを「削除保留」にする。WebのProject切り替えメニューにはProject名だけを表示する。参加者がProjectを開いたら、各画面の上部に「削除保留」と理由を表示する。別端末からチケットのURLを直接開いた場合も、現在の状態と理由を取得して表示する。参加者は従来の閲覧権限の範囲で内容を確認できる。現在のProject Adminは通常の削除条件を満たせば削除を再試行できる。

削除保留中は、依頼・Taskの作成、Taskの受領・実行、Project設定の変更、改善解析、[AWOPへの報告](./16-awop-feedback.md#241-報告の確認と確定)の収集を止める。Webでは該当する操作を無効にし、Control ServerはRunner経由の操作や自動処理にも同じ制限を適用する。

DBからProjectがすでに削除され、台帳の更新だけが未確定の場合は、運営が削除記録とDBにProjectが残っていないことを照合する。Projectの削除と台帳への記録の両方を確認してから、Project Adminに削除完了を知らせる。

Projectの削除が完了しない場合は、削除保留中も含めて顧客が運営に対応を申請できる。運営は削除依頼と実際のデータを直接確認し、必要なデータを修復する。通常の削除権限は変えず、顧客のProjectに上位Roleを設けたり、失敗時に運営へ自動通知したりしない。

削除時の[報告とお問い合わせ](./16-awop-feedback.md#243-お問い合わせの閲覧)と、[復元時の削除台帳の照合](./10-deployment-and-quality.md#189-定期バックアップと復元)にも、同じProjectの削除結果を適用する。
