# AWOP-09-21-C3: Runner上のSupervisorからCLI会話と計画見直しを開始する

- 状態：DONE
- 優先度：P0
- 見積もり：5人日
- 対応要件：`requirements/03-request-contract.md`（03-request-contract、04-workflow、05-local-runner、commit `9181b82`）
- 対応AC：AWOP-09-21の該当受け入れ条件
- 親：AWOP-09-21
- 依存：AWOP-09-21-C0、AWOP-09-21-C2、AWOP-09-21-C14
- 所有Repository：`awop-runner`

## 目的

Runner上のSupervisorからCLI会話と計画見直しを開始する。

## Write Scope

- `src/runtime/cli.ts`
- `src/`
- `tests/unit/`
- `tests/integration/`

## 対象

- [x] Local Runner上のAI CLI会話からRequest開始、質問回答、Contract承認、初期Task確認を続ける
- [x] 計画Roleを持つ参加者のTask Plan相談を同じSupervisorへ渡し、Control Planeの認可結果に従う
- [x] Web開始のRequestもRequester RunnerでSupervisorを実行し、入口ごとの応答を取り違えない

## 対象外

- 別ユーザーRunnerへの自動移送、Claude Code固有Adapter（C11）

## 受け入れ条件

- [x] CLIで開始した会話がCLIでチケット化まで到達し、Web開始はWebへ結果が戻る
- [x] Runner再接続・重複入力でRequest／Taskを二重作成しない
- [x] 認可拒否、オフライン、Secret候補を安全に扱う

## 検証

- [x] CLI会話とWeb起点配送のIntegration
- [x] 重複・再接続・拒否の否定系

## 実装メモ

所有Repositoryは`awop-runner`。正式Ticketの受入済み仕様を正本とし、該当Repositoryの既存PRとmainの競合状態、Group Branch／Integration targetを確認してからREADYを判定する。外部Providerへの実接続、GitHubへの送信・Pushは対象とデータを確認し、別途承認範囲を照合する。

## Coordinator Review（attempt 1）

partial Reportを回収した。CLI／Web共通Supervisor境界、C0 Result配送、重複・再接続・古いSessionの停止、Secret／絶対Path遮断、および対象Unit／Integration 11件は確認した。一方、Local Runner本番HostからSupervisor、永続Journal、会話Transportを構築・配送する配線がなく、CLI開始Requestのチケット化とWeb開始RequestのRequester Runnerへの配送・画面への返送というACを満たさない。固定Runner依存`@awop/protocol#8f19a52`にもC0 Conversation APIがなく、C0の公開契約Source checkoutでの型検査とTestは成功したが、固定依存を使う通常Typecheckは失敗している。

WorkerはCLIとWebの開始からTask化・結果返送までを本番Hostで接続し、再接続／重複操作、認可拒否、オフライン、Secret遮断のIntegrationを維持する。同時に固定依存がC0契約を解決しない差を明示し、契約を複製したりTypecheck失敗を無視したりせず、実装・検証可能な範囲と後続Protocol公開依存をReportへ分けて記録する。Source検証に使ったProtocol Group BranchのHeadは`a760826`で、C0 Conversation APIを含むが、固定Runner依存は`8f19a52`のままである。GitHubへのPush／依存取得は本Attemptの許可範囲に含めない。Ticketは`IN_PROGRESS`を維持する。

## Coordinator Review（attempt 2）

partial Reportで、本番Runner HostからSupervisor、永続Journal、会話Transportへの接続を確認した。Protocol C0 source checkout上の型検査・Testは成功したが、固定`@awop/protocol`依存にC0 APIがなく通常Typecheckが失敗する。公開・依存更新は行わず、同Ticketを継続した。

## Coordinator Review（attempt 3）

partial Reportを回収した。CLI／Web共通Supervisor、永続冪等Journal、Session stale・重複・認可拒否・offline・Secret候補の停止を含む実差分が報告され、C0 sourceを使う`typecheck`、Test compile、C3／C8-D1 focused test 23件、全Test 402件成功・2件skip、`git diff --check`が報告された。固定Protocol依存の更新はAWOP-09-21親Ticket完了後へ延期する指示に従い未変更。公開依存での通常型検査は親のDelivery Gateとして残るため、C3は`IN_PROGRESS`を維持する。

## Coordinator Review（attempt 4）

CLI／Web共通経路、stale Sessionの副作用防止、入口取り違え防止の差分PathとC3 focused 21件、C8-D1 4件、全Test 404成功・2 skip、C0 sourceによるTypecheckを確認した。Protocol公開とpackage固定はユーザー指示に従い親完了後へ留保する。Canonical RunnerのGroup Branch `coordination/awop-09-21-implementation`はC7/C8-D1時点の`9ee7421`のままで、C3の報告差分を受入Checkoutで確認できるCommitがない。WorkerにC3 Scopeの変更だけをGroup Branchへ局所Commitし、SHAと差分を報告させる。Push、PR、依存更新は行わず、C3を`IN_PROGRESS`で維持する。

