# AWOP-07-12 Production Remote Cancel Transport Design

## 1. 目的

AWOP-07-12で永続化したRemote Cancel handoffを、実際のLocal Runnerへ配送し、RunnerのFinalizerがRemote状態を照合した結果をControl Planeへ返し、未統合Taskを安全に`CANCELED`へ収束させる。

この設計は、`awop-protocol`、`awop-control-plane`、`awop-runner`の公開境界とproduction compositionを対象とする。Control PlaneがGitHub CredentialやローカルRepository Pathを保持せず、無効化済みExecutionをFinalizerの実行権限として再利用しない。

## 2. 根拠

- `requirements/07-conflict-and-gates.md` §12.5
  - CANCEL選択後、未統合ならopen PRをCloseし、Task専用Remote Branchを削除する。
  - Remote状態を確認できるまでTaskを`CANCELING`、Change Reservationを保持する。
  - 無効化済みExecutionからのFinalizer実行を拒否する。
- `requirements/05-local-runner.md` §8.1、§8.4、§8.6、§8.7
  - Runner Device CredentialをRunner ID、Owner、Control ServerへBindingする。
  - Runner通信はHTTPSまたはWSSを使う。
  - Control ServerはResult受領時にProject、Repository、Task、Execution、最新権限を再確認する。
  - Git認証を使う操作はAI CLIから分離したRunner機能として実行する。
- `detailed-design/architecture/system-architecture.md`
  - Runner向けHTTP/WSS Server Adapterは`awop-control-plane`が所有する。
  - Git、GitHub CLI、Keychain、local pathは`awop-runner`が所有する。
  - 境界間DTOは`@awop/protocol/runner-api`のVersion付き契約として定義する。
- `decisions/0005-auth-session-boundary.md`
  - 本番Secretはsystemd Credentialから供給し、環境変数、Repository、Database、Logへ平文保存しない。
  - Credential ID、格納形式、Key material、実値はDeploy Gateで確定する。
- `implementation-tasks/05-local-runner/tickets/AWOP-05-02.md`
  - Pairing Code交換とRunner ID／Owner／Control Serverの登録結果は受入済みだが、Device Credential、Keychain、実HTTP／WSSは後続責務である。
- `implementation-tasks/05-local-runner/tickets/AWOP-05-03-D2-credential-lifecycle.md`
  - Local Credential lifecycleとKeychain更新は受入済みだが、Server authority adapterと実wireはC0側の責務である。
- `implementation-tasks/05-local-runner/tickets/AWOP-05-03-D0-keychain-item-contract.md`
  - Device CredentialはServer生成の暗号学的乱数32 bytesをpaddingなしBase64URLで表し、絶対有効期限30日、期限7日前からrenewal可能とする。
- `implementation-tasks/05-local-runner/tickets/AWOP-05-05-C0-transport-session.md`
  - 認証済みSession契約は実HTTPS／WSS wireを対象外としている。
- `implementation-tasks/07-conflict-and-gates/tickets/AWOP-07-12-C0-remote-close-delete-orchestration.md`
  - Control Plane orchestrationだけを所有し、Git操作実装はFinalizer責務へ委譲する。

## 3. 現状の欠落

現在の`awop-control-plane#56`には、Remote Cancel handoff、dispatcher、Result ingress、startup/reconnect recoveryの内部構成がある。一方、次が存在しない。

1. Remote Cancel Command／Resultの公開Runner Protocol
2. Control Planeの認証済みRunner向けHTTPS Server Adapter
3. handoffを対象Runnerへ割り当てるauthoritative route
4. Runner側のRemote Cancel Finalizer
5. Pairing登録結果へDevice Credentialを一度だけ発行し、RunnerのKeychain保存とServer側digest authorityへ接続するproduction実装
6. Runner Device Credentialを検証するServer側authorityのproduction実装
7. production dependencyを生成して`createAuthServerRuntimeOwner()`と`configureAuthServerRuntimeOwner()`を呼ぶDeploy composition caller

Remote Cancelのdomain処理は既存`remote-cancel-production-composition.ts`へ閉じ込め、`src/auth/server-runtime-owner.ts`へ状態遷移やtransport処理を追加しない。既存ownerはProcess単位のPrismaClientを共有し、Route向けの狭いRunner transport dependencyを公開するだけに留める。新しい上位runtime ownerは追加しない。

