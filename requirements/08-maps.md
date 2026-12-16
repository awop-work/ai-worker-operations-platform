# MapとRepository解析

[要件定義目次](README.md)

## Map生成と更新

```mermaid
flowchart TB
    STATIC["静的解析"]
    CODE["Repository Map / Code Graph"]
    LINK["Impact Mapと関連付け"]
    SUP["機械判定で未確定の箇所をSupervisorが確認"]
    BASE["Baseline Map"]
    PLAN["Planned Impact"]
    IMPLEMENT["実装と検証"]
    VERIFIED["Verified Impact"]
    REMOTE["Remote基準Branchへの統合確認"]
    MATCH{"Git差分・検証記録・<br/>Verified Impactが一致するか"}
    UPDATE["Baseline Mapを増分更新"]
    KEEP["確定版を維持・検証と統合の根拠を保持"]

    STATIC --> CODE --> LINK --> SUP -->|管理者が下書きを確定| BASE
    BASE --> PLAN --> IMPLEMENT --> VERIFIED --> REMOTE --> MATCH
    MATCH -->|一致| UPDATE --> BASE
    MATCH -->|不一致またはNode未確定| KEEP
    REMOTE -->|ほかの完了条件を満たす| DONE["Task完了"]
```

## 13. Repository Map、Code Graph、Impact Map <!-- awop-requirement-id: REQ-08-13 -->

### 13.1 二種類のMap

Repository Map／Code GraphとImpact Mapを作成し、両者を関連付ける。

```text
Impact Map
  機能、画面、フォーム要素、API契約、DB上の意味
              │
              │ implements／consumes
              ▼
Repository Map／Code Graph
  Repository、ファイル、Module、Symbol、import、call、Route、Schema
```

Repository Map／Code Graphはコード上の事実と依存を表す。

Impact Mapはプロダクト上の意味、Taskの変更意図、機能間の依存を表す。

ファイルまたはSymbolの重複はCode Graphで検出し、追加と削除などの意味上の矛盾はImpact Mapで検出する。

### 13.2 解析順序

解析は、トークンを使わない静的解析から始める。

```text
静的解析
    ↓
Repository Map／Code Graph
    ↓
Impact Mapとの関連付け
    ↓
機械判定で解決しない箇所だけSupervisorが確認
```

TaskごとにRepository全体をAI CLIへ読み込ませない。

Code Graphで対象を絞り、関連するMapと必要なコード断片だけをSupervisorまたはWorkerへ渡す。WorkerはEvidenceを提出し、SupervisorがMap変更案を作る。Control Serverは形式、権限、参照先、Map Versionを確認して反映する。

### 13.3 Mapの粒度

Impact Mapは機能、画面、フォーム要素、API契約、DB上の要素を中心に構成する。

Repository Map／Code Graphはファイル、Module、Symbol、import、call、Route、Schemaを扱う。

解析では基準コミットを固定する。TS/TSX/JS/JSXでは静的なimportとcallを解析する。コード、tsconfig、pluginは実行せず、.env/.env.*、symlink、submodule、未追跡変更は対象外とする。動的呼び出しなど解決できない参照は、確定した関係として保存しない。Webでは読み込み関係と呼び出し関係を切り替え、未解決の呼び出し件数を表示する。

登録済み構成も管理者が明示的にコードグラフを再解析できる。結果は下書きとして保存し、既存の認可・Binding・Map Versionの確認を経て確定するまで現在の構成を変更しない。

SymbolとRepositoryからの相対Pathは、Repository Map／Code GraphのNode情報として管理する。

相対PathはRepository Rootを基準とし、Local Runner上の絶対PathをControl Serverへ送信しない。

ASTの各要素をImpact Mapのノードにはしない。

Taskで変更された箇所は、必要に応じてFieldまたはSymbol単位まで段階的に詳細化する。

### 13.4 Mapの状態

| 状態 | 内容 |
| --- | --- |
| Baseline Map | 基準Branchをもとに最後に確定した構成。対応するCommit SHAを記録する |
| Planned Impact | 承認済みまたは実行中Taskの変更予定 |
| Verified Impact | Task用Branchで実装と検証が完了した変更 |

