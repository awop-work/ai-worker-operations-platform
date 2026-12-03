# ADR 0004: Correlation ContextとTransport契約

- 状態: D0契約整理（実装前。未承認の仕様値を含めない）
- 日付: 2026-08-22
- 対象: AWOP-01-06-D0、AWOP-01-06のWeb／Controller／Runner実経路
- 対応要件: `requirements/01-overview.md`、`requirements/05-local-runner.md`、`requirements/06-task-assignment.md`、`requirements/09-interface-and-artifacts.md`、`requirements/10-deployment-and-quality.md`
- 関連Ticket: `AWOP-01-06`、`AWOP-03-01`、`AWOP-03-02`、`AWOP-04-02`、`AWOP-05-05`、`AWOP-05-06`、`AWOP-05-09`、`AWOP-09-01`、`AWOP-09-02`

## 背景と範囲

BrowserとControl ServerはHTTPSで接続し、Control ServerとLocal RunnerはHTTPSまたはWSSでTask、Result、Event、Heartbeatを交換する。Control ServerはRequest、Task、Execution、Operationの正式な状態と権限を持つ。RunnerはローカルのProcess、Worktree、Git、AI CLIを実行するが、Control Serverの永続状態を直接変更しない。

共有Structured Log Schemaと伏字・形式検証は既に存在する。一方、現在のRepositoryには実Operation API、ControllerのOperation処理、RunnerのHTTPS／WSS Transport、Structured Log Sinkがない。`src/awop-protocol/contracts.ts`のVersioned Envelopeは`schemaVersion`、`operationId`、`payloadDigest`、`restoreGeneration`、Payloadと任意のEntity IDを持つが、`requestId`やRunnerの`sessionId`を持たない。`src/shared/structured-logging.ts`の`CorrelationContext`は`requestId`、`taskId`、`executionId`、`operationId`を任意で記録できるが、現在の`createStructuredLog`は呼出し側がContextを渡さない場合に空Objectを生成する。

このADRは、後続のWeb、Controller、Runner実装が正本にないHeader名、Frame形式、認証方式、再接続値、TTLを推測しないためのD0契約である。Endpoint、Transport、Heartbeat、Database、認証、Structured Log Sink自体は実装しない。

## 決定

### 1. Correlation Contextの識別子を混同しない

`Request`というDomain Entityと、Transport上の一つの入口処理を示す`requestId`を分ける。以下のContextは同じ文字列を使い回さず、各境界で対応関係を検証する。

| Context | 用途と生成主体 | 検証主体と信頼境界 | 許容期間・失効条件 |
| --- | --- | --- | --- |
| `requestId` | Browserからの入口、またはそこから派生した一連の処理を追跡する。Control Serverの入口が生成または採用を決める。Browserが送る値を権威ある値として扱わない | Control ServerのHTTP入口と後続Controllerが形式を検証し、Server側の現在のRequest／Operationとの関係を確認する。`src/shared/structured-logging.ts`の形式検証はTransportの信頼性を証明しない | 一つの入口処理と、その処理から派生するOperation chainの範囲。保存Retention、再利用条件、TTLは未決定 |
| `taskId` | Control ServerがTask作成時に所有するTask Entityの識別子。Web、Runner、Requesterは割当てや所有権を生成しない | Control ServerのWorkflow／Run ControllerがProject、Task、Assignee、Executionとの対応を検証する。Runnerから受け取った値は参照値であり権限の根拠ではない | TaskのDomain lifecycleと関連する処理の範囲。完了・取消し・失効後の更新は受け付けない。履歴Retentionの値は未決定 |
| `executionId` | Control ServerのRun Controllerが一回の実行単位ごとに発行する。再接続後の再開は同じTaskに対する新しいExecutionとする | Control ServerがTask、Runner、Session、Contract、復元世代、現在の権限との対応を検証する。Runner／Browserが生成した値を実行権限として扱わない | Executionが有効な間だけ有効。切断、再起動、Cancel、復元世代の更新、照合不一致で旧Executionを失効させる。失効後のResult、Event、Artifact、Commit／Push報告は拒否する |
| `operationId` | Control ServerがOperationごとに発行する不変の操作識別子。共有Envelopeの必須Identityであり、Runnerは受信した値を保持して報告する | 受信側のControllerまたはRunner Journalが`operationId`、`payloadDigest`、`schemaVersion`、`restoreGeneration`、対象Entityを検証する。Operation IDだけで副作用を許可しない | Operation Journal／保存済みResultを参照できる範囲。ReplayのRetention、期限、消去条件は未決定。同じID・同じ内容は保存済みResultを返し、同じID・異なる内容は副作用前に拒否する |
| `sessionId` | RunnerがControl Serverとの接続または再接続ごとに持つTransport Session。Runner IDは維持するが、再接続では新しいSession IDとする | Control Serverが認証済みRunner、Project、Task、Execution、復元世代との対応を検証する。前Sessionから値を持ち越して権限を延長しない | 現在の接続とそのSessionに紐づく処理の範囲。切断、再起動、復元で旧Sessionを失効させる。生成形式、Handshake配置、Credential方式は未決定 |