## Coordinator Review（attempt 5）

Reportのpartial結果、Canonical Runner Group BranchのCommit `d2393cc16b876f0bea95a22919487238b9389446`、9つのC3 Scope Path、C3 focused 22件、C8-D1 4件、全Test 405成功・2 skip、C0 sourceによるTypecheckを確認した。永続Journal、Session切替時の安全停止、重複操作、認可拒否、offline、Secret候補の否定系も差分で確認した。

ただし通常CLI起動経路の`runRunnerShell`はConversation Hostを渡さず、`conversation --command-json`をparseしても`operations.conversation`が未設定のため`RUNNER_CLI_OPERATION_FAILED`になる。Production Hostは注入可能だが、利用者が使うCLI／Runner起動経路からCLI会話を使う接続が未確認であり、「CLI会話が開始入口からTask化まで到達する」のACは満たしていない。受け入れず`IN_PROGRESS`を維持し、既存の認証済みTransport・永続Journalを使う利用可能な実行経路へ接続し、そのCLI実経路とWeb配送が同一Supervisorへ到達するIntegrationを追加する。要件やACを弱めず、公開Protocol・依存更新はAWOP-09-21親完了後という指示を維持する。

## Coordinator Review（attempt 6）

Commit `18f9372`はCLI shellから注入されたProduction Hostを起動し、CLIとWeb配送を同一Supervisorへ結び付けるIntegration 23件を含む。C3 focused 23件、C8-D1 4件、全Test 405成功・2 skip、C0 sourceによるTypecheckが報告された。一方、標準起動からHostを構成する実装はなく、Request開始・質問回答・Contract承認・初期Task確認を行う実Supervisor／Control Plane往復もこのTestでは確認できない。Protocol公開・pin更新は親完了後、Codex／Claude Codeの具体AdapterはC11の責務として保持する。C3の境界で要求されるCLI会話・Web返送がTask化まで到達する経路と、その代表操作のIntegrationをGroup Branch上で確認できるまで受入せず、`IN_PROGRESS`を維持する。

## Coordinator Review（attempt 7）

Commit `064a8d8`はInstalled Runner ServiceへSession／Registrationを受け取るConversation Host Factoryを接続し、CLIからRequest開始・回答・Contract承認・初期Task Plan操作を送り、同一Supervisor境界でWeb開始結果も配送するIntegrationを追加した。RunnerのTypecheck、Test compile、C3 Integration 3件、全Test 405件成功・2件skip、差分CheckのReportを回収した。

ただし追加IntegrationのSupervisorとTransportはスタブであり、Task Plan payloadを受け取るところまでで実Request／Task保存は確認していない。通常のCLI入口にConcrete Factoryを構成するProvider／Control Plane接続もなく、AC「CLIでチケット化まで到達」は未確認のためC3を`IN_PROGRESS`で維持する。C11で使用するHost Factory APIのCommitは存在するが、Runner repositoryのWrite Scope overlapをToolingが検出したため、C11を並行Dispatchしない。C3を完了してRunner scopeを解放してからC11へ進む。

## Coordinator Review（attempt 8）

partial Reportを回収した。C3 IntegrationへCLI／Web別のRequest・Task Plan件数、重複入力、Control Plane拒否時の安全停止を追加し、Worker報告上はTypecheck、Test compile、C3 focused 25件、Unit全体405件・2 skipが成功した。全Integrationでは100件passだが、C6の既存macOS VM境界Test 2件が失敗したとの報告で、C3失敗ではない。

実差分はC3 Integration Testのみを確認した。`createControlPlaneConversationState()`はTest内のMapであり、Transport送信時に結果を模擬保存するため、実Control Planeへの認証済み配送・Request／Taskの永続化を証明しない。ReportもProduction Factory／Control Plane接続とProtocol pinを親Deliveryへ残している。公開ProtocolへのPush・依存更新は親AWOP-09-21完了後という指示を維持しつつ、C0契約に沿ったローカルIntegrationで本番CLI入口からControl PlaneのRequest／Task永続化まで確認する必要がある。受入せず`IN_PROGRESS`を維持する。

## Coordinator Review（attempt 9）

partial Reportを回収し、C3差分とInstalled RunnerのCompositionを確認した。今回の差分はC3 Integration Testのみで、CLI shellをProduction Hostへ通し、session-boundなfile-backed Test境界でRequest／Taskの永続化、重複抑止、再読込を確認している。認証拒否の安全停止Testもある。ReportはTypecheck、Test compile、C3 focused 4件、Unit Test、Integration 100件成功を報告するが、Integration全体では既存C6 macOS VM Test 2件が失敗している。

