# 用語、Request、Task Contract

[要件定義目次](../requirements-draft.md)

## RequestからTask作成まで

```mermaid
stateDiagram-v2
    [*] --> REQUEST_INTAKE
    REQUEST_INTAKE --> CLARIFYING
    CLARIFYING --> CONTRACT_DRAFT: 必要情報が確定
    CONTRACT_DRAFT --> AWAITING_REQUESTER_APPROVAL
    AWAITING_REQUESTER_APPROVAL --> CLARIFYING: 差し戻し
    AWAITING_REQUESTER_APPROVAL --> APPROVED: Requester承認
    APPROVED --> PLANNING: Supervisorが計画
    PLANNING --> EXPLORE_TASK: 技術範囲が不明
    EXPLORE_TASK --> PLANNING: Evidenceを統合
    PLANNING --> IMPLEMENTATION_TASK: 実装範囲が確定
```

## 5. 用語とデータ単位 <!-- awop-requirement-id: REQ-03-05 -->

| 用語 | 定義 |
| --- | --- |
| Request | ユーザーが登録した依頼全体 |
| Invite | Project、招待先メール、Role、発行者、有効期限、状態を結び付ける一回限りの参加招待 |
| Requester | ACTIVEなProject AdminまたはMemberとして、自分のRequestを作成してTask Contractを承認するユーザー |
| Task Contract | RequestのGoal、受け入れ条件、許可範囲、制約を定める承認済み契約 |
| Task Plan | 承認済みTask ContractからSupervisorが作る実行計画。Queue登録前で担当Taskが未成立ならRequester本人、Taskに明示Assigneeが設定された後はそのAssignee本人が、自分に許可された範囲を見直せる |
| Task Group | 複数のTaskをまとめる枠 |
| Task | Supervisorが分割した個別の実行単位。Explore TaskとImplementation Taskは別のTaskとして扱う |
| Task Assignee | Taskを受領または割り当てられ、実行を担当するユーザー |
| Runner Owner | Local Runnerを所有するユーザー |
| Execution | Taskを一度実行する単位。同じTaskに複数のExecutionを持てる |
| Symbol | 関数、Component、Class、Type、Fieldなど、名前を持つコード要素。Repository Map／Code GraphのNodeの一種 |
| Map Node | Repository Map／Code GraphまたはImpact Mapを構成する要素。変更されないNode IDを持つ |
| Artifact | Summary、検証結果、Evidenceなど、工程間で共有する成果物 |
| Secret Scanner | Local Runnerから外部へ送るデータを送信前に検査する、Local Runner内の軽量処理 |
| Approval | Task Contractに対するRequesterの承認記録 |
| Claim | Taskと担当者の対応関係 |
| Lease | ExecutionがRunnerの実行枠を使用する権利 |
| Change Reservation | 未統合の変更範囲を保持し、他Taskとの競合判定に使う記録 |
| Checkpoint | Taskを安全に止め、同じRunner上のWorktreeから別のExecutionとして再開するための情報。実行中processのメモリSnapshotではない |
| Human Gate | Task作成後に人間の仕様判断または例外判断を待つ記録。対応Taskの表示状態はWAITINGとする |

Task AssigneeとRunner Ownerは通常同じユーザーになる。

RequesterとTask Assigneeは別のユーザーでもよい。

Explore TaskとImplementation Taskは、それぞれ独立した状態、Claim、Execution、DONE条件を持つ。

### 5.1 実行管理の原則

Taskの表示状態とExecution内の工程は7.1に定める。

一つのTaskに有効なClaimは一つだけとする。受領時には明示Assignee、Membership、Role／Permission、依存関係、競合、Runnerの空き枠を再確認し、二重受領を防ぐ。

一時停止時はCheckpointを保存してLeaseを解放し、ClaimとChange Reservationを維持する。待機中のTaskはRunnerの実行枠を消費しない。

再開時はCheckpointを引き継いだ新しいExecutionを作る。切断または期限切れになった古いExecutionからの状態更新、Artifact登録、Commit、Push報告は受け付けない。

Taskの利用者向け状態はControl Serverだけが変更する。同時更新が起きた場合は古い状態を基準にした更新を拒否し、最新状態で判定し直す。

Human GateはTaskをWAITINGにし、エスカレーション時も同じGateへ判断履歴を残す。

## 6. RequestとTask Contract <!-- awop-requirement-id: REQ-03-06 -->

### 6.1 Request作成

RequestはWebアプリケーション内のChatまたはLocal Runner上のAI CLIとの会話から作成できる。どちらの入口でも要件・仕様チケットの作成Roleを検査し、開始した入口で質問への回答、Task Contractの承認、初期Task Group／Taskの作成結果の確認まで進める。会話の途中で別の入口へ移ることを必須にしない。

Web Chatは会話の表示・入力を担当し、SupervisorはRequesterのLocal Runnerで実行する。CLIから始めた会話でも同じSupervisorとTask Contractの承認規則を適用する。

Supervisorは依頼内容に不足、曖昧さ、矛盾がある場合、Taskを作成する前にRequesterへ質問する。

質問には、回答後に何が確定するかが分かる具体的な選択肢または入力手順を含める。