`requestId`はログの追跡軸であり、`taskId`、`executionId`、`operationId`、`sessionId`の代替ではない。特にStructured Logに任意のCorrelationが記録できても、それだけで上流Contextとの一致、認証、Project境界、Replay判定を満たしたことにはしない。後続の実経路では、Log生成前にそのMessage種別で必要なContextを境界側が確定し、欠落を空Objectへ暗黙変換しない。

### 2. Trust Boundaryと生成・検証の責務

| 境界 | 生成・所有 | 受信時の検証 | 信頼しない入力 |
| --- | --- | --- | --- |
| Browser → Control Server | Control Serverが入口ContextとServer側Request／Operationの対応を決める。Webは認証済みSessionの範囲でRequestを作成する | HTTP入口で形式、認証Session、Project権限、Request／Taskの状態を検証してからControllerへ渡す | Browser由来の`requestId`、Task／Execution／Operationの所有権、任意のProject ID、CookieやCredentialをCorrelationへ格納した値 |
| Control Server内部のController／Workflow | Control ServerがTask、Execution、Operation、Project scope、Workflow状態を所有する | 入口で確定したContextと永続状態、現在の権限、復元世代、対象Entityの対応を再確認する | Payload中のIDを状態変更権限として扱うこと、古いExecution／Sessionの更新、Structured Logの文字列だけを証拠にすること |
| Control Server → Runner | Control ServerがCommandと対象Task／Execution／Operationを発行する。Runnerは割り当てられたSessionの範囲で受信する | RunnerはEnvelopeのSchema、Digest、Operation Identity、復元世代、対象Task／Execution／Sessionを検証する。Control ServerはResult／Event受信時にRunner、Project、Task、Execution、Session、最新権限を再確認する | Runnerが送るEntity ID、前SessionのMessage、旧Execution、任意のOperation ID差し替え、未検証のPayload |
| Runner → Control Server | RunnerはHeartbeat、Result、Event、Checkpoint参照を報告する。状態の正式な所有者はControl Server | Control Serverが認証、Session、Execution、Operation Journal、Sequence／状態遷移の関係を検証し、不一致時は副作用を止める | RunnerからのTask状態の直接確定、別Runnerへの自動移行、Raw Log、ローカル絶対Path、Credential、Token、Cookie |
| Structured Log | 各境界の呼出し側が、検証済みContextから安全なScalarを渡す。Sinkは後続Taskで決める | 現行Shared Schemaの形式検証・伏字を使う。Sink受信はTransportの権限検証を代替しない | Payload本文、Secret、Credential、Token、Cookie、Raw Log、ローカルPath、未検証Contextを権威あるContextとして扱うこと |

### 3. Transportへの配置

配置の原則は決めるが、正本にない具体的なWire名・Frame形式はこのADRで決めない。

