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

通常の会話で確認事項に回答した場合も、Supervisorは保存済みのRequester回答と確認事項を結び付けて解決を提案できる。Serverは同じRequestの未解決質問と、質問後に保存された本人の回答を照合してから反映する。実際の未回答は仕様提出を止める。システムのMap取得問題だけで利用者への不要な質問を作らない。

AIの返信待ちは、未送信・処理中・状況を確認できない状態・結果取得済みを区別する。通信失敗やRunnerのOffline／Session変更だけで処理完了と扱わず、最後に確認できた会話を保持して再取得する。送信が受け付けられた文章は、後続の履歴取得失敗でも入力欄へ戻さない。

保存された最新の本人メッセージが未送信の場合は、同じメッセージを明示的に再送できる。Serverは現在の所有者・Project・Request・世代・権限・Mapを再確認し、会話行を追加せず実行要求を保存する。同じメッセージの実行要求がすでにある場合はそれを再利用し、新しいAI処理を作成しない。古いメッセージや実行要求との対応を証明できない場合は状況不明として扱い、無条件に再送しない。GETと画面の再取得は読み取りだけを行う。

Supervisorは既存のTask Contract、Task、Impact MapとRequestを比較し、期待する変更後状態、既存Taskとの関係、優先順位が不明な場合もRequesterへ質問する。

仕様チャットには、同じProject・現在のRestore Generationに属し、RequesterのRunnerに実行許可されたRepositoryのCurrent Mapへ紐づく確定済み初期解析EvidenceのIDと安全な解析Metadataを渡す。契約案は渡された実在IDだけを参照でき、参照不要の場合は空配列とする。契約作成前のMap EvidenceはCurrent Mapへの対応をServer側で再確認し、Task／Executionに属するEvidenceのContract Version境界は維持する。Map更新、Taskへの自動反映、ソース本文・Raw Log・秘密情報の送信は行わない。

仕様チャットでの仕様・影響解析では、許可された安全な確定済みMap事実を完全Snapshotとして保持する。小さな固定件数・入力量に合わせた切捨てを通常処理に使わず、AIには概要と詳細の索引を渡し、必要な情報を読み取り専用で取得させる。資源保護の上限を超えるSnapshotは明示的に拒否し、部分データを完全な情報として扱わない。最終判断の参照は保持した完全Snapshotと現在の権限・Map Versionで検証する。取得可能なMap情報をRequesterへ提供するよう求めず、Requesterへの質問は意図・優先度・許可範囲を対象にする。

Mapが提供されない場合は、未解析、下書きの未確定、確認済みMapを取得できない状態を区別してAIへ伝える。未提供だけを根拠に初期解析やMap本文の提出を一律に求めない。別Repositoryの確定によって変更なしのMapを繰り上げる場合は、同じSnapshotと世代に対応する確定済みEvidenceへの根拠を新しい版にも保持する。未確定の下書きや変更された未確認の内容を自動で確認済みへ昇格させない。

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

現行マップを使った新規提案では、実行許可済みRepositoryを変更が必要・参照のみ・変更不要・判断できないに分ける。変更が必要なRepositoryだけを対象にし、必要なPath、現行マップの根拠、変更しない場合に満たせない受け入れ条件を記載する。関連性だけで対象を広げず、判断できない場合は不足を説明し、意図・優先度・許可範囲の判断が必要なときだけ質問を続ける。受信時に許可・現行マップ・Requestを再確認し、承認前に根拠を表示する。

対象外Repositoryを変更しないことはRepository別の判断で表し、変更禁止範囲は対象Repository内の領域に限定する。変更許可範囲は親子重複や禁止範囲との重なりを避ける。Map、仕様、実行計画では正規相対Pathの意味を揃え、Next.jsの動的ルート名など実在文字をワイルドカード扱いで拒否しない。通常の文章の改行を受け入れ、Pathと識別子の厳格な検証は維持する。

仕様チャットでは、現行マップ・コードグラフ・解析情報と会話を使い、仕様案と影響範囲を同じAI応答で作成する。Serverは現在のRequest・所有者・権限・Mapを検証し、仕様Versionに紐づいた影響箇所の名称、Repository、Path、理由を仕様と同じTransactionで保存する。片方の検証・保存に失敗した場合は両方を保存しない。

保存されたタスク仕様を確認できるタイミングで、同じ仕様準備のチャットに「タスクの仕様を確認」と「影響範囲を確認」を表示する。影響範囲の確認をクリックするとモーダルで保存済み結果を取得・表示する。初回取得・再取得・再表示で追加のAI解析やCommandを開始しない。RunnerがOfflineでも、現在の仕様Version・Request Version・Restore Generation・権限・Map／Evidenceが一致する結果は読める。旧仕様に結果がない場合は未保存、仕様・Map・権限などが変わった場合は更新が必要と表示し、自動再解析しない。旧手動結果は正確な仕様Versionへの関連付けを証明できなければ流用しない。

影響確認の独立した開始ボタンや結果準備のチャットは表示しない。この結果は参考情報であり、Task Contractの本文・digest・対象Repository、Task、Mapへ自動反映しない。結果の確定・承認や新しいHuman Gateは設けない。既存の旧Runner応答は受け入れるが、新Runnerの仕様作成には影響解析を必要とする。

許可された範囲であっても、Goalと無関係な変更はContract外として扱う。

### 6.5 承認とTask分割

Task Contractを承認できるのはRequesterだけとする。

Task Contractの初回承認と再承認はApprovalとして記録し、Task専用のHuman Gateとは分ける。

Approvalには、変更不可のTask Contract Version、Requester、判断、日時を記録する。承認済みVersionは上書きせず、変更時は新しいVersionを作る。

Task Contractの初回承認と再承認は、そのRequestの会話を開始したWeb ChatまたはAI CLIで行える。Human Gateの判断はWebアプリケーション内で行う。

承認済みTask Contractの範囲内でSupervisorが作成するExplore TaskとImplementation Taskには、個別承認を求めない。

初期計画の生成時、Runnerは認証済みServer境界から完全な承認済み仕様を取得し、Request、Contract Version、内容の照合値、登録・Session・対象Repositoryの許可を確認する。Runnerは読み取り専用で計画を提案し、Serverだけが検証・Task作成を行う。生成した計画や会話本文を、承認済み仕様や新たな権限の代わりにしない。

Task Contractの範囲を超える変更、Goalの変更、受け入れ条件の変更には、Requesterによる新しいTask Contract Versionの承認を求める。

実行中Taskが再承認を待つ場合はWAITINGにする。初回承認前にはTaskが存在しないため、Human Gateを作成しない。

再承認後、SupervisorはTask Plan、Planned Impact、競合を見直す。再開時は新しいExecutionを作り、停止前のExecutionを再利用しない。