ただしTestの`sendResult`はControl Plane endpointではなく、Test内のFixtureへ結果を保存する。実際のInstalled Runner Compositionでは`conversationHostFactory`等を注入した場合だけHostが生成され、標準起動から認証済みControl Plane conversation transportを構成するConcrete Adapter／Factoryを確認できない。CLI ticketizationとWeb返送の本番通信ACは未達として、C3を受入せず`IN_PROGRESS`で維持する。Workerには、既存C0契約とC2 Control Plane経路を使うRunner側のConcrete Adapterを標準Installed Compositionへ接続し、標準起動からCLI・Web配送が実Control Plane境界へ届く検証を追加させる。Protocolの公開・依存固定およびGitHub接続は親Ticket完了後という指示を維持し、package.json／lockfileを変更しない。C6の既存VM失敗はC3差分と切り分けて記録する。

## Coordinator Review（attempt 10）

blocked Reportを回収した。WorkerはTypecheck、Test compile、C3／C8-D1 focused 29件、`npm test`、`git diff --check`の成功を報告したが、C3の本番受入Evidenceは追加されていない。C3の変更対象とC8-D1の既存Worktree変更は分けて保持する。

依存先C2の受入条件は、固定契約またはMock RunnerでControl Plane内の永続化を確認し、実Runner接続は親AWOP-09-21で確認すると明記している。Control Planeの`request-plan-control.ts`は`conversationSender`をoptionalとして呼び出し、Production Compositionも任意注入を転送するだけで、標準経路のConcrete Sender／認証済みC0 Conversation endpointを確認できない。これはRunner Ticket単独では実装できないControl Plane前提条件であり、C3を受入しない。`_block`で前提条件を記録し、親Ticket側でControl Planeの認証済みCommand／Result経路とSenderを用意した後に再開する。Protocol公開・依存更新やGitHub操作は行わない。

## Coordinator Follow-up（2026-09-29）

不足していたControl Plane本番経路を[AWOP-09-21-C14](./AWOP-09-21-C14-control-runner-conversation-delivery.md)として正式Ticket化した。C14の受入後にC3を再開する。C14がまだBACKLOGのため、本TicketはBLOCKEDを維持する。

## Coordinator Follow-up（C14受入後）

C14を専用`awop_test` Integration 3/3成功で受け入れた。Control Planeの認証済みConversation Claim／Result Route、永続Operation Store、Production Senderが揃い、C3を止めていた外部前提は解消した。C0／C2もDONEで、Runner Group BranchのC3既存差分とC8-D1差分は保持されている。C3をREADYへ戻し、Workerは新しいControl Plane本番経路を使うRunner側Concrete Adapter／標準Installed Compositionと、CLI開始からTask化およびWeb開始の結果返送を検証する。Protocol公開・依存pin更新はAWOP-09-21親Ticket完了後という既存方針を維持する。

## Coordinator Review（attempt 11）

partial Reportを回収した。C14の認証付きConversation Claim／Result HTTP Adapterと標準Installed Compositionへの接続、Session切替・再接続・重複・認証拒否・安全なError処理、およびCLI／Webの入口を区別する対象Testを確認した。WorkerはTypecheck、Test Compile、全Test 414成功・2 skip、`git diff --check`の成功を報告した。実Provider選択とCodex／Claude Code接続はC11、実Runtime間の最終E2Eは親AWOP-09-21のGateに残す。

今回のReportにはC8-D1由来の既存変更も含まれる。C3のRunner側差分だけをGroup Branchへ局所Commitし、SHAと通常依存での検証結果を確認するまで受入しない。Ticketは`IN_PROGRESS`を維持し、Worker-1へattempt 12を割り当てた。GitHubへのPush、Protocol公開、依存pin更新は行わない。

## Coordinator Review（attempt 12）

Runner Group BranchのCommit `93dde9f08502fc077cb4c0e59c8c3c2cc0a3fa79`を確認した。C3 Scopeの4 Pathだけで認証付きConversation HTTP Adapter、標準Installed Composition、CLI／Web配送のIntegrationと否定系を確定し、C8-D1の既存差分は未Commitのまま保持した。Worker報告では通常依存でTypecheck、Test Compile、C3対象Unit 3件／Integration 5件、全Test 414件成功・2件skip、Commit差分Checkが成功した。Runner側の会話・配送・重複防止・安全停止を受け入れる。Codex／Claude Codeの実Provider選択と実接続はC11、Runtime間の最終E2Eは親AWOP-09-21で検証する。Protocol公開・依存pin更新、GitHub Pushは本Ticketで行わない。