Supervisorは既存のTask Contract、Task、Impact MapとRequestを比較し、期待する変更後状態、既存Taskとの関係、優先順位が不明な場合もRequesterへ質問する。

仕様チャットには、同じProject・現在のRestore Generationに属し、RequesterのRunnerに実行許可されたRepositoryのCurrent Mapへ紐づく確定済み初期解析EvidenceのIDと安全な解析Metadataを渡す。契約案は渡された実在IDだけを参照でき、参照不要の場合は空配列とする。契約作成前のMap EvidenceはCurrent Mapへの対応をServer側で再確認し、Task／Executionに属するEvidenceのContract Version境界は維持する。Map更新、Taskへの自動反映、ソース本文・Raw Log・秘密情報の送信は行わない。

これらを確認できるまでTask Contract DraftとTaskを作成しない。

Supervisorの実行先と引き継ぎは7.3に従う。

承認済みTask Contractから、Supervisorが初期Task PlanとTask Group／Taskを自動作成する。Queue登録前で担当Taskが未成立ならRequester本人が、Web ChatまたはLocal Runner上のAI CLIからSupervisorと相談し、承認済みTask Contractの範囲内で初期計画を見直せる。Taskに明示Assigneeが設定された後は、そのAssignee本人が自分のTaskに限って計画と進め方を見直せる。Task Plan全体に他のAssigneeのTaskが含まれる場合も、RequesterまたはAssigneeであることだけで他人のTaskを変更できない。開始した入口で相談と見直し結果の確認まで進める。操作時は現在のACTIVE Project Membership、対象本人、Task Contract範囲、対象の状態・Version・競合を検査し、Viewerを拒否する。作業計画の相談だけでGoal、受け入れ条件、許可範囲を拡大・変更しない。Task Contractの変更が必要ならRequesterへ新Versionの再承認を求める。着手済みTaskの安全な停止・再計画・再開と取消しは通常のWorkflowに従う。

### 6.2 Requestの状態

```text
REQUEST_INTAKE
    ↓
CLARIFYING
    ↓
CONTRACT_DRAFT
    ↓
AWAITING_REQUESTER_APPROVAL
    ↓
APPROVED
    ↓
Supervisorによる実行計画
    │
    ├─ 技術範囲が不明
    │      ↓
    │  Explore Task作成とQueue登録
    │      ↓
    │  Explore Task完了
    │      ↓
    │  Supervisorが結果を統合して次の処理を決定
    │
    └─ 技術範囲を確定済み
           ↓
Implementation Task作成とQueue登録
```

Explore後に実装が必要な場合、SupervisorはPlanned Impactを確定してImplementation Taskを別に作成する。追加調査、Human Gate、対応不要の判断も次の処理に含む。

### 6.3 公開範囲

REQUEST_INTAKEからAWAITING_REQUESTER_APPROVALまではRequesterだけが閲覧できる。

他のProject参加者には、未承認Requestの存在も表示しない。

Supervisorとの質問と回答の会話履歴は、Task Contract承認後もProject全体へ公開しない。

Supervisorは、実行に必要な情報だけをTask Contractへ整理する。

Requesterは承認画面で、Projectへ公開される内容を確認できる。

Task Contractの承認後、Task Contract、Task、依存関係、Artifact、公開対象の監査情報をProject参加者へ共有する。

### 6.4 Task Contractの内容

Task Contractは少なくとも次の内容を持つ。

- Goal
- 受け入れ条件
- 対象ProjectとRepository
- 変更を許可する範囲
- 変更を許可しない領域
- 仕様上および運用上の制約
- 非目標
- 必要なValidation
- 既知のRiskとHuman Gate条件
- 参照するEvidence

Task Contractは担当者や権限だけを表すものではない。

Task Contractの許可範囲は、Request全体で許可された変更の上限を表す。

個別Taskの実行範囲は、そのTaskが実行する変更の範囲を表す。

```text
個別Taskの実行範囲
    ⊆
Taskの計画範囲
    ⊆
Task Contractの承認範囲
```

承認範囲は、判明している情報に対して必要な最小限の広さにする。

許可された範囲であっても、Goalと無関係な変更はContract外として扱う。

### 6.5 承認とTask分割

Task Contractを承認できるのはRequesterだけとする。

Task Contractの初回承認と再承認はApprovalとして記録し、Task専用のHuman Gateとは分ける。

Approvalには、変更不可のTask Contract Version、Requester、判断、日時を記録する。承認済みVersionは上書きせず、変更時は新しいVersionを作る。

Task Contractの初回承認と再承認は、そのRequestの会話を開始したWeb ChatまたはAI CLIで行える。Human Gateの判断はWebアプリケーション内で行う。

承認済みTask Contractの範囲内でSupervisorが作成するExplore TaskとImplementation Taskには、個別承認を求めない。

Task Contractの範囲を超える変更、Goalの変更、受け入れ条件の変更には、Requesterによる新しいTask Contract Versionの承認を求める。

実行中Taskが再承認を待つ場合はWAITINGにする。初回承認前にはTaskが存在しないため、Human Gateを作成しない。

再承認後、SupervisorはTask Plan、Planned Impact、競合を見直す。再開時は新しいExecutionを作り、停止前のExecutionを再利用しない。
