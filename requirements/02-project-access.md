# Project、認証、権限

[要件定義目次](../requirements-draft.md)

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
    Web->>GitHub: OAuth Login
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

### 4.2 認証と参加

- ユーザー登録とログインにはGitHub OAuthを使う
- 新規ユーザーは自分でProjectを作成できる
- 既存Projectへの参加は招待制とする
- Project AdminはメールアドレスとRoleを指定して招待する。招待先メールのユーザーが未登録でも招待できる
- 招待URLは7日間有効とし、一つの招待から参加できるユーザーは一人に限る
- 招待の状態はPENDING、ACCEPTED、DECLINED、REVOKED、EXPIREDとする
- 招待URLを開いたユーザーはGitHub OAuthで登録またはログインする。その後、招待先メールへ送った一回限りの確認コードでメールの所有を確認する
- 確認コードは発行から10分間有効とし、再発行時は以前の確認コードを失効させる。入力の試行回数を制限する
- 受諾時は、招待がPENDINGか、有効期限内か、確認コードが有効か、発行者が現在もProject Adminかを再確認する
- Project AdminはPENDINGの招待を取り消せる。同じProjectとメールアドレスへ再発行する場合は以前のPENDING招待を失効させる
- 招待を受けたユーザーには受諾と拒否の操作だけを表示し、参加完了まで招待メールと画面にProject名やProject内データを表示しない
- 招待Tokenと確認コードの平文は保存せず、照合用のハッシュを保存する
- 初期リリースではGitHubのRepository Scopeを要求しない
- OAuth Tokenは本人確認に必要な情報を取得した後に破棄し、アプリケーション独自のSessionを発行する
- ユーザーの内部識別には変更されにくいGitHubの数値IDを使う
- 画面にはアプリケーションのユーザー名を優先して表示し、未設定時はGitHubアカウント名を表示する

### 4.3 Project管理用Role

初期Roleは次の構成とする。

| Role | 既定の責務 |
| --- | --- |
| Project Admin | メンバー、Project設定、Role、操作権限、Capability、初期Baseline Mapの確定、複数Taskの優先順位を管理 |
| Member | 許可されたRequest作成、Task受領、実行、閲覧を行う |
| Viewer | 閲覧のみを行い、Taskは実行しない |

Project作成者にはProject Adminを付与する。

一つのProjectに複数のProject Adminを設定できる。

Project Adminは標準Roleと操作権限をProjectごとに設定できる。

Memberは既定でRequestを作成できる。

Project AdminはRequest作成権限をProjectごとに変更できる。

Project Adminより上位のアプリ内Roleは設けない。

デプロイ、認証方式、サーバー、アプリケーション更新はProject Roleの外側で運用者が管理する。

### 4.4 実行Capability

RoleはWebアプリケーション上の操作権限を表す。

Capabilityはユーザーが受領できるImplementation Taskの技術領域を表す。

画面ではWork Areaを「作業領域」、Capabilityを「担当可能範囲」と表示する。

Project作成時に次の標準Work Areaを用意する。

- Frontend
- Backend
- Database
- Infrastructure

Work AreaはProjectごとのデータとして管理し、Schema変更なしで追加できるようにする。

Project AdminはWork Areaを追加または無効化できる。

無効化したWork Areaは新しいTaskで選択できないが、既存Taskと監査記録からは削除しない。

TestとDocumentationは変更対象のWork Areaへ含める。専任領域として管理するProjectでは、Project AdminがWork Areaを追加する。

Project Adminはユーザーごとに、単独で担当できる領域と、一体変更を許可する領域の組み合わせを設定できる。

```text
ユーザーA
  単独領域：Frontend、Backend
  一体変更：Frontend + Backend

ユーザーB
  単独領域：Frontend
  一体変更：なし
```

CapabilityはProject単位で管理する。

同じユーザーでも、Projectごとに異なるCapabilityを持てる。

Capabilityには習熟度を持たせず、受領を許可するかどうかだけを記録する。

一体変更の組み合わせには、そのユーザーが単独で担当できるWork Areaだけを設定できる。

一体変更の許可範囲がFrontend、Backend、Databaseの場合、その部分集合であるFrontendとBackendなどの組み合わせも許可する。

TaskまたはTask Groupは、必要なWork Areaを保持する。

一つのWork Areaだけを必要とするTaskは、その領域を単独で担当できるユーザーが受領できる。

複数のWork Areaを同じユーザーが担当するTask Groupは、必要領域を含む一体変更Capabilityを持つユーザーだけが受領できる。

対応するユーザーがいない場合、Supervisorは安全に分割できるTaskへ分ける。分割できない場合はHuman Gateへ送る。

### 4.5 Project Scopeの強制

Task、Execution、Artifact、Map、Runner Bindingなど、Projectに属するデータはProject IDを持つ。

Control Serverは、Browser SessionまたはRunnerの認証情報とProjectへの参加状況から操作範囲を判断する。Clientが送信したProject IDだけを認可根拠にしない。

Web、Runner、Queue、Artifactの各操作で同じ分離規則を適用し、参加していないProjectのデータや、その存在を推測できる情報を返さない。

ユーザーをProjectから外した場合、そのProjectに対するBrowserとRunnerの権限を失効させる。実行中のTaskは安全に停止してWAITINGにし、別ユーザーへ自動移行しない。

同じユーザーが参加している他Projectの権限とRunner Bindingは維持する。