## 4. 採用方式

### 4.1 HTTPS pull型

初期実装はHTTPS pull型とする。WSSは採用しない。

理由:

- 要件はHTTPSまたはWSSを許可している。
- self-hosted Next.jsのRoute Handlerを利用でき、custom serverを追加しない。
- Runner再接続、通知喪失、Control Plane再起動を、同じdurable claim処理へ収束できる。
- 接続中channelのprocess-local registryを正本にせず、DBのhandoff状態を正本にできる。

Runnerは既存の永続handoffを1件ずつclaimする。新しいQueueは作らず、新Taskの受領可否や重いExecution枠に依存せずにCancel安全処理を継続する。

### 4.2 データフロー

```text
Cancel Review decision
  -> Control Plane transaction creates durable handoff
  -> Runner establishes a new authenticated Runner Session with its Device Credential
  -> Runner POSTs authenticated claim request
  -> Control Plane re-reads credential, Runner, membership, repository binding,
     target binding, handoff dependency, and current task state
  -> Control Plane atomically marks one dispatchable handoff SENT
  -> Runner records operation intent in Operation Journal
  -> Runner Finalizer probes current Remote state
  -> Runner performs Close or Delete only when the probe proves it is needed
  -> Runner probes the resulting Remote state
  -> Runner POSTs authenticated Result and safe Remote observation
  -> Control Plane validates identity, generation, authority, order, and digest,
     then persists server-owned Evidence
  -> Close success makes Delete claimable
  -> Delete success applies the existing terminal transaction
```

Control Plane起動時にCommandをpushする必要はない。再起動後もRunnerの次回claimがDB上の`PENDING`または再送可能な`SENT`を回収する。これをstartup/reconnect recoveryの単一経路とする。

## 5. 公開Protocol

`awop-protocol`の`runner-api`へRemote Cancel transport contractを追加する。

### 5.1 Registration credential envelope

既存Pairing登録responseへ、Runner ID、Owner、Canonical Control Server Origin、有効期限、32 bytesの乱数をpaddingなしBase64URLで表した43文字のDevice Credentialを持つVersioned Envelopeを追加する。このresponseだけをsecret-bearing contractとし、通常のsafe registration projection、Command、Result、ErrorへCredential fieldを持ち込まない。

Runner側validatorはresponseを`unknown`から検証し、Credential値へアクセスできるcallerをKeychain保存adapterへ限定する。安全な`status`、診断、retry結果へ変換する際はCredential fieldを除去する。

### 5.2 Command

Commandは次の安全な識別子だけを持つ。

- contract version
- command kind `FINALIZE_REMOTE_CANCEL`
- handoff ID
- operation ID
- dispatch attempt ID
- Project ID
- Task ID
- repository ID
- target binding ID
- assigned Runner ID
- RepositoryRunnerBinding ID
- Snapshot ID
- payload digest
- action `CLOSE_PULL_REQUEST`または`DELETE_REMOTE_BRANCH`
- PR numberまたはRemote Branch name
- expected Remote identity（PRのhead／base identity、またはbranch OID）
- result sequence

Commandには次を含めない。

- Runner Device Credential
- GitHub Token
- Repository URL
- local path
- raw Git/GitHub output
- 無効化済みExecutionを実行権限として使うsession情報

Execution IDはstale Result照合用の履歴identityとしてだけ保持し、Commandの認可主体や再開主体にはしない。

### 5.3 Session connect

既存のRunner transport契約に、Device Credentialで認証した新しいRunner Sessionを確立するrequest／response validatorを追加する。requestはRunner ID、Client生成の新Session ID、Restore Generation、対応schema versionを持つ。responseは確立したSession ID、Restore Generation、選択済みschema versionだけを返し、CredentialやOwner identityを含めない。

Control PlaneはCredentialからRunner／Ownerを決定し、Runner ID、現在のRestore Generation、Session IDの未使用、対応versionを検証してからSessionを有効化する。再接続では新Sessionを作成し、同一Runnerの旧Sessionを閉じる。無効化済みExecutionのSessionを再開しない。

### 5.4 Claim

