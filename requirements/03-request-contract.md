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
| Requester | Requestを作成し、Task Contractを承認するユーザー |
| Task Contract | RequestのGoal、受け入れ条件、許可範囲、制約を定める承認済み契約 |
| Task Plan | 承認済みTask ContractからSupervisorが作る、Queue登録前の実行計画 |
| Task Group | 一体として進めるTaskのまとまり |
| Task | Supervisorが分割した個別の実行単位。Explore TaskとImplementation Taskは別のTaskとして扱う |
| Task Assignee | Taskを受領または割り当てられ、実行を担当するユーザー |
| Runner Owner | Local Runnerを所有するユーザー |
| Execution | Taskを一度実行する単位。同じTaskに複数のExecutionを持てる |
| Work Area | TaskまたはTask Groupが必要とする大まかな技術領域。画面では「作業領域」と表示する |
| Capability | ユーザーが受領を許可されたWork Areaと、一体変更可能な組み合わせ。画面では「担当可能範囲」と表示する |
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

一つのTaskに有効なClaimは一つだけとする。受領時にはCapability、依存関係、競合、Runnerの空き枠を再確認し、二重受領を防ぐ。

一時停止時はCheckpointを保存してLeaseを解放し、ClaimとChange Reservationを維持する。待機中のTaskはRunnerの実行枠を消費しない。

再開時はCheckpointを引き継いだ新しいExecutionを作る。切断または期限切れになった古いExecutionからの状態更新、Artifact登録、Commit、Push報告は受け付けない。

Taskの利用者向け状態はControl Serverだけが変更する。同時更新が起きた場合は古い状態を基準にした更新を拒否し、最新状態で判定し直す。

Human GateはTaskをWAITINGにし、エスカレーション時も同じGateへ判断履歴を残す。

## 6. RequestとTask Contract <!-- awop-requirement-id: REQ-03-06 -->

### 6.1 Request作成

Requestの作成はWebアプリケーション内のChatから行う。

Supervisorは依頼内容に不足、曖昧さ、矛盾がある場合、Taskを作成する前にRequesterへ質問する。

質問には、回答後に何が確定するかが分かる具体的な選択肢または入力手順を含める。

Supervisorは既存のTask Contract、Task、Impact MapとRequestを比較し、期待する変更後状態、既存Taskとの関係、優先順位が不明な場合もRequesterへ質問する。

これらを確認できるまでTask Contract DraftとTaskを作成しない。

Supervisorの実行先と引き継ぎは7.3に従う。

初期リリースでは、TerminalからのRequest作成、回答、承認を扱わない。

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
- 変更を許可する技術領域
- 変更を許可しない領域
- 仕様上および運用上の制約
- 非目標
- 必要なValidation
- 既知のRiskとHuman Gate条件
- 参照するEvidence

Task Contractは技術領域だけを表すものではない。

Task Contractの許可範囲は、Request全体で許可された変更の上限を表す。

個別Taskの必要領域は、そのTaskが実行する範囲を表す。

```text
個別Taskの実行範囲
    ⊆
Taskの計画範囲
    ⊆
Task Contractの承認範囲
```

承認範囲は、判明している情報に対して必要な最小限の広さにする。

許可された技術領域であっても、Goalと無関係な変更はContract外として扱う。

### 6.5 承認とTask分割

Task Contractを承認できるのはRequesterだけとする。

Task Contractの初回承認と再承認はApprovalとして記録し、Task専用のHuman Gateとは分ける。

Approvalには、変更不可のTask Contract Version、Requester、判断、日時を記録する。承認済みVersionは上書きせず、変更時は新しいVersionを作る。

承認操作とHuman Gateの解除はWebアプリケーション内で行う。

承認済みTask Contractの範囲内でSupervisorが作成するExplore TaskとImplementation Taskには、個別承認を求めない。

Task Contractの範囲を超える変更、Goalの変更、受け入れ条件の変更には、Requesterによる新しいTask Contract Versionの承認を求める。

実行中Taskが再承認を待つ場合はWAITINGにする。初回承認前にはTaskが存在しないため、Human Gateを作成しない。

再承認後、SupervisorはTask Plan、Planned Impact、競合を見直す。再開時は新しいExecutionを作り、停止前のExecutionを再利用しない。