Baseline Mapは、確定済みのRepository Map／Code Graph、Impact Map、両者の関連付けを一つのVersionとして扱う。

Planned ImpactとVerified Impactは内部のMap更新段階とし、DashboardのTask状態には追加しない。

未統合の変更も競合判定に使う。

Local Branchだけへの統合ではBaseline Mapに反映しない。統合の確認と構成マップの更新は別に判定する。

### 13.5 増分更新

各Mapは基準Commit SHAと対応付ける。

リモートの基準Branchへの統合後、Git差分、検証記録、Verified Impactが一致し、ノードの対応が確定した範囲を自動反映する。[実装Taskの完了](./04-workflow.md#79-doneへの遷移)はマップ更新の処理中や失敗時も妨げない。

担当者のRunnerは統合を確認した後、Git差分に含まれるファイルと、依存関係を確認できた周辺ノードを再解析する。Supervisorは起動時と更新案の適用前に最新のマップの版を確認する。手動確定などで版が進んでいれば、Control Serverは古い更新案をそのまま適用しない。Supervisorは最新の版と変更履歴から影響を再評価する。[解析範囲](./08-maps.md#135-増分更新)・[版の照合](./08-maps.md#139-versionと同時編集)・[解析と反映の分担](./08-maps.md#1312-repository解析の共通方式)

過去の完了済みTaskについて、当時のチケットと変更箇所の対応は遡って補わない。次回の手動再解析では、その時点の基準ブランチの構成を下書きに取り込み、Project Adminが確定してから現行マップに反映する。[手動再解析と下書きの確定](./09-interface-and-artifacts.md#143-baseline-map初期解析画面)

Taskの変更が基準ブランチに統合された後、Git差分、検証記録、確認済みの影響範囲が一致し、改名前後で同じノードだと確定できる場合は、既存のノードIDを引き継いで構成マップを自動更新する。改名前にそのノードと関連付けたTaskからも、同じノードを参照できる。[増分更新](./08-maps.md#135-増分更新)・[ノードとTaskの関連](./08-maps.md#1310-nodeとtaskの関連)

記録が一致しない場合や、改名・分割・統合後のノードと元のノードの対応を確定できない場合は、現在のマップを保持する。担当者への承認依頼も、未反映の変更を管理するための追加記録も作らない。Taskの検証記録と統合の根拠は保持する。

後続のTaskが同じファイルを変更した場合は、その統合時に再解析し、更新条件を満たせばマップに反映する。手動で再解析した場合は、Project Adminが下書きを確定した時点で反映する。[増分更新](./08-maps.md#135-増分更新)・[手動再解析と下書きの確定](./09-interface-and-artifacts.md#143-baseline-map初期解析画面)

Map全体の再生成は、Map破損、解析方式変更、Project Adminによる明示操作など、必要な場合に限る。

### 13.6 新規Projectの初期状態

新規システムでは、Project作成時に空のBaseline Mapを内部Version 0として用意する。利用者に表示する0始まりの番号は1始まりへ変換し、内部の更新検知番号は変更しない。

Taskの統合に合わせてMapを増分更新する。

### 13.7 既存Repositoryの初期解析

構成画面はRepository単位で解析・表示する。複数Repositoryを登録したProjectでも表示対象を一つ選び、そのRepositoryのMap、解析状態、Draft、確定操作を扱う。別Repositoryの解析済み状態を理由に未解析Repositoryの初期解析を禁止しない。Project全体の関係Map、一括解析、Repository間の関係付けは第2リリース以降の対象とする。

構成の閲覧権限を持つ利用者は表示Repositoryを切り替えられる。再解析の依頼とBaselineの確定はProject Adminが行う。画面を開いたときと利用者が最新状態の再取得を選んだときに保存済みの最新内容を取得する。進行中の選択対象は5秒間隔を目安に再取得する。開始済み解析は画面の移動・終了と独立してRunnerで実行する。

対象リポジトリと基準ブランチの登録時に初期解析を予約する。Runnerが利用可能になり、必要な権限、リポジトリの実行許可、ローカルフォルダとの接続が確認できたら、Runnerが読み取り専用の解析を開始する。解析結果は構成マップの下書きとして保存し、Project Adminが確定する。すでに連携済みのリポジトリを別のProjectへ重複登録することはできない。[ProjectとRepositoryの境界](./02-project-access.md#41-管理階層)・[初期解析の予約と開始](./09-interface-and-artifacts.md#143-baseline-map初期解析画面)

解析には通常Project AdminのRunnerを使う。対象Repositoryを持っていない場合は、そのRepositoryを登録しているユーザーへ読み取り専用解析を委任できる。委任されたユーザーの権限は解析とDraft提出に限る。

確定マップがないリポジトリで、初回解析が実行中でなく下書きもないと確認できたら、構成画面に再解析ボタンを表示する。Project Adminは失敗通知を待たずにそのボタンから初回解析を開始できる。Control Serverは開始時に予約と実行状況を照合し、自動開始と手動操作が重なっても同じ解析を重複して実行しない。進捗通知が途絶えただけで停止とは判断せず、最後に確認できた段階と時刻を表示する。下書きが保存済みで画面への読み込みだけが失敗した場合は、保存済みの下書きを再取得できる。[初期解析の進捗と下書きの表示](./09-interface-and-artifacts.md#143-baseline-map初期解析画面)

Runnerが初回解析でCodexを実行中にControl Planeとの接続が切れた場合、RunnerはそのCodexの実行を停止する。再接続後は同じ解析の停止結果をControl Planeに返す。

### 13.8 Baseline Map Draft

初期解析結果はBaseline Mapへ直接反映せず、Draftとして保存する。

解析担当者はDraftを確認し、修正が必要な場合はSupervisorへ依頼する。初期解析の下書き確認画面では表示名や説明を直接編集しない。

解析担当者はDraftを提出できる。Baseline Mapとして確定できるのはProject Adminだけとする。Project Adminは自分が作成した下書きの提出・確定を一つの明示操作で行える。途中の失敗や競合で後続操作を進めず、各操作の監査記録を保持する。

### 13.9 Versionと同時編集

版番号はProjectで共有し、各リポジトリの基準コミットは個別に記録する。履歴から、そのProjectで確定した全版を選べる。別のリポジトリだけが更新された版では、選択中のリポジトリに変更がないことを示し、直前の構成と基準コミットを使う。

MapはVersionと変更履歴を保存する。

手動編集では、画面から変更後の値と必要な場合の理由だけを入力する。

Control Serverは操作者、対象、変更前後、種別、日時、Map Versionを自動記録する。

Supervisorは起動時と変更適用前に最新Versionを確認する。古いVersionを基準にした変更案は適用せず、最新Versionと変更履歴から影響を計算し直す。

表示名などの軽微な変更は次回同期で読み込む。

意味または依存関係に影響する変更は、解析結果を再評価する。

### 13.10 NodeとTaskの関連

NodeはProject内で継続して利用し、Taskごとに同じ意味のNodeを作り直さない。

NodeとTaskは多対多で関連付ける。

Task Impactは対象Node ID、変更操作、変更前の前提、変更後の予定、Map更新段階、Evidenceを保持する。

既存Nodeを参照するTask Impactには、相対PathとSymbolをArtifactとして重複保存しない。

Mapに対応する既存Nodeがない場合、Supervisorは新規Symbolや実装場所をPROPOSED Nodeとして提案する。

Nodeには変更されない内部IDを割り当てる。

表示名、実装場所、API Pathなどが変わっても、意味が継続している場合は同じNode IDを使う。

PROPOSED NodeはTaskの実装、検証、Remoteの基準Branchへの統合後にACTIVEとしてBaseline Mapへ反映する。

廃止したNodeは履歴を残してRETIREDとし、重複Nodeを統合した場合はMERGEDと統合先を保持する。

AI CLIへMap全体を渡さない。

Nodeの永続化、ID、状態、Version、関係の整合性はControl Serverが管理し、Supervisorは意味判断と変更案の作成を担当する。

### 13.11 MapとEvidenceの最小Schema

Control Serverでは、次の情報をMap更新と競合判定の共通形式として管理する。

| 記録 | 保持する内容 |
| --- | --- |
| Map Version | Version番号、状態、Repositoryごとの基準Commit、作成元、日時 |
| Map Node | 変更されないNode ID、Map種別、Node種別、識別Key、表示名、責務、親Node、状態、統合先 |
| Map Edge | 接続元、接続先、関係種別、状態、Evidence参照 |
| Map Change Set | 基準Version、対象Task、NodeとEdgeの追加・変更・廃止案、適用状態 |
| Task Impact | Task、対象Node ID、READまたはWRITE、操作種別、変更前後の前提、Map更新段階、Evidence参照 |
| Evidence | 作成元、種別、Task、要約、検証結果、共有Artifact参照、日時 |

Nodeの状態はPROPOSED、ACTIVE、RETIRED、MERGED、Task Impactの段階はPLANNED、VERIFIED、BASELINEとする。Evidenceは判断根拠であり、単独ではMap変更やTask実行を承認しない。

### 13.12 Repository解析の共通方式

Repository解析は言語、Framework、ArchitectureをProjectの利用条件にしない。

Local Runnerは共通InterfaceからAnalyzerを呼び出し、結果を13.11の形式へ変換する。AnalyzerはMapを直接変更せず、Node、関係、Evidence、確定できなかった箇所を変更案として提出する。

GitからDirectory、File、変更差分を取得するGeneric Analyzerを必須とする。

言語、Framework、Schemaを詳しく解析するAnalyzerは、後から追加できるようにする。

追加AnalyzerがないRepositoryでも、File単位のMap、Task Impact、競合判定を利用できる。

Local RunnerはRepositoryごとに解析できた範囲と未確認事項を記録する。解析能力がFile単位に限られることだけを理由にExploreを必須にはしないが、競合判定を左右する未確認事項がある場合はExploreまたはConflict Reviewへ送る。

Generic Analyzerと追加AnalyzerはFeature名やUse Caseを自動確定しない。

SupervisorはTask Contractと解析済みの関連範囲を使って、Impact MapとCode Graphの関連付けを提案する。

初期解析ではRepository全体を解析する。ただし任意階層の.envと.env.*は解析範囲および生成Draftから除外する。既存Draftの保存・提出・確定でも同じ除外をサーバーが適用し、過去の履歴を変更しない。Task統合後はGit差分で変更されたFileと、確認済みの依存関係で接続する周辺Nodeだけを再解析する。

Local RunnerはMap Metadata、解析範囲、Evidenceを送信し、解析対象のソースコード本文は自動送信しない。

### 13.13 多言語の静的解析

TypeScript、JavaScript、Rust、Go、Python、Java、C#、C、C++、PHP、Kotlin、Swift、Rubyの13言語で、コードの宣言と静的に解決できる依存関係を解析できることを目標とする。一部の言語への対応が残っていても、第2リリースは公開できる。各言語で解析できた範囲と未解決の参照を区別して記録する。

### 13.14 一括再解析

Project Adminは、同じProjectで確定マップがあるリポジトリだけを複数選び、1回の操作で再解析を依頼できる。初回解析と下書きの確認はリポジトリごとに行う。Runnerが1台なら、選んだリポジトリを1件ずつ処理してよい。たとえば確定マップのあるWebとAPIを選んでWebが先に終わった場合、APIの解析は自動で始まり、管理者はその間にWebの下書きを確認できる。

解析結果はリポジトリごとに表示する。APIの解析が失敗した場合も、管理者はAPIの再試行を待たずにWebの下書きを確認・確定できる。

構成画面で下書きを読んでいる間に別のリポジトリの下書きができたら、画面右上に「APIの下書きができました」のようにリポジトリ名を含む通知を一時表示する。閲覧中の下書きと閲覧位置を保つ。通知が消えた後も、利用者はリポジトリを選んでその下書きを開ける。

Project Adminは、リポジトリごとに下書きを確認し、確定するか、いつ確定するかを決める。たとえばWebとAPIの下書きがそろっていれば、同じ日に続けて両方を確定しても、Webだけを確定してAPIを下書きのまま残してもよい。それぞれの結果は、そのリポジトリの下書きを明示的に確定したときに現行マップへ反映する。[下書きの確定権限](./08-maps.md#138-baseline-map-draft)・[下書きの表示と確定操作](./09-interface-and-artifacts.md#143-baseline-map初期解析画面)

### 13.15 コードグラフ

「コードグラフ」タブは、選択中のリポジトリについて、表示対象の関係を全体から見渡せる図で開く。「読み込み」でファイルを選ぶと、そのファイルを読み込む側と、そのファイルが読み込む先を、対応する矢印とともに強調する。「呼び出し」で関数を選ぶと、直接の呼び出し元と呼び出し先を同じように強調する。

利用者は図の上でファイルや関数を識別し、線が交差する箇所でも、選んだ項目とその相手を矢印の向きに沿ってたどれる。名前の配置や矢印の強調方法は、実装した画面でこの動作を確かめながら調整する。[コードグラフで扱う関係](./08-maps.md#133-mapの粒度)

同名の関数を所属ファイルやパスで見分けられるようにする。たとえば注文と返金の両方にある `validate` のうち注文側を選べば、その関数を呼ぶ側と、そこから呼び出す側を区別できる。

### 13.16 構成マップからファイルを読む

構成マップを開くと、選択したリポジトリの最新のマップを既定で表示する。利用者は必要に応じて、同じリポジトリで過去に確定した版を選び、当時の構成を見返せる。過去の版を閲覧しても、リポジトリの現行マップは維持される。[リポジトリごとのマップ表示](./08-maps.md#137-既存repositoryの初期解析)・[マップの版と変更履歴](./08-maps.md#139-versionと同時編集)

「リポジトリ構成」でファイル名を選ぶと、GitHubのファイルページが別タブで開く。元のタブでは、選択中のリポジトリとマップの版を維持する。フォルダー名を選ぶ操作は、フォルダーの展開と折りたたみに使う。

どの階層でも `.env` と `.env.*` は解析対象から除外する。構成マップにこれらのファイルを登録せず、GitHubへのリンクも作らない。[解析対象からの除外](./08-maps.md#1312-repository解析の共通方式)

リンク先は、表示中のマップに対応するリポジトリ、基準コミットのSHA、その時点のファイルの相対パスで決める。解析後に変更・改名・削除されたファイルも、当時のコミットとパスで開く。リンク先を特定できないときは、基準ブランチの最新版や同名の別ファイルで代用しない。[マップの基準コミット](./08-maps.md#135-増分更新)・[版ごとの記録](./08-maps.md#1311-mapとevidenceの最小schema)

公開・非公開を問わず、AWOPはこの操作でファイル本文を取得・保存しない。リンクにはAWOPのセッション情報やGitHubのトークンを含めない。解析を担当したRunnerが停止していてもリンクを開ける。[リポジトリの識別情報](./09-interface-and-artifacts.md#153-githubとrepository)・[解析結果の送信範囲](./08-maps.md#1312-repository解析の共通方式)

AWOPはファイルのリンクを押した履歴や、GitHub上での閲覧結果を記録しない。マップの作成・編集・確定・版の更新は引き続き[監査対象](./09-interface-and-artifacts.md#164-監査対象)とする。

#### GitHubでの閲覧と権限

AWOPでは対象Projectの構成マップを閲覧できる人にファイルのリンクを表示する。別タブでファイルを閲覧できるかは、GitHubが閲覧時点の公開範囲とブラウザでGitHubにログインしているアカウントの権限に基づいて判断する。過去のマップから開く場合も同じ扱いとする。[Projectの閲覧範囲](./02-project-access.md#45-project-scopeの強制)・[構成マップの閲覧](./08-maps.md#137-既存repositoryの初期解析)

非公開リポジトリの場合、AWOPにログイン中でもGitHub側でログインを求められることがある。ファイルの種類や大きさに応じた表示はGitHubに従う。権限不足や接続障害などでファイルを開けない場合も、元のタブで構成マップを引き続き閲覧できる。
