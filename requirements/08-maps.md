# MapとRepository解析

[要件定義目次](../requirements-draft.md)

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
    APPROVAL["Map Change Approval"]

    STATIC --> CODE --> LINK --> SUP --> BASE
    BASE --> PLAN --> IMPLEMENT --> VERIFIED --> REMOTE --> MATCH
    MATCH -->|一致| UPDATE --> BASE
    MATCH -->|不一致またはNode未確定| APPROVAL --> UPDATE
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

初期分析では、固定したGitコミットのTS/TSX/JS/JSXから静的なimportとcallを解析する。コード、tsconfig、pluginは実行せず、.env/.env.*、symlink、submodule、未追跡変更は対象外とする。動的呼び出しなど解決できない参照は、確定した関係として保存しない。Webでは読み込み関係と呼び出し関係を切り替え、未解決の呼び出し件数を表示する。

登録済み構成も管理者が明示的にコードグラフを再解析できる。結果は下書きとして保存し、既存の認可・Binding・Map Versionの確認を経て確定するまで現在の構成を変更しない。

SymbolとRepositoryからの相対Pathは、Repository Map／Code GraphのNode情報として管理する。

相対PathはRepository Rootを基準とし、Local Runner上の絶対PathをControl Serverへ送信しない。

ASTの各要素をImpact Mapのノードにはしない。

Taskで変更された箇所は、必要に応じてFieldまたはSymbol単位まで段階的に詳細化する。

### 13.4 Mapの状態

| 状態 | 内容 |
| --- | --- |
| Baseline Map | Remoteの基準Branchへ統合済みの現在の構成 |
| Planned Impact | 承認済みまたは実行中Taskの変更予定 |
| Verified Impact | Task用Branchで実装と検証が完了した変更 |

Baseline Mapは、確定済みのRepository Map／Code Graph、Impact Map、両者の関連付けを一つのVersionとして扱う。

Planned ImpactとVerified Impactは内部のMap更新段階とし、DashboardのTask状態には追加しない。

未統合の変更も競合判定に使う。

Verified Impactは、検証した変更がRemoteの基準Branchへ統合されたことを確認した後にBaseline Mapへ反映する。Local Branchだけの統合は反映しない。

### 13.5 増分更新

各Mapは基準Commit SHAと対応付ける。

Remoteの基準Branchが更新された場合、Git差分から変更ファイルと周辺ノードだけを再解析する。

Git差分、検証記録、Verified Impactが一致する場合、統合後のMap更新を自動反映する。

Git差分とVerified Impactが一致しない場合、Baseline Mapを更新せずMap Change Approvalへ送る。

Nodeの同一性、統合、分割を実装結果から確定できない場合もMap Change Approvalへ送る。

Map Change Approvalは、実装、検証、Remoteの基準Branchへの統合後、DONEを確定する前にBaseline Mapを更新する際の例外処理とする。

通常のMap更新ではMap Change Approvalを作成しない。

Map Change Approvalの最初の承認者はTask Assigneeとする。

Task Assigneeが判断できない場合、要件判断はRequesterへ、他TaskまたはProject全体へ影響する判断はProject Adminへエスカレーションする。

Map全体の再生成は、Map破損、解析方式変更、Project Adminによる明示操作など、必要な場合に限る。

### 13.6 新規Projectの初期状態

新規システムでは、Project作成時に空のBaseline Mapを内部Version 0として用意する。利用者に表示する0始まりの番号は1始まりへ変換し、内部の更新検知番号は変更しない。

Taskの統合に合わせてMapを増分更新する。

### 13.7 既存Repositoryの初期解析

初回リリースの構成画面はRepository単位で解析・表示する。複数Repositoryを登録したProjectでも表示対象を一つ選び、そのRepositoryのMap、解析状態、Draft、確定操作を扱う。別Repositoryの解析済み状態を理由に未解析Repositoryの初期解析を禁止しない。Project全体の関係Map、一括解析、Repository間の関係付けは第2リリース以降の対象とする。

構成の閲覧権限を持つ利用者は表示Repositoryを切り替えられる。初期解析の開始とBaseline確定は引き続きProject Adminが行う。画面を開いたときと利用者が最新状態の再取得を選んだときに保存済みの最新内容を取得する。進行中の選択対象は5秒間隔を目安に再取得する。開始済み解析は画面の移動・終了と独立してRunnerで実行する。

Project作成時はMapの入れ物だけを作り、Repositoryと基準Branchの登録後、Project Adminの明示操作で初期解析を開始する。Repository登録だけでは実行しない。

解析には通常Project AdminのRunnerを使う。対象Repositoryを持っていない場合は、そのRepositoryを登録しているユーザーへ読み取り専用解析を委任できる。委任されたユーザーの権限は解析とDraft提出に限る。

### 13.8 Baseline Map Draft

初期解析結果はBaseline Mapへ直接反映せず、Draftとして保存する。

解析担当者はDraftを確認し、Supervisorへ修正を依頼できる。表示名、説明、補足は手動編集できるが、依存関係、API契約、競合判定へ影響する構造変更はSupervisor経由を基本とする。

解析担当者はDraftを提出できる。Baseline Mapとして確定できるのはProject Adminだけとする。Project Adminは自分が作成した下書きの編集内容保存・提出・確定を一つの明示操作で行える。途中の失敗や競合で後続操作を進めず、各操作の監査記録を保持する。

### 13.9 Versionと同時編集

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

初期リリースでは、GitからDirectory、File、変更差分を取得するGeneric Analyzerを必須とする。

言語、Framework、Schemaを詳しく解析するAnalyzerは、後から追加できるようにする。

追加AnalyzerがないRepositoryでも、File単位のMap、Task Impact、競合判定を利用できる。

Local RunnerはRepositoryごとに解析できた範囲と未確認事項を記録する。解析能力がFile単位に限られることだけを理由にExploreを必須にはしないが、競合判定を左右する未確認事項がある場合はExploreまたはConflict Reviewへ送る。

Generic Analyzerと追加AnalyzerはFeature名やUse Caseを自動確定しない。

SupervisorはTask Contractと解析済みの関連範囲を使って、Impact MapとCode Graphの関連付けを提案する。

初期解析ではRepository全体を解析する。ただし任意階層の.envと.env.*は解析範囲および生成Draftから除外する。既存Draftの保存・提出・確定でも同じ除外をサーバーが適用し、過去の履歴を変更しない。Task統合後はGit差分で変更されたFileと、確認済みの依存関係で接続する周辺Nodeだけを再解析する。

Local RunnerはMap Metadata、解析範囲、Evidenceを送信し、解析対象のソースコード本文は自動送信しない。

TypeScript、Next.js、Prismaで作成するDemo Repositoryは、公開ベータのEnd-to-End受け入れ対象とする。

## 2026-10-09 Phase 1

利用者の確定指示によりMap同期とFinalizer監査保存の拡充を次フェーズへ送る。今回のImplementation DONEは、Verifier・Evaluator、検証した変更とCommit／Remote変更の一致、必要なFinalizer操作、基準Branchへの統合Evidence、未解決Human Gateなしを必須とする。Map未同期だけではDONEを止めず、`baselineMapUpdated=false`と既存Map Versionを保持する。存在しない監査Event IDを返さない。DB保存エラーを503に変換する分類修正は今回の対象外。

[Phase 1引渡し](../docs/dev/task-workflow-phase1-delivery-20261009.md)を今回の範囲とし、Map同期を含む最終構成は後続Gateとして残す。
