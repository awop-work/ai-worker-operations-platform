# 競合、範囲変更、Human Gate

[要件定義目次](README.md)

## 競合判定フロー

```mermaid
flowchart TB
    REQUEST["CLARIFYINGでGoalと変更後状態を確認"]
    SPEC{"仕様変更か、独立した仕様の食い違いか"}
    REPLAN["仕様変更として再承認・作業を見直す"]
    RANGE{"技術範囲を確定できるか"}
    EXPLORE["調査と実装を同時に起票・実装は受領待ち"]
    IMPACT["Planned Impactを作成"]
    ENGINE["Conflict Engine"]
    CLEAR["NO_CONFLICT<br/>Queue登録または実行"]
    DEP["DEPENDENCY<br/>依存関係と順序を設定"]
    TURN["WAITING_FOR_TURN<br/>FIFO待機"]
    CONFLICT["CONFIRMED_CONFLICT<br/>受領をdisabled"]
    REVIEW["Conflict Review"]
    HUMAN["Human Gate"]

    REQUEST --> SPEC
    SPEC -->|仕様変更| REPLAN
    REPLAN --> RANGE
    SPEC -->|独立した仕様の食い違い、または仕様以外の影響| RANGE
    RANGE -->|いいえ| EXPLORE -->|調査結果を反映| IMPACT
    RANGE -->|はい| IMPACT
    IMPACT --> ENGINE
    ENGINE --> CLEAR
    ENGINE --> DEP
    ENGINE --> TURN
    ENGINE --> CONFLICT
    ENGINE -->|意味上の関係が未確定| REVIEW
    REVIEW --> CLEAR
    REVIEW --> DEP
    REVIEW --> TURN
    REVIEW --> CONFLICT
    REVIEW -->|仕様判断が必要| HUMAN
    HUMAN -->|判断後| ENGINE
```

## Cancelフロー

```mermaid
flowchart TB
    CANCEL["権限を持つユーザーがCancel"]
    CANCELING["CANCELING<br/>Executionを無効化"]
    RELEASE["ClaimとLeaseを解放"]
    DIFF{"未確認のGit操作または<br/>検証Snapshotとの差異があるか"}
    CANCELED["Change Reservationを解放<br/>CANCELED"]
    REVIEW["Cancel Review"]
    KEEP["変更を残す"]
    DROP["キャンセルする"]
    WORKFLOW["通常Workflowへ戻す"]
    REMOTE["PR Close・Branch削除<br/>またはRevert Request"]
    CONFIRM["Remote状態を確認"]

    CANCEL --> CANCELING --> RELEASE --> DIFF
    DIFF -->|ない| CANCELED
    DIFF -->|ある| REVIEW
    REVIEW --> KEEP --> WORKFLOW
    REVIEW --> DROP --> REMOTE --> CONFIRM --> CANCELED

    CLEANUP["Cancel済みTaskの<br/>再接続後ローカル整理"]
    ATTEMPT["直後1回、失敗時5秒間隔で3回<br/>合計4 attempt"]
    CLEANUP_CHECK{"全段階完了?"}
    PAUSED["Runner接続維持・PAUSED<br/>新TaskとAVAILABLEを拒否"]
    CLEANUP_FAILED["CANCEL_CLEANUP_FAILED<br/>手動再試行のみ"]
    AVAILABLE["全段階完了後だけAVAILABLE"]
    CANCELED --> CLEANUP --> ATTEMPT --> CLEANUP_CHECK
    CLEANUP_CHECK -->|完了| AVAILABLE
    CLEANUP_CHECK -->|失敗・残りあり| ATTEMPT
    CLEANUP_CHECK -->|上限到達| CLEANUP_FAILED --> PAUSED
    PAUSED -->|手動再試行| ATTEMPT
```

## 10. 競合判定と排他制御 <!-- awop-requirement-id: REQ-07-10 -->

### 10.1 競合の種類