Claim requestはVersioned Envelopeを使い、Runner ID、Runner Session ID、Restore Generationを持つ。対象Project IDはRunnerが任意選択しない。Control Planeは認証済みRunnerと、Cancel Review確定時にServerが記録したassigned Runner／RepositoryRunnerBindingから対象候補を決定する。無効化済みExecutionの旧Sessionは配送先の根拠にしない。

Claim responseは次のいずれかとする。

- `CLAIMED`: 1件のCommand
- `EMPTY`: 現時点で配送可能なCommandなし
- `PAUSED`: Credential、権限、Binding、世代、cleanup状態などにより受領不可

`CLAIMED` responseにはServer発行のdispatch attempt IDと有限のclaim期限を含める。一度のclaimで返すCommandは1件とし、初期実装で汎用batch queueを作らない。claim期限と再試行間隔はproduction compositionから注入し、要件にない固定値をDomainへ埋め込まない。

### 5.5 Result

Resultは次を持つ。

- result ID
- operation ID
- handoff ID
- dispatch attempt ID
- Project、Task、repository、binding、Snapshotのidentity
- action
- result sequence
- status `SUCCEEDED`、`FAILED`、`UNKNOWN`、`REJECTED`
- Command payload digest
- `SUCCEEDED`時に必須のsafe Remote observation (`CLOSED`または`ABSENT`)と観測時刻
- 安定したreason code

RunnerはEvidence IDを発行しない。Control Planeが受信した安全なobservationからEvidence IDとdigestを発行し、既存dispatcherへ渡す。raw stdout、stderr、provider response、Credential、URL、local pathは送信しない。

`FAILED`、`UNKNOWN`、`REJECTED`では成功observationを受け付けず、reason codeを必須とする。

### 5.6 Runtime validation

Protocol packageはCommand、Claim、Resultを`unknown`から検証するvalidatorとserializerを公開する。ConsumerはTypeScript annotationやcastだけで受理しない。未知version、余分なfield、不正ID、digest不一致、actionとtargetの不一致を拒否する。

## 6. Control Plane

### 6.1 HTTP Adapter

次のRunner専用Routeを追加する。

- `POST /api/runner/v1/register`
- `POST /api/runner/v1/credentials`
- `POST /api/runner/v1/session/connect`
- `POST /api/runner/v1/remote-cancel/claim`
- `POST /api/runner/v1/remote-cancel/results`

Routeはtransport parse、Credential抽出、application service呼出し、Versioned responseへの変換だけを行う。DB query、状態遷移、Remote判断はRouteへ置かない。

`credentials` Routeは既存Credential lifecycleの5操作（inspect、replacement確認、旧Credential失効確定、abort、terminal resolution）をVersion付きdiscriminated unionで扱う。inspectがrenewalを準備したresponseだけをsecret-bearingとし、通常responseとErrorへCredentialを含めない。

### 6.2 認証と認可

各requestで次をServer側から再確認する。

- Device Credentialのdigest、期限、失効状態
- Runner IDとOwner
- 現在のRunner SessionとRestore Generation
- OwnerのProject Membershipと必要Permission
- RepositoryRunnerBinding
- Task Assigneeと対象Repository
- Remote Cancel target binding
- handoffの状態、version、dependency

Clientが送るProject ID、repository ID、Task IDだけを認可根拠にしない。認証・認可失敗では対象の存在を識別できない固定応答を返す。

### 6.3 Device Credential authority

既存Pairing transactionが確定したRunner ID、Owner、Canonical Control Server Originを入力に、Serverが確定済み契約どおり暗号学的乱数32 bytesのDevice Credentialを発行する。絶対有効期限は発行またはrotationから30日、renewal開始は期限7日前とする。平文Credentialは登録responseで一度だけRunnerへ返し、Runnerはresponseを受けた同じ登録処理内でmacOS Keychainへ保存する。CLI表示、DB、Log、Audit、checkpointへ平文を残さない。応答消失時は平文を再表示せず、同じRunner IDを維持した再認証へ収束させる。

ServerはDevice Credential平文を保存しない。専用HMAC purposeとdigest versionを持つdigest、Runner binding、発行時刻、有効期限、失効時刻、rotation stateを永続化する。認証成功時だけ、後続のProject scope検証へ渡せる非公開のverified Runner principalを生成する。Client入力や公開factoryからprincipalを生成できないようにする。