| 対象 | D0で決めること | 未決定として残すこと |
| --- | --- | --- |
| Browser → Control Server HTTP | Request入口でServer側のCorrelation Contextを確定し、Controllerへ明示的に渡す。Domain Payloadに認証情報やCorrelation用の秘密値を混在させない | `requestId`を運ぶHeader／Body／Server内部Contextの具体的な配置、Header名、形式、生成規則、認証方式 |
| Control Server ↔ Runner HTTPS／WSS | Transport Sessionは`sessionId`の有効範囲で検証する。Runner Messageは既存のVersioned Envelopeを基礎にし、`operationId`、`payloadDigest`、`schemaVersion`、`restoreGeneration`、該当するEntity IDを保つ | HTTPS Header、WSS Handshake、Frame、再接続Handshakeにおける`requestId`／`sessionId`の具体的配置、認証方式、サイズ・Retry・Backoff値 |
| Envelope | `operationId`は不変のOperation Identity、`payloadDigest`は内容のIdentity、`restoreGeneration`は復元世代として扱う。Entity IDは対象範囲を示すが、認可を単独で成立させない | Correlation ContextをEnvelopeの必須Fieldへ追加する時期とSchema Version、Message種別ごとの必須Field、Contextの重複表現 |
| Result／Event | Result／Event固有IDと`operationId`の対応を検証する。Sequence、Execution、Session、復元世代の不一致は受信側で止める。Replayは保存済みResultを返すだけとし副作用を再実行しない | 各Result／Event種別の完全なPayload、Error Envelope、期限・Sequenceの数値、HTTP／WSSの配送保証 |
| Heartbeat | 接続Sessionの生存とRunnerの実行枠・Lease情報を運ぶTransport上のMessageとして扱う。HeartbeatだけでTask／Executionの業務状態を確定しない | Heartbeat PayloadのContext必須項目、Header／Envelope配置、送信間隔、Lease値、OFFLINE判定に使う観測方法の最終値 |
| Structured Log | 検証済みのScalar Contextだけを`CorrelationContext`へ渡す。ログのCorrelationはTransportのPayloadを複製しない | Structured Log Sink、必須Contextの実装場所、保存Retention、検索Index、欠落時のSink側処理 |

### 4. 欠落・不正・改変・再接続時の扱い

| 事象 | D0の扱い | 実装前に残す決定 |
| --- | --- | --- |
| 必須Contextの欠落 | 境界で検証し、Domain状態変更、外部副作用、成功を示すLogを開始しない。欠落Fieldを推測・生成して通過させない | Message種別ごとの必須Context集合、TransportのError code／Status、Retry可否、詳細値を返すかどうか |
| 形式不正 | Shared ID／Envelope／Structured Logの既存Parserで拒否し、安定したError分類だけを返す。受信値、Payload、CredentialをErrorやLogへ含めない | Transport共通Error Envelope、Status、Retry可否、Auth失敗との情報量差 |
| 上流Contextとの不一致 | Control Server側の現在のRequest／Project／Task／Execution／Sessionと一致しなければ副作用なしで拒否する。RunnerからのResult／Eventも古いExecution・Session・復元世代を受理しない | 各Messageの比較対象、競合時のAudit Event、HTTP／WSSのError表現、Operator向けWAITING理由 |
| 別Operation IDへの差し替え | 同一Operation ID・同一DigestはReplay、同一Operation ID・異なるDigestは副作用前に拒否、異なるOperation IDは別Operationとして扱う。結果やEventの対象Operation不一致も拒否する | Journal／Outbox／ResultのRetentionとTransaction境界、再送Window、外部副作用がUNKNOWNのときのReconcile手順 |
| Runner再接続 | Runner IDは維持し、Session IDと再開用Execution IDを新しくする。Checkpoint、Worktree、Local Git、Operation Journal、Remote状態を照合してから再開し、不一致はWAITINGとする。旧Session／旧ExecutionのMessageや無条件の再実行・別Runner移行を許可しない | Handshake、再接続認証、Retry／Backoff、Clock skew、Checkpoint checksum、照合の具体的な順序と値 |
| Heartbeat途絶 | RunnerはHeartbeatとLease更新を担当する。Control Server／Run Controllerは受信時刻を観測し、RunnerをOFFLINE、実行中TaskをWAITINGとする業務状態を所有する。Claim、Assignee、Worktree、Change Reservationは正本の規則に従い維持し、別Runnerへ自動移行しない | 最終的なHeartbeat、OFFLINE、Lease失効、停止猶予の値はB-08承認まで未決定。Serverの観測Clock、境界条件、Operator通知も未決定 |

### 5. HeartbeatからOFFLINE／WAITINGまでの単一所有者

HeartbeatのTransport受信と、Heartbeat途絶後の業務状態遷移を同じ責務に置かない。

| 責務 | 単一所有者 | 非担当範囲 | 対応Ticket |
| --- | --- | --- | --- |
| Runner Session、接続、Heartbeat送信、実行枠、Lease更新 | Local RunnerのTransport／Session実装 | Server側の30秒OFFLINE判定、TaskのWAITING確定 | AWOP-05-05 |
| Runner側Operation Journal、重複・Replay、旧Session／復元世代の受信拒否 | Local Runner Journal | Server WorkflowのTask状態、Server Outbox、Runner自動移行 | AWOP-05-06 |
| Heartbeat受信時刻からRunner `OFFLINE`、Task／Executionの`WAITING`、再開・照合待ちへの反映 | Control ServerのRun Controller | Heartbeat送信、Runner内Process停止、Transport Frameの再実装 | AWOP-04-02 |
| Browser／Runnerの内部API Schema、認証境界、Project scope | Control Serverの内部API契約 | HeartbeatのOFFLINE業務遷移、Runner Journal | AWOP-09-01 |
| Server側Command Outbox、送信済みOperationの再送 | Control ServerのDurable Command実装 | RunnerのSession実装、TaskのWAITING遷移 | AWOP-09-02 |
| Checkpoint、停止、再接続後の照合と新Execution開始 | Runner側の再接続実装とRun Controllerの協調。各々の境界を越えて状態を直接確定しない | HeartbeatからのOFFLINE判定の二重実装 | AWOP-05-09、AWOP-04-02 |