| 種類 | 例 | 主な判定材料 |
| --- | --- | --- |
| ファイル競合 | 同じファイルを同時に変更する | File、Symbol、Change Reservation |
| 仕様競合 | 別々に有効な仕様が、同じフォーム要素の追加と削除を要求する | Task Contract、Impact Map、変更前後の状態 |
| API契約競合 | FrontendとBackendが異なるRequest／Responseを前提にする | API契約、Impact Map |
| 依存関係 | Backend変更後にFrontendを対応する | Task Graph、Impact Map |
| 調査の陳腐化 | 変更中の領域を別Taskが調査する | 読み取り範囲、書き込み範囲 |

### 10.2 判定までの流れ

Task化前に、SupervisorはGoal、期待する変更後状態、既存Taskとの関係、Requesterが判断できる優先順位を確認する。ここで不明な点はRequesterへ質問し、Task Contractへ反映する。

Supervisorは、既存仕様と新しい依頼の内容が異なる場合、まず既存仕様を変更・置換する意図か、別々に有効な仕様が食い違っているかを判定する。意図が不明なときは新しい要件・仕様チケットのRequesterへ質問し、推測だけで仕様競合やHuman Gateを確定しない。既存仕様の変更・置換であれば、変更対象のTask ContractのRequesterが新Versionを承認し、影響を受けるTask Plan、Task Group／Taskを見直す。この見直し自体は仕様競合として扱わない。別々に有効な仕様の受け入れ条件を同時に満たせない場合だけ、仕様競合として判定する。