Key materialは既存ADRどおりsystemd Credentialから注入される`HmacKeyResolver`で解決する。具体的なCredential ID、bundle形式、Key material、production実値はDeploy Gateに残し、Repositoryへ固定しない。

既存のPairing、Keychain store、Credential lifecycleを作り直さず、欠けている発行・検証・更新・失効のServer adapterと実HTTPS境界を接続する。これはRemote Cancel transportのproduction前提であり、後続課題へ先送りしない。テストでは注入したkey resolverと非表示fixtureを使い、Secret値をsnapshot、Error、Logへ記録しない。

### 6.4 Handoff claim

Claim application serviceはTransaction内で候補をlockし、次を確認してから`SENT`へ進める。

- `PENDING`、または再送条件を満たす`SENT`
- Remote Cancel target bindingが同じProject、Task、Snapshot、repositoryに属する
- Taskが`CANCELING`
- Change Reservationが保持中
- Close dependencyがない、またはDeleteの先行Closeがconfirmed `CLOSED`
- Cancel Review確定時にServerが記録したassigned RunnerがTask Assignee本人に属する
- 同時に記録したRepositoryRunnerBindingが現在も有効で、認証済みRunnerと一致する
- 現在のRunner Session／Restore Generationが認証requestと一致

Remote Cancel target bindingは既存identityに加えてassigned Runner IDとRepositoryRunnerBinding IDを不変Snapshotとして持つ。複数Runnerがある場合もclaim時に推測して選ばない。Binding失効後の自動付け替えは行わず、安全停止してOwner判断へ返す。

handoffはdispatch attempt ID、claimed Runner ID、claimed Runner Session ID、Restore Generation、claimedAt、claimExpiresAtを保存する。並行claimでは一つだけが同じoperationを取得する。期限後の再送でもoperation IDとpayload digestは維持し、新しいdispatch attempt IDを発行する。Resultは現在有効なattemptだけを受理し、旧attemptの遅延Resultで状態を進めない。

### 6.5 Result ingress

Result ingressは既存handoff repositoryのResult記録とterminal transactionを再利用する。Resultを書き込む前に、Command identity、dispatch attempt、現在のCredential、Runner、Membership、Repository binding、generation、target bindingを再確認する。

Runnerのsafe Remote observationは、Control PlaneがServer-owned Evidenceとして永続化し、そのEvidence IDとdigestをdispatcher入力へ組み立てる。EvidenceとResult state transitionは同じTransactionで確定し、Evidenceだけ、またはterminal遷移だけが残らないようにする。Client指定のEvidence IDやdigestを信頼しない。

Closeの`SUCCEEDED`はconfirmed `CLOSED` Evidenceがある場合だけDeleteをclaim可能にする。Deleteの`SUCCEEDED`はconfirmed `ABSENT` EvidenceとClose Evidenceの両方が一致する場合だけterminal transactionを実行する。

`UNKNOWN`、通知喪失、権限失効、Remote更新、後発Merge、digest不一致、stale sessionはTaskを`CANCELED`へ進めない。

### 6.6 Composition

Remote Cancel compositionはAuth domainから分離した既存moduleに保つ。現在のProcess ownerが所有するPrismaClientを再利用し、同じRunner transport composition instanceからCredential、Session、claim、Result serviceをRouteへ公開する。新しいruntime ownerや汎用transport registryは作らない。

`next start`全体のAuth production caller、systemd Credential ID、実Domainは既存のDeploy Gateに属する。この設計では未承認値を発明しない。Repository内では、注入済みproduction dependenciesからControl Server compositionを一度だけ生成するcallerと、実Routeを通すintegration testまで実装する。実VPSでの`next start`とsystemd Credential接続はDeploy Gateの受入項目として残す。

## 7. Local Runner

### 7.1 HTTPS client

初回登録では、既存Pairing clientが受け取った一度限りのDevice Credentialを既存macOS Keychain storeへ保存し、保存成功後だけ登録を利用可能として扱う。保存前に応答が失われた場合や保存が失敗した場合は、平文再取得や標準出力への表示を行わず、同じRunner IDを維持した再認証を要求する。