要件に記載されたHeartbeat間隔、OFFLINE判定、Lease更新不能、停止猶予の数値は、B-08が`OPEN`である間は現行要件の初期値を参照するだけとする。本ADRはそれらを最終基準、実測済みの合否値、Retry値へ昇格させない。

## 後続Taskの分割と依存順

D0後の実装・Testは、同じ境界を複数Taskが所有しないよう、次の順序でCoordinatorが割り当てる。以下はD0が予約するPathではなく、後続TaskのWrite Scopeを重複させないための分割契約である。実装時に既存TaskのScopeと衝突する場合は、CoordinatorがPathを再分割してから着手する。

| 順序 | 目的・所有者 | 非重複Write Scope | 依存 |
| --- | --- | --- | --- |
| A | SharedのCorrelation／Envelope ContextとRuntime Validator。`requestId`の形式、Message別のContext要件、既存Envelopeとの接続を共有契約として実装する | `src/shared/**`の契約・Validatorと、当該契約専用のUnit Test。Endpoint、Runner Process、Workflow DBは変更しない | D0、AWOP-01-02／01-07／01-08 |
| B | Web → Controller入口。Server側Request Context生成、HTTP入口の認証・Project scope確認、Controllerへの引き渡し | Web／API入口とControllerのIngress subpathおよび専用Boundary Test。Runner Transport、Heartbeat、Workflow状態遷移は変更しない | A、AWOP-03-01／03-02／09-01 |
| C | Controller ↔ RunnerのHTTPS／WSS Session、Envelope、Result／Event／Heartbeat Transport | Controller／RunnerのTransport実装と専用Transport Test。AWOP-05-05／05-06／09-02の既存担当境界をCoordinatorが分割し、Runner側Session／Journalを別Taskに重複所有させない | A、AWOP-05-05／05-06／09-01／09-02 |
| D | 境界否定Test。欠落、形式不正、上流Context不一致、別Operation ID、旧Session／Execution、再接続照合不一致を確認する | 当該契約専用の否定Testのみ。Production実装、Workflow状態、Happy-path Fixtureは変更しない | A、B、C |
| E | Happy-path統合Test。Web入口からController、Runner、Result／Event／Heartbeatまで同一ContextとOperationを追跡する | 当該統合Testと合成Fixtureのみ。Productionコード、Shared契約、境界否定Testは変更しない | A、B、C、D |
| F | Heartbeat業務反映。受信時刻からOFFLINE／WAITING、Claim／Reservation維持、照合後の新ExecutionをWorkflowへ接続する | AWOP-04-02が所有するControl Server Workflowと、その専用Test。Runner Transport／Journalの実装は変更しない | C、AWOP-04-02、AWOP-06-06、AWOP-05-09 |

AWOP-05-05、AWOP-05-06、AWOP-09-02はそれぞれRunner Transport／Journal／Server Outboxの既存対象を持つため、表のCを新しい重複Taskとして追加しない。実装Taskを作る場合は、Coordinatorが既存Ticketを親として担当Pathを明示する。AWOP-04-02はHeartbeat途絶後のServer Workflow状態の単一所有者であり、AWOP-05-05は送信とSession、AWOP-05-06はRunner Journalを所有する。

## 未決定事項

次の項目は正本に承認値がなく、後続実装が推測してはならない。未決定のまま残すこと自体をD0の受入状態とする。