承認後も技術範囲や影響が不明なら、[調査と実装のチケットを同時に作成](./03-request-contract.md#67-追加調査と実装チケットの受領条件)する。実装チケットに調査結果が反映され、競合を判定できるまで実装は受領できない。

Supervisorは初期計画または調査結果からPlanned Impactを作る。実装を実行可能なQueueに入れる前に、Control Serverは現在の対象範囲で競合を判定する。

| 残っている不明点 | 処理 |
| --- | --- |
| Goal、変更後状態、既存Taskとの関係 | Requesterへ質問する |
| 既存仕様の変更か、独立した仕様の食い違いか | 新しい要件・仕様チケットのRequesterへ意図を確認する |
| File、Symbol、API、Dataなどの技術範囲 | 読み取り専用の調査チケットを実装チケットに紐づける |
| Task間の依存、協調、競合 | SupervisorがConflict Reviewを行う |
| 採用する仕様、Projectとしての優先順位 | Human Gateへ送る |

競合判定はTask受領時、実行中に変更範囲が増えた時、Map更新で関係が変わった時、待機後の再開時にも最新状態で行う。

### 10.3 判定情報と排他規則

判定には、Repositoryと基準Commit、読み書きするFile・Symbol・機能・API・Data、追加・変更・削除などの操作、変更前後の状態、関連Task、依存関係、Evidenceを使う。

| 組み合わせ | 方針 |
| --- | --- |
| 読み取り × 読み取り | 実行可能 |
| 読み取り × 書き込み | 同じ対象領域では実行不可 |
| 書き込み × 書き込み | 同じ対象領域では実行不可 |
| 物理的な対象と意味上の影響が分離している | 実行可能 |
| 対象領域が不明 | 調査結果で対象が定まるまで実装チケットの受領を保留する |

同じProject内では、Repositoryが異なることだけで実行可能と判定しない。同じ機能、API契約、Data Model、Use Caseを変更するTaskは、Repositoryをまたいで競合または依存関係を判定する。同じ機能、API契約、Data Modelに対して、複数Taskの受け入れ条件を同時に満たせない場合は競合とする。Project IDは比較のハード境界であり、異なるProjectのTask、Repository、Data Model、QueueをConflict、依存、FIFOの比較対象にしない。別のCanonical Identityを持つForkは同じProjectまたは別Projectへ独立したRepositoryとして所属でき、同じProjectに属する場合だけRepository横断のConflict、依存、FIFO、Change Reservationの意味比較に含める。別Projectに属するForkはProject間の比較対象にしない。

競合Taskは非表示にせず、受領操作をdisabledにする。画面には競合相手、理由、解除条件、必要な操作を表示する。

### 10.4 FIFOと担当方針

実行順には、Task Contractが承認され、Taskが実行可能なQueueへ入った日時を使う。同じ対象を順番に変更すれば成立する場合は、先にQueueへ入ったTaskを実行可能にし、後続Taskを順番待ちにする。[チケットの優先度](./06-task-assignment.md#95-次に着手するチケットの提案)は独立して着手できる候補の並び順にだけ使う。

このFIFOはProject内の規則とする。サービス全体のSchedulerは、各Projectの実行可能候補から公平に選び、全Projectを一つのQueue順で並べない。一つのProjectの高負荷Taskが他Projectの候補や安全処理を長時間占有しないようにする。

権限を持つユーザーは、長期間受領されない先行Taskを保留にして次のTaskへ順番を譲れる。

別々に有効な仕様が同じフォーム要素の追加と削除を求めるなど、複数Taskの受け入れ条件を同時に満たせない場合は、先行Taskの完了だけでは解除しない。採用する仕様をHuman Gateで決める。既存仕様の変更に伴うTaskの修正はこの競合に含めない。

Task Groupと子Taskの担当方針は9.2と9.3に従う。

### 10.5 Conflict Review

Requesterへの質問とExploreの後も残る意味上の関係だけをConflict Reviewの対象にする。同じファイルへの書き込みなど機械的に結果が明らかな場合は実行しない。

Queue登録前のReviewはTask作成元のSupervisorが動くRunner、実行開始後のReviewはTask AssigneeのRunnerで行う。Reviewのために別Workerを起動しない。

| 結果 | 処理 |
| --- | --- |
| NO_CONFLICT | Queue登録または実行を許可 |
| DEPENDENCY | 依存関係と順序を設定 |
| WAITING_FOR_TURN | FIFOで待機 |
| CONFIRMED_CONFLICT | 解決までdisabled |
| NEEDS_HUMAN_DECISION | Human Gateへ送る |

Review中にRunnerがオフラインになった場合は別Runnerへ自動移行せず、再接続後に保存済みArtifactから新しいExecutionとして再開する。

### 10.6 仕様競合の判断者

仕様競合のHuman Gateは、判断待ちになったTaskの元の要件・仕様チケットを作成したRequesterを最初の承認者とする。Taskを生成したSupervisorやTask Assigneeを作成者として扱わない。Requesterは自分のTaskについて、Claim成立前の取り下げ、保留、Task Contract内の修正、重複による終了を判断できる。確定済みの仕様がTask Contract、Map、過去のHuman Gate、Artifactにある場合は、そのEvidenceを使ってSupervisorが再判定する。

Requesterが判断できない場合、または次の場合はProject Adminへエスカレーションする。

- 別のRequesterが登録したTaskを変更または中止する必要がある
- 複数Taskの優先順位をProjectとして決める必要がある
- 別々に有効な仕様の採否をRequesterだけでは決められない
- 長期間保留されたTaskが現在も有効か判断できない
- 判断根拠が存在しない、または複数Requesterの判断が一致しない

Taskが古いという理由だけでは自動的に無効化しない。他のRequesterのTaskを変更する判断と、複数TaskのProjectとしての優先順位を決める権限はProject Adminに限定する。Human Gateでは、食い違うTask Contract／Task、両立できない内容、Supervisorの推奨案、その根拠と影響、判断可能な方針を示す。判断材料が足りなければSupervisorへ追加調査を求め、同じ承認者へ再提出する。

仕様競合の判断操作では、Supervisorの提案を採用する、別の方針を指定する、追加調査を求める、の三つを区別する。別の方針の指定だけで他のRequester's Taskや承認済みTask Contractを直接変更しない。Task Contractの変更が必要なら該当Requesterの再承認を経る。担当変更は判断内容とは別の操作とする。

### 10.7 Conflict Engineの境界

Conflict EngineはTask Contract、Map、Task Impact、依存関係、Queue、Claim、Change Reservation、解析結果を使う。NO_CONFLICTにできるのは、物理的な変更対象と意味上の影響の両方が独立している場合だけとする。

自動判定の対象はProjectに登録済みのRepositoryとする。未登録Repositoryへの依存を検出した場合は「管理対象外の依存」と表示して判定を保留し、Project AdminがRepositoryを登録するか今回の変更対象外と確認するまでImplementationを開始または再開しない。GitHubアカウント内のRepositoryは自動探索しない。

固定の解析カバレッジ率は設けない。不明点の処理は10.2に従い、解析範囲が狭いことだけを理由にExplore Taskを作成しない。

判定結果を適用する時とTaskを受領する時に、Task、Map、Queue、Claim、Change Reservationを再確認する。古い判定結果で二重受領や順番の逆転を起こさない。

通常のFIFO待ち、依存Taskの完了待ち、Runner再接続待ちにはHuman Gateを作成しない。Human Gateの承認後も競合判定をやり直し、Change Reservation、FIFO、未完了の依存関係を無視しない。

判定結果には、競合相手、対象Node、根拠、解除条件、判定者、日時を記録する。同じ入力に対する機械判定は同じ結果を返すことを求める。

### 10.8 Control Serverの負荷境界

Runnable Queueと解析・Map・Artifactなどの高負荷Job Queueは、Project単位とサービス全体の両方に上限を持つ。上限到達時は投入、受領、Claim、Lease、Reservationを一つのTransactionで成立させず、部分状態を残さない。拒否には安定した理由Codeと再試行可能時刻を付ける。

Heartbeat、Cancel、Lease失効、safe stop、Execution Result／Report受領は、重いTask、解析、Map、Artifact処理より先に処理できる予約容量または分離Queueへ入れる。受理済みの安全操作を黙って破棄しない。サービス全体の候補選択はProject公平に行い、Project内のFIFO、依存、Conflict、Change Reservationは維持する。

### 10.9 受領時の再判定

受領時にControl Serverは、競合判定に使ったマップの版、Task、待ち順、受領状況、変更範囲の予約を再確認する。マップの確定版が変わっていれば、以前の判定を使い回さず、現在の版で競合を再判定する。

基準ブランチに統合されて完了したTaskの変更記録は、マップに未反映でも後続Taskの競合判定には使い続けない。完了したTaskの検証記録、統合の根拠、監査記録は保持する。

後続Taskでは、参照が許された現在のコードや解析結果、最新の確定マップ、進行中のTaskの変更範囲、依存関係、未統合の変更を照合する。マップの更新完了を受領条件には加えない。変更箇所や影響範囲を特定できないときは、[追加調査が必要な場合](./03-request-contract.md#67-追加調査と実装チケットの受領条件)の手順に従う。ほかのTaskとの競合が解消していない間は受領できない。[競合判定の材料](./07-conflict-and-gates.md#103-判定情報と排他規則)・[未統合の変更](./08-maps.md#134-mapの状態)

## 11. 実行中の範囲変更とTask分割 <!-- awop-requirement-id: REQ-07-11 -->

### 11.1 同じ責務内の範囲変更

個別Taskの承認済みの書き込み範囲に含まれないファイルの修正が必要だと分かったとき、AIはそのファイルを変更する前に、実行中のTaskのチケットにコメントを追記し、範囲を広げる承認を求める。コメントには、調査で分かった現状、現在の範囲で対応できない理由、追加するファイルごとのリポジトリ名・相対パスと必要な修正内容を記載する。[Task詳細のコメント](./09-interface-and-artifacts.md#142-project-dashboard)

承認依頼をコメントに紐づけ、承認者がその内容を確認して判断できるようにする。承認済みの契約内で個別Taskの書き込み範囲を広げる場合は、担当者がWebのHuman Gateで判断する。契約の変更が必要な場合は、[依頼者の再承認](./07-conflict-and-gates.md#114-仕様の再承認と計画の見直し)を求める。

Task Assigneeは、Task ContractのGoalと受け入れ条件を維持し、明示的な除外範囲へ入らない技術範囲の変更を承認できる。

Goal、受け入れ条件、明示的な除外範囲を変更する場合は、契約変更が必要であることを記録してHuman Gateを終了する。Supervisorは新しいTask Contractを作成し、Requesterへ再承認を求める。

他TaskまたはProject全体へ影響する場合はProject Adminへエスカレーションする。

判断に必要な知識が不足する場合、Task Assigneeは適切なMemberへエスカレーションできる。

AI WorkerとSupervisorはHuman Gateを承認できない。

承認済みの契約内で同じ責務のファイルを追加するときは、追加ファイルへの変更と、その判断に依存する作業を止める。すでに許可された範囲で、承認されても却下されても進められる作業は、同じTaskの中で続ける。承認結果の影響が分からない作業は保留する。

承認を待ちながら作業を続けている間は、Task一覧の状態を「作業中」（`IN_PROGRESS`）のままにする。状態名に「一部承認待ち」などの補足は付けない。承認依頼は通知とチケットのコメントで確認できる。[Taskの表示状態](./04-workflow.md#71-基本フロー)

承認を待つ作業だけが残った時点で、Taskを「待機中」（`WAITING`）にし、待機理由、現在の承認者、再開条件を表示する。担当者、作業ツリー、Checkpointと既存の変更範囲の予約を保ち、安全に停止できたことを確認してRunnerの実行枠を解放する。先に終えた作業だけでTaskを完了にしない。[一時停止](./07-conflict-and-gates.md#113-一時停止)・[待機中のTask](./06-task-assignment.md#94-待機中のtask)

追加ファイルの修正は、承認後に競合を再確認し、追加の書き込み範囲を確保できてから始める。承認されなかった場合や、ほかのTaskと競合して範囲を確保できない場合は、追加ファイルに書き込まない。

担当者が追加ファイルの変更を却下したら、AIはその修正と代替案の検討を、担当者から次の指示があるまで止める。担当者は自分の修正案を伝えられる。却下した修正と無関係で、承認済みの範囲内にある作業は続ける。

### 11.2 異なる責務の発見

Frontend Taskの実装中にBackend APIの変更が必要と判明した場合など、責務が異なる変更は子Taskへ分割する。

Workerは子Taskを直接作成せず、Supervisorへ提案する。

契約内の子TaskはSupervisorの提案をControl Serverが確認して作成する。Requesterによる個別承認は求めない。

子Taskが契約の許可範囲を超えるときは親Task全体を安全に停止し、Requesterによる契約の再承認を求める。

契約内での分割なら、親Taskは子Taskに依存しない作業を続けられる。

子Taskの完了まで進めない場合、親Taskを依存待ちのWAITINGにする。

### 11.3 一時停止

一時停止と再開は8.4のCheckpoint手順に従う。安全に停止できたことを確認してからLeaseを解放し、Task Assignee、Task専用Worktree、Change Reservationを維持する。

停止中の未統合範囲は競合判定の対象とする。再開時は同じRunnerで新しいExecutionを作り、Worktree、基準Branch、Map Version、競合状況を再確認する。

### 11.4 仕様の再承認と計画の見直し

目的・受け入れ条件を変える場合や、契約で許可された範囲を超える変更が必要になった場合は、手戻りを避けるため、そのTask全体を安全に停止して「待機中」（`WAITING`）にする。承認済みの範囲に独立した作業が残っていても進めない。停止までの変更とCheckpointを保持し、依頼者に新しい契約の承認を求める。[契約の再承認](./03-request-contract.md#65-承認とtask分割)・[停止時の扱い](./07-conflict-and-gates.md#113-一時停止)

担当者と依頼者が別人の場合も、依頼者はProjectのTask Boardで、対象Taskが自分の再承認を待っていることを確認できる。再承認はその依頼の会話を始めたWeb ChatまたはAI CLIで行う。[Task Boardの表示](./09-interface-and-artifacts.md#142-project-dashboard)・[承認の入口](./03-request-contract.md#65-承認とtask分割)

依頼者が新しい契約を承認したら、[担当者に再承認を知らせる](./09-interface-and-artifacts.md#144-担当者への通知と既読)。担当者はWebのTask詳細か、そのTaskを受領したAI CLIの対話Sessionから、自分のRunner上のSupervisorと停止中のTaskの計画を見直す。見直しを始めた入口で結果を確認する。他の担当者のTaskは変更しない。[計画を見直せる人と対象](./03-request-contract.md#61-request作成)・[Supervisorの実行先](./04-workflow.md#73-supervisor)

Control Serverは、停止したTaskと新しい契約・計画の対応を確認する。再承認だけでは作業を再開しない。

### 11.5 再承認後の再開

計画を見直した後、停止前と同じRunnerで、直前の実行が安全に停止したことを確認し、作業ツリー、基準ブランチ、Checkpointと操作履歴を照合する。Control Serverは担当者の権限、Runnerの利用可否、新しい契約と計画での変更範囲、最新のマップでの競合、変更範囲の予約を再確認する。[一時停止と再開](./07-conflict-and-gates.md#113-一時停止)・[Runnerでの照合](./05-local-runner.md#84-オフラインと再開)

必要な承認と再開条件がすべてそろったら、担当者による追加の操作なしで同じTaskを自動で再開する。停止前のExecutionは再利用せず、新しいExecutionを1件だけ作る。

条件を満たさない間は「待機中」のまま、再開できない理由と解除条件を表示する。別のTaskを実行中の場合は、その作業を中断しない。再開条件を満たし、手動なら再開できるが自動で開始できない場合に限り、「待機中」のまま「再開可能」と表示する。担当者がWebまたは受領時のAI CLIから再開を指示すると、Control Serverが同じ条件を再確認する。[待機中のTaskと手動再開](./06-task-assignment.md#94-待機中のtask)

自動再開の成否が分からない場合は、先に実行記録を照合する。すでに再開していれば、その実行状態を表示する。自動処理と手動操作が重なっても二重に実行しない。

## 12. BLOCKEDとHuman Gate <!-- awop-requirement-id: REQ-07-12 -->

BLOCKEDは利用者向けのTask状態ではなく、WAITINGになった理由と解除条件を表す内部情報とする。

### 12.1 BLOCKEDの対象

- 依存Taskの未完了
- Requesterの承認待ち
- 仕様確認
- 実行前に担当者の指定が必要だが未指定の場合、またはRole／Permissionが不足している場合
- Runnerのオフライン
- Repositoryまたは基準Branchの不整合
- 外部サービスまたはCIの待機
- 競合以外の実行条件不足

[本人への割当と受領を同時に確定できる未割当Task](./06-task-assignment.md#91-手動受領)は、未割当だけを理由にBLOCKEDにしない。受領候補に含め、自己割当でQueue投入日時や元の待ち順を変えない。依存関係、競合、権限など、ほかの受領条件は通常どおり確認する。

### 12.2 回復手順

BLOCKEDには、状態名と次の情報を持たせる。

- 誰が解除できるか
- Webアプリケーション上の対象画面
- 番号付きの解除手順
- 選択肢ごとの影響
- 推奨する選択肢と根拠
- 機械的に確認できる解除条件
- 再開する工程
- 解決しない場合のEscalation先

「依頼者が選択肢を確認してください」のように、操作内容が分からない説明は使用しない。

### 12.3 自動回復

機械的に検証できるBlockerだけを自動回復する。

Runner再接続、依存Task完了、承認済み状態の反映などが対象になる。

仕様判断、権限拡大、競合解消、変更範囲の追加はHuman Gateを通す。

FIFOの順番を待つTaskは、元のQueue投入日時を維持する。

実行可能になる前からBLOCKEDだったTask、または権限を持つユーザーが保留にしたTaskは、回復後に新しいQueue投入日時を持ってQueue末尾へ入る。

実行中にBLOCKEDとなったTaskは差分を保存し、再開条件を満たした後に新しいExecutionを作成する。

### 12.4 Human Gateの承認とエスカレーション

Human GateによってTask状態を増やさない。承認に依存しない作業を続けられる間はIN_PROGRESSとし、判断待ちの作業だけになったらWAITINGに移す。画面には待機理由、現在の承認者、解除条件を表示する。

Task Contractの初回承認と再承認はApprovalで扱う。実行中Taskが再承認を待つ場合は、Approvalを参照するBlockerによってWAITINGにする。

承認者は判断内容に応じて決める。

| 判断内容 | 最初の承認者 |
| --- | --- |
| 実行中の技術範囲の追加 | Task Assignee |
| Remote統合を自動確認できない場合のEvidence選択 | Task Assignee |
| Claim成立前の後続Taskの取り下げ、保留、Task Contract内の修正 | 後続TaskのRequester |
| 別々に有効な仕様の食い違い | 判断待ちTaskの元の要件・仕様チケットのRequester |
| 他のRequesterのTaskの変更またはProject全体の優先順位の確定 | Project Adminへエスカレーション |

承認者は、承認、却下、差し戻し、担当変更（内部判断はESCALATE）を選択できる。条件付き承認は扱わない。

判断材料が不足する場合は差し戻す。判断権限または知識が不足する場合は、理由、選択肢、影響、推奨案、Evidenceを付けてエスカレーションする。

担当変更では新しいHuman Gateを作らず、同じHuman Gateの現在の承認者と履歴を更新する。現承認者は新しい承認者を選ぶか、未割当状態へ戻せる。未割当中は判断を実行できず、権限のあるProject Adminが後から担当を設定する。

差し戻す場合、承認者はコメントを記録する。不足している情報、必要な作業、提出するEvidence、再提出条件は、当該判断で実際に必要な内容を既存の判断対象・根拠から確実に読み取れる範囲で記録し、不要な項目の入力を強制しない。再提出可否の確認に必要な条件が既存情報だけでは確定できない場合は、その条件だけ承認者に求める。Human Gateは未解決のまま維持し、判断結果に依存する作業を再開しない。

Supervisorは、判断材料を作るExplore Taskまたは承認済み範囲内のImplementation Taskを作成できる。Task Contract内であれば個別承認を求めず、Task Contract外であればRequesterへ再承認を求める。未承認の変更範囲そのものを、差し戻し対応Taskとして実行してはならない。

差し戻し対応Taskと、判断結果に依存しない承認済み範囲の作業は実行できる。記録された再提出条件を満たすと、Supervisorは同じHuman Gateを同じ承認者へ再提出する。Task完了だけでは自動承認しない。

Project Adminによる割当済みHuman Gateの強制的な担当者変更を提供しない。現承認者が未割当へ戻したGateの再割当は許可する。

Human Gateの自動承認、自動解除、期限切れ処理は行わない。

エスカレーションされたHuman Gateは、承認者のDashboardで新規Taskより先に「要対応」として表示する。

承認者が実行中のTaskは強制停止せず、新しいTaskの受領も一律には禁止しない。

Human Gateの承認後も競合を無視しない。

SupervisorとControl ServerがTask Plan、Task Contract、Planned Impact、競合を再確認した後に再開可否を決める。

### 12.5 Cancel、Claim解放、恒久Runner喪失

Cancel操作を受け付けたControl ServerはTaskをCANCELINGへ移し、現在のExecutionを無効化する。無効化したExecutionからの状態更新、Artifact登録、再開、Finalizerの実行を拒否する。

Control ServerはClaimとLeaseを解放する。未確認のGit外部操作と検証Snapshotとの差異がなければChange Reservationも解放し、TaskをCANCELEDへ移す。依存Taskには中止を通知する。

Push、PR作成、基準Branchへの統合結果が未確認の場合、または検証SnapshotとWorktree、Commit、Remote Branch、PR、基準Branchの内容に差異がある場合は、Change Reservationを維持してTask AssigneeへCancel Reviewを表示する。Cancel ReviewはRunnerの実行枠を消費しない。

Cancel Reviewの選択肢は「変更を残す」と「キャンセルする」の二つだけとする。

「変更を残す」を選ぶとCancel処理を取り消し、Taskを通常のWorkflowへ戻す。未統合の変更は必要な工程から新しいExecutionで再開し、統合済みの変更はRemote上の内容を再検証する。Task Contractの変更が必要な場合は、通常の再承認規則を適用する。

「キャンセルする」を選んだ場合、未統合ならopen PRをCloseし、Task専用Remote Branchを削除する。基準Branchへ統合済みならRevert用Requestを作成し、Revertが基準Branchへ統合された後に元TaskをCANCELEDとする。いずれもRemoteの状態を確認できるまでCANCELINGとChange Reservationを維持する。これらはCancel Reviewで選択した別Workflowであり、B-03の再接続後ローカル整理には含めない。

Cancel ReviewからHuman Gateへの分岐は設けない。Task Assigneeは必要に応じてチーム内で確認し、二つの選択肢のどちらかを選ぶ。

Task Contract承認前はTaskが存在しないため、RequesterがRequestを取り下げる。

| Taskの状態 | Cancel時の処理 |
| --- | --- |
| 未受領のREADY | CANCELINGを経由してQueueから外し、実行せずに履歴へ残す |
| IN_PROGRESSまたは処理中のWAITING | Executionを無効化してClaimとLeaseを解放し、接続中のRunnerへ強制終了を指示する |
| 停止済みのWAITING | Executionを無効化してClaimとLeaseを解放する |
| REVIEWかつ基準Branchへの統合前 | Git外部操作の結果または検証Snapshotとの差異を確認し、差異があればCancel Reviewへ進む |
| 基準Branchへの統合確認後、DONE確定前 | Cancel Reviewへ進み、変更を残す場合は再検証、キャンセルする場合はRevert用Requestを作成する |
| DONE | Cancelを受け付けず、変更を取り消す場合は別のRevert Requestを作成する |

Cancelでは差分、作業概要、Test結果、再開用Checkpointを新たに記録しない。既存のArtifactとCheckpointは保持する。

Task用Worktreeは自動削除せず、破棄対象としてローカルに残す。Runner OwnerはCancel完了後に削除できる。

Claim成立前は、元RequestのRequesterとProject AdminがTaskをCancelできる。Taskの作成者はRequesterを指し、Taskを生成したSupervisorを含めない。

Claim成立後からDONE確定前までは、Task AssigneeとProject AdminがTaskをCancelできる。

アプリ内にはCancel申請やSupervisorによるCancel提案の専用Workflowを設けない。権限を持つユーザーはチーム内の取り決めに基づいてCancelを実行する。

Runnerが接続中の場合、無効化したExecutionのAI CLIとCommandを強制終了する。Cancel済みTaskのRunnerは、再接続後にB-03のローカル整理を実行し、全段階の完了を確認した後だけRunnerを再びAVAILABLEにできる。

Runnerがオフラインの場合も中央側のClaimとLeaseを解放し、RunnerはOFFLINEのまま保持する。Local RunnerはLeaseを60秒間更新できなければ旧processの停止を開始する。再接続時は無効化したExecutionのAI CLI、Test、Build、Repository由来Commandのprocess group終了と消滅を確認し、stale ResultとTask再開を拒否し、Worktreeを破棄対象として記録するまで新しいTaskを受領できない。再接続直後に1回、失敗時は5秒固定間隔で3回、合計4 attemptまで整理を行う。

ローカル整理の再試行中と上限到達後はRunner接続を維持してAvailabilityを`PAUSED`にする。上限到達後の理由Codeは`CANCEL_CLEANUP_FAILED`とし、新しいTask受領と`AVAILABLE`遷移を拒否する。Heartbeat、状態表示、手動再試行は許可するが、Ownerが原因を解消して全段階の完了を確認するまで`AVAILABLE`へ戻せない。ローカル整理ではWorktree自動削除、PR Close、Remote Branch削除、Revert、Task retry、新しいCheckpoint・Test・Diff作成を行わない。

Runnerが恒久的に復帰しない場合も、CANCELEDにしたTaskとQueueを待機させない。実装を続ける場合は新しいTaskを作成し、別Runnerへ自動移行しない。

調査チケットを中止した後、承認済みの依頼を続ける場合は、[元の実装チケットを保ったまま再調査する](./03-request-contract.md#67-追加調査と実装チケットの受領条件)。中止した調査を完了扱いにしない。

RequesterまたはHuman Gate承認者がProjectから退出した場合は、承認者不在のBlockerを作成する。Human Gateの承認者を強制変更せず、Project Adminは対象TaskまたはRequestのCancelを選べる。

Cancelの操作者、日時、理由を監査履歴へ保存する。