Runner lifetimeはKeychainからDevice Credentialを読み、既存Credential lifecycleの検査後に新しいRunner Sessionを確立してからclaim/result requestを送る。再接続ではSession IDを新しくし、旧Sessionを再利用しない。CredentialはAuthorization相当のtransient headerへだけ置き、argv、環境変数、file、log、checkpoint、Operation Journalへ保存しない。

Network timeoutは有限値をproduction compositionから注入する。timeout値をdomain defaultとして推測しない。

### 7.2 Finalizer

Remote Cancel FinalizerはAI CLIやRepository由来Commandと別のRunner-owned機能とする。

- `CLOSE_PULL_REQUEST`: GitHub CLI adapterで対象PRの現在状態を取得し、openの場合だけCloseする。既にclosedなら再実行せず照合成功とする。
- `DELETE_REMOTE_BRANCH`: Close confirmed後にだけ進み、Git adapterでRemote Branchの現在OIDを照合する。期待するTask branchであることを確認して削除する。既に存在しなければ照合成功とする。
- 対象が更新、統合、別identity、または確認不能なら`UNKNOWN`または`REJECTED`として安全停止する。

Commandが持つPR number、branch、repository IDをそのままlocal pathやGit remote URLへ変換しない。Runner Ownerが承認済みのRepository bindingからlocal repositoryとremoteを解決する。

### 7.3 Operation Journal

外部操作前に既存Operation Journalへintentを保存する。同じoperation IDと同じdigestは保存済み状態を再利用する。同じoperation IDと異なるdigestを拒否する。

外部操作後にResult送信が失われた場合、操作を無条件に再実行しない。Remote実状態をprobeし、Journalと一致するEvidenceを再構成して同じResult identityで再送する。

### 7.4 実行優先度

Remote Cancel claimとResult再送は、既存Runner lifetime内の単一loopで処理し、重いExecution枠を消費しない。Runnerが新しいTask受領を`PAUSED`にしていても、CredentialとRepository bindingが有効であれば進行中Cancelの安全な収束処理は継続できる。この追補でQueueまたはHeartbeat実装は追加しない。

## 8. Errorと回復

| 条件 | 動作 |
| --- | --- |
| Credential不在・期限切れ・失効 | claim/resultを拒否し、Runnerを`PAUSED`にする |
| Pairing応答消失・Keychain保存失敗 | Credentialを再表示せず、同じRunner IDの再認証を要求する |
| Project Membership／Permission喪失 | 存在を返さず拒否し、外部操作を開始しない |
| Repository binding失効 | claimしない。取得済みCommandも外部操作前の再確認で拒否する |
| Control Plane再起動 | DBのhandoffを次回claimで回収する |
| Runner再起動 | Operation Journalを読み、Remote probe後にResultを再送する |
| Close Result通知喪失 | Closeを無条件再実行せず、Remote probeで`CLOSED`を確認する |
| Delete Result通知喪失 | Deleteを無条件再実行せず、Remote probeで`ABSENT`を確認する |
| Result digest／identity不一致 | 状態を進めず、固定reason codeで拒否する |
| Runner恒久喪失 | Taskを自動的に別Runnerへ移さない。既存§12.5の中央終端規則を適用する |

## 9. Test方針

### 9.1 Protocol

- Command／Claim／Resultのround-trip
- 未知version、余分なfield、不正ID、旧dispatch attempt、secret-like field、action/target不一致の拒否
- Consumerが公開`runner-api` entrypointからimportできること

### 9.2 Control Plane

- Pairing登録とDevice Credential digest作成が同一Transactionで確定し、平文を永続化しないこと
- 認証成功以外の経路でverified Runner principalを生成できないこと
- claimのCredential、session、generation、Membership、binding再確認
- 並行claimで同一operationが一度だけ配送されること
- claim期限後の再送で新attemptを発行し、旧attempt Resultを拒否すること
- Close未確認ではDeleteがclaimされないこと
- Close Result commit後にDeleteが次回claim可能になること
- stale／duplicate／異digest Resultでterminalへ進まないこと
- Delete confirmed後にTask、Reservation、handoffが同じterminal transactionで収束すること
- safe observationのEvidence化とResult state transitionが同じTransactionで成功またはrollbackすること
- process compositionを再生成してもPENDING／SENTが回収されること
- Route Handlerからcomposition、DB mutationまでを通すIntegration Test