| 項目 | 未決定内容 | 決定が必要な後続境界 |
| --- | --- | --- |
| HTTP配置 | `requestId`のHeader名、Body／内部Contextの配置、生成・形式・最大長 | AWOP-09-01、AWOP-03-01／03-02 |
| HTTPS／WSS配置 | Session／Handshake／Frameでの`requestId`、`sessionId`、Envelopeの重複または分離 | AWOP-05-05、AWOP-09-01 |
| 認証 | Browser Session Cookie、Runner Tokenという要件上の用語のWire形式、検証順、失効・Rotate方式 | AWOP-09-01、AWOP-05-05 |
| 必須Context | Request／Command／Result／Event／Heartbeatごとの必須・任意Fieldと欠落時のRetry／Error | Shared契約、AWOP-01-02／01-07／01-08 |
| Replay | Operation／Result／EventのRetention、期限、Journal／Outboxの保存境界 | AWOP-05-06、AWOP-09-02、AWOP-04-10 |
| 再接続 | Handshake、Retry／Backoff、Clock skew、Checkpoint照合の具体値と順序 | AWOP-05-09、AWOP-10-05 |
| B-08 | Heartbeat、OFFLINE、Lease失効、停止猶予の最終値と実測基準 | `requirements/13-decisions.md` B-08、AWOP-05-10 |
| Log Sink | Sink、必須Correlation、保存Retention、Index、欠落Contextの扱い | AWOP-01-06後続、AWOP-10-07 |

未決定項目を埋める際は、対応Requirements、Decision Ledger、Ticket、Test、Runbookを同じ変更範囲で更新し、承認前の値をSchema、Default、Retry、Timeoutへ固定しない。

## Traceability

| 契約・判断 | 正本／実装Evidence | 現時点のGap |
| --- | --- | --- |
| Browser HTTPS、Control ServerとRunnerのTask／Result／Heartbeat | `requirements/01-overview.md`、`requirements/09-interface-and-artifacts.md` | 実APIとRunner Transportは未実装 |
| Task／Executionの所有と旧更新の拒否 | `requirements/03-request-contract.md`、`requirements/04-workflow.md`、`requirements/06-task-assignment.md` | ControllerとWorkflowの実経路は未実装 |
| Runner Heartbeat、OFFLINE、WAITING、再接続 | `requirements/05-local-runner.md`、`requirements/10-deployment-and-quality.md`、`requirements/12-acceptance-scenarios.md` | Session／Heartbeat／Server反映は後続Task。B-08の最終値は未承認 |
| EnvelopeとOperation Replay | `src/awop-protocol/contracts.ts`、`src/awop-protocol/operation-identity.ts`、`implementation-tasks/01-system-boundary/tickets/AWOP-01-07-shared-envelope-types.md`、`implementation-tasks/01-system-boundary/tickets/AWOP-01-08-operation-identity-validation.md` | EnvelopeにRequest／Session Contextはなく、Transportとの接続は未実装 |
| Structured LogのCorrelationと安全境界 | `src/shared/structured-logging.ts`、`implementation-tasks/summaries/tickets/01-system-boundary/AWOP-01-06/20260822T115234Z-worker-2.md`、`implementation-tasks/summaries/tickets/01-system-boundary/AWOP-01-06/20260822T150716Z-worker-3.md` | Request ID生成、実経路伝播、Sink、Mismatch検知、Propagation Testは未実装 |
| Heartbeat所有者と後続依存 | `implementation-tasks/04-workflow/tickets/AWOP-04-02.md`、`implementation-tasks/05-local-runner/tickets/AWOP-05-05.md`、`implementation-tasks/05-local-runner/tickets/AWOP-05-06.md`、`implementation-tasks/09-interface-and-artifacts/tickets/AWOP-09-01-internal-api-contracts.md`、`implementation-tasks/09-interface-and-artifacts/tickets/AWOP-09-02-durable-runner-commands.md` | 後続Taskの実装順と専用Testが必要 |

## 非対象と見直し条件

このADRはEndpoint、認証・Credential、Project権限、Database Migration、Runner実行制限、Structured Log Sink、外部Git／Provider、実装値の承認を含まない。Correlation値を秘密情報として扱う必要が生じた場合も、CredentialをContextへ載せる設計には変更しない。

次のいずれかが決まった場合は、後続Ticketと本ADRを同じ変更範囲で見直す。

- HTTP／WSSの認証・Wire形式、Schema Version、Message別必須Contextが承認された。
- B-08の実測値が確定し、Heartbeat、Lease、停止、WAITINGのTest条件が変わった。
- 再接続照合、Operation ReplayのRetention、Structured Log Sinkの所有者が決まった。
- 実装TaskのWrite ScopeがこのADRの分割契約と重なることが分かった。

このD0 ADRの受入は、上記の未決定項目が解消されたことを意味しない。後続実装は、未決定項目を明示的に埋めた契約更新と、境界否定Test、Happy-path統合Testを経てから開始する。