### 9.3 Runner

- Pairing responseのCredentialをKeychain保存後だけ利用可能にし、保存失敗時に表示・file保存しないこと
- Credentialから新Sessionを確立し、再接続時の旧SessionとRestore Generation不一致を拒否すること
- Operation Journalへintentを書いた後だけGitHub/Git adapterを呼ぶこと
- already closed／already absentを二重操作せず成功Evidenceへ変換すること
- Remote更新、branch identity不一致、provider error、timeoutを安全停止へ変換すること
- Result送信喪失後の再起動でRemote probeを行い、同じoperation/result identityを再送すること
- Credential、URL、local path、raw outputをResult／log／Journalへ含めないこと

### 9.4 横断Integration

実GitHubへ接続しないfixtureで、次を一つの実entry経路として確認する。

1. Control PlaneにCancel ReviewとRemote handoffを作成
2. Runner production adapterがDevice Credentialで新Sessionを確立
3. Runner production adapterがHTTPS claim
4. Mock provider/local Git fixtureでCloseを実行・照合
5. ResultをControl Plane Routeへ送信
6. 次回claimでDeleteを取得
7. Branch削除・照合Resultを送信
8. Taskが`CANCELED`、Reservationが`RELEASED`、handoffがterminalになる

Test内でownerを直接生成して内部methodを呼ぶだけの構成は受入Evidenceにしない。HTTP RouteとRunner production adapterを経由する。

## 10. RepositoryとPRの順序

実装前に、このレビュー追補を正式Follow-up `AWOP-07-12-R6`として登録する。PR #56の既存追補R1〜R5と重複させず、Protocol、Credential／Transport、Runner Finalizer、Control Plane production route、横断IntegrationにScopeを限定する。既にDONEのPairing、Keychain、Credential lifecycle、Operation Journalを再実装しない。

1. `awop-protocol`
   - Pairing／Credential bootstrapの不足契約と公開Remote Cancel transport contract／validator
   - release commitを作成
2. `awop-control-plane`
   - Protocol commitへ依存更新
   - Pairing登録に接続するCredential authority、claim/result Route、production composition
   - `awop-control-plane#56`のHeadへCommit／Push
3. `awop-runner`
   - Protocol commitを固定
   - Pairing responseのKeychain接続、HTTPS adapter、Finalizer、Journal reconciliation
   - 独立PRを作成
4. 横断Integration
   - 3リポジトリの固定commitを使い、実entry経路を確認

Protocol契約を先に固定し、Control PlaneやRunnerで同じDTOを手書きしない。Runner SourceをControl Planeへ、Control Plane SourceをRunnerへimportしない。

## 11. 対象外

- WSS実装
- Browser UI
- 実GitHub Repositoryに対するテスト操作
- Production Secret値、systemd Credential ID、VPS実値、Domain実値のRepository記録
- custom Next.js server
- 自動Merge、Force Push
- Cancelと無関係な一般Task transportの再設計
- Local worktreeの自動削除

## 12. 完了条件

- Remote Cancel Command／Resultが`@awop/protocol/runner-api`のVersion付き公開契約だけを使う。
- Control Planeの実Runner HTTP Routeからdurable handoffをclaimし、Resultを既存handoff repositoryとterminal transactionへ渡せる。
- Device Credentialで現在のRunner Sessionを確立し、再接続後の旧Sessionをclaim／Result認可へ使わない。
- Runner production adapterがCommandを受信し、Operation JournalとFinalizerを通してResultを返す。
- Pairing登録で発行したDevice CredentialがRunner KeychainとServer側digest authorityへ接続され、平文を永続化・表示しない。
- Close confirmed前にDeleteを実行せず、Delete confirmed前にTaskを`CANCELED`へしない。
- restart、reconnect、duplicate、notification lossで同じoperationを無条件に再実行しない。
- Credential、Token、local path、raw provider outputを境界外へ漏らさない。
- 横断Integration Testが実RouteとRunner production adapterを通してstartup/claim、Close、Result、Delete、terminalまで成功する。
- 各Repositoryのtypecheck、対象test、lint、buildまたはpackage import検査、`git diff --check`が成功する。
- 実VPSのsystemd Credentialと本番`next start`確認はDeploy Gateとして明示し、Repository testの成功と混同しない。
