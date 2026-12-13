# Local Runner

[要件定義目次](README.md)

## 通信断から再開まで

```mermaid
flowchart TB
    HB["HeartbeatとLeaseを更新"]
    MISS["Heartbeatが30秒途絶"]
    OFF["RunnerをOFFLINE<br/>TaskをWAITING"]
    LEASE["Lease更新不能が60秒継続"]
    STOP["AI CLIとCommandの停止開始"]
    CHECK["30秒以内にCheckpoint保存と正常停止"]
    FORCE["未停止のProcess Groupを強制終了"]
    RECONNECT["同じRunnerが再接続"]
    VERIFY["Checkpoint / Worktree / Git / 操作履歴を照合"]
    EXEC["新しいExecutionとして再開"]

    HB --> MISS --> OFF --> LEASE --> STOP --> CHECK
    CHECK -->|停止完了| RECONNECT
    CHECK -->|停止未完了| FORCE --> RECONNECT
    RECONNECT --> VERIFY --> EXEC
```

## 8. Local Runner <!-- awop-requirement-id: REQ-05-08 -->

### 8.1 導入

利用者はMac版アプリまたはLinux devコンテナ版CLIを自分のAWOPアカウントに登録する。同じ利用者が複数のRunnerを登録できる。WebのRunner設定ページで導入方法を選び、各環境の手順でペアリングする。

#### Mac版の配布と導入

Mac版の正式な配布入口は、`awop.app`と同一OriginにあるRunner設定・CLI利用手順ページとする。ページには現行Version、対応環境（Apple Silicon上のmacOS 26.xのみ）、SHA-256 checksum、署名・notarizationの確認方法、Version付きDMGへのDownload Link、User scopeでのinstall・手動更新・uninstall手順を掲載する。配布物は、Developer ID Applicationで署名しApple notarizationの成功を確認したRunner Host bundleと、RepositoryのNode.js engine条件を満たす固定VersionのNode.js 24 runtimeを含むVersion付きDMGとする。DMGにはAWOP Runner.appとApplicationsへの導線を含め、利用者はAppをApplicationsへドラッグして起動する。利用者にNode.jsの事前導入を要求しない。Intel Mac、macOS 25以前、Windows、LinuxはMac版の対応環境に含めない。

Code Signing証明書とPrivate Keyは運用担当が管理する。Private Keyは運用担当のmacOS KeychainとOffline recovery copy以外へ保存せず、Repository、Control Server、配布物、Log、Audit、Summaryへ含めない。配布する各Versionは、利用者が取得した配布物で署名とnotarizationを検証できる状態にする。

#### ペアリングと登録情報

Local Runnerは1台で複数のProjectとRepositoryへ接続できる。

Mac版とdevコンテナ版のどちらも、本人がWebのRunner設定でRunner名を決めてから、登録コードを発行する。新規登録では「Runner名」欄を空欄にし、「開発用Mac」「注文Web用コンテナ」などの記入例をプレースホルダーで示す。名前を自動入力せず、空欄のままでは発行しない。

登録コード (Pairing Code) の有効期限は10分とする。コードには発行した本人とRunner名を紐づけ、置き換えの場合は対象の旧Runner IDも紐づける。

Mac版のユーザーはAWOP Runner.appを開き、設定画面からServer URLとPairing Codeを指定して登録する。初回起動からUser scopeの導入と登録を進め、利用者にinstall／registerコマンドの手入力を要求しない。Runnerが起動・管理するCodexなどのAI CLIは既存の実行境界を使う。

Pairing Codeは一回の登録にだけ使用でき、使用後または期限切れ後は再利用できない。

登録時に発行するRunner Device CredentialはRunner ID、Runner Owner、Control ServerへBindingし、Mac版ではmacOS Keychain、[devコンテナ版](#89-devコンテナ内のrunner)ではコンテナ内のAWOP専用領域に保存する。

Runnerの認証情報は期限、更新、失効を管理できるようにする。Runnerを削除した場合やユーザーの権限が失われた場合は、接続中のRunnerを含めて利用を停止する。

リポジトリのローカルパスとAI CLIの認証情報はControl Serverへ送信しない。

### 8.2 自動起動と利用可否

Mac版はmacOSのログイン時にLaunchAgentとして起動する。devコンテナ版は登録済みのコンテナ起動時に起動する。

Runnerの初回導入・登録だけではTaskを受領しない。Mac版ではアプリの「実行を許可」をTask受領への同意とし、Repository実行許可とMac内の設定の永続保存が成功した後、現在の接続と実行準備を確認してAVAILABLEへ自動で変更する。Server側のRepository許可だけ、保存失敗、接続未確認の状態ではAVAILABLEにしない。

Task受領への同意が未設定、受領を許可、ユーザーが手動で一時停止、の意思を永続化し、通信断・復旧・安全確認による実効状態と区別する。再接続・ログイン・Runner再起動の直後は安全な受領停止状態から開始し、同意がありローカル設定・接続・既存安全条件を確認できた場合だけAVAILABLEへ戻す。手動の一時停止は再接続やRepository追加で解除しない。

Runner OwnerはWebの自分の名前→「Runner」から「一時停止」と「再開」を操作できる。一時停止は新しいTask受領を止め、実行中Taskを自動で取消しない。再開は受領を許可する意思の変更であり、接続・設定・安全条件の確認が完了するまで利用可能と表示しない。未登録・設定未完了・失効したRunnerを再開だけで実行可能にしない。

Cancel済みTaskのローカル整理中または整理失敗後も、ユーザーが手動で全段階の完了を確認するまでPAUSEDを維持し、新しいTaskの受領とAVAILABLEへの変更を拒否する。

ブラウザを開いたことをRunner起動条件にはしない。

#### Mac版のインストールと削除

installはUser scopeに限定し、管理者権限やSystem-wide installを要求しない。利用者は配布物のchecksum、署名、notarizationを確認してから、AWOP所有のVersion付きDirectoryへ展開し、current Versionを原子的に切り替え、User LaunchAgentとPairingをAppの導入・登録操作から設定する。未登録では可視の設定画面を表示し、常駐プロセスの再起動ループを作らない。

[本人が開始した更新](#88-mac版runnerアプリの更新)では同じRunner設定・CLI利用手順ページから新Versionを取得し、検証後にRunnerを停止してVersion付きDirectoryへ展開し、local state migration、current Versionの切替、安全な受領停止状態での再起動を行う。保存された受領の意思と設定・接続・安全条件を照合してから利用可否を確定する。失敗時は旧Versionと旧stateを保持して安全停止し、自動Updateや無確認の上書きを行わない。

uninstallは対象Runnerを停止し、User LaunchAgent、AWOP配布物、AWOP所有のlocal state、対象Runner Device Credentialを対象確認して削除する。利用者のRepository、通常Worktree、Git／AI CLI Credential、他Runnerの状態は削除しない。登録済みRunnerのuninstallは、そのDevice CredentialでServer側の自己登録解除を確認してからMac内を削除する。解除により当該Runnerの全Project／Repository連携・Credential・Sessionを失効し、履歴は保持する。解除確認に失敗した場合は停止状態でApp・認証情報・登録stateを保持し、同じ画面から再試行できるようにする。Webでの追加の登録削除は要求しない。応答紛失後も解除完了を安全に確認できるようにし、失効Credentialを通常認証へ再利用しない。

### 8.3 実行枠

Worker上限は各ユーザーのRunnerごとに管理する。

Project全体で共有するWorker上限は設けない。

Project Adminは他ユーザーのPC上限を上書きしない。

Runner Ownerは、将来、全体の同時実行数とWorker種別ごとの上限を設定できる。

1台のRunnerにつき重いExecutionは同時に1件までとする。Mac版でTaskを実行中でも、本人のdevコンテナ版で、依存や競合のない別のTaskを受領できる。手動の[改善解析](./15-improvement-proposals.md#232-手動の改善解析)は選択したRunnerの実行枠が空くまで待つ。

Heartbeat送信やArtifact転送などの軽量処理は別枠で動作できる。

Secret Scannerも軽量処理として同じLocal Runner内の専用Queueで動かし、AI Worker上限とTaskの実行枠には含めない。

Secret検査はRunnerごとに2件の並列実行を初期値とし、Runner Ownerが1件から4件まで変更できる。異なる送信データは並列に検査し、同じ送信データの検査、伏字、送信は順番に処理する。

Control Serverは、Projectごとおよびサービス全体のRunnable Queueと高負荷Job Queueに上限を設ける。上限到達時は受領または投入をTransaction内で拒否し、部分的なQueue／Claim／Lease／Reservationを残さず、安定した理由Codeと再試行可能時刻を返す。Heartbeat、Cancel、Lease失効、safe stop、Execution Result／Report受領は新しいTask、解析、Map、Artifact処理より先に処理できる予約容量または分離Queueを持ち、受理済み操作を暗黙に破棄しない。

### 8.4 オフラインと再開

Local Runnerは10秒間隔でHeartbeatを送信し、実行中はLeaseを更新する。

Control Serverは最後のHeartbeatから30秒間応答がないRunnerをOFFLINEと表示し、実行中TaskをWAITINGにする。ClaimとChange Reservationは維持し、Executionを別Runnerへ移さない。

Local Runnerは60秒間Leaseを更新できない場合、AI CLIとRepository由来Commandの停止を開始する。停止開始後30秒以内にCheckpoint保存と正常停止を試み、完了しないprocess groupは強制終了する。

未保存の差分やローカル処理の状態を確認できないためである。

Cancel済みTaskを持つRunnerが再接続した場合は、通常の再開処理より先にローカル整理を行う。旧ExecutionのAI CLI、Test、Build、Repository由来Commandのprocess groupを終了して消滅を確認し、stale Resultの受領とTaskの再開を拒否し、Task用Worktreeを破棄対象として記録する。

ローカル整理は再接続直後に1回実行し、失敗時は5秒固定間隔で3回再試行する。合計4 attemptとする。再試行中と上限到達後はRunner接続を維持してAvailabilityをPAUSEDにし、新しいTask受領とAVAILABLE遷移を拒否する。上限後の理由Codeは`CANCEL_CLEANUP_FAILED`とする。上限後もHeartbeat、状態表示、手動再試行を許可し、Ownerが原因を解消して手動再試行し、全段階の完了確認後だけAVAILABLEへ戻せる。

Cancel後のローカル整理では、Worktreeの自動削除、PR Close、Remote Branch削除、Revert、Task retry、新しいCheckpoint・Test・Diff作成を行わない。

通信断時のCheckpointはLocal Runnerへ保存し、次の情報を持つ。

- Task、Execution、停止時の内部工程
- Task Contractと使用したEvidenceの参照
- 基準Commit、Branch、Worktree、Gitの状態
- 完了したCommandとTest結果、未完了または結果未確認のCommand
- 最後に保存した作業概要、判断、次に行う予定
- 未確認のGit外部操作

Checkpointは、保存前のAI内部状態、実行途中のCommand位置、未記録のTerminal出力を復元しない。

Cancel済みTaskでないRunnerが再接続した後は、同じRunner上のCheckpoint、Worktree、操作履歴を照合し、新しいExecutionとして再開する。正常停止できなかった場合は、最後に保存済みのCheckpointと現在のWorktreeから状態を再構成し、完了を確認できないCommandとTestを再実行する。Cancel済みTaskにはこの再開処理を適用しない。

再開には同じ登録済みRunnerを使う。Runner IDは維持する。接続Session IDは再起動または再接続時に新しく発行し、停止前と一致する必要はない。

AI CLIがSession再開に対応する場合も補助情報としてだけ利用し、再開の正しさをAI CLIのSessionに依存させない。

再接続時に、停止前の処理とWorktreeが安全な状態であることを確認するまで、同じ変更範囲の処理を再開しない。Cancel済みTaskは、ローカル整理の全段階が完了するまで再開しない。

明示的な引き継ぎを行う場合、差分とEvidenceを保存し、引き継ぎ先のMembership、Role／Permission、Repositoryアクセスを検証する。

### 8.5 画面上のRunner表示

通常画面ではPCのホスト名を表示しない。

Runnerの主体としてアプリケーションのユーザー名またはGitHubアカウント名を表示する。

一人のユーザーが複数Runnerを登録した場合、本人が設定したRunner名を補助表示する。

Runner名は本人の登録中のRunner間で一意とする。Mac版とdevコンテナ版を通じて、オフラインや受領停止中のRunnerも含める。別の利用者は同じ名前を使える。登録が失効した名前は再利用できる。

登録後は本人がWebのRunner設定から名前を変更できる。名前の変更に再登録は不要で、Runner ID、権限、実行中のTask、実行履歴は変わらない。

### 8.6 Runner CredentialとMessage認可

Runner通信にはHTTPSまたはWSSを使う。

Control ServerはRunnerからの指示や結果を受け取るたびに、ユーザー、Project、Repository、Task、Executionの対応と最新の権限を確認する。

切断前のExecutionや、すでに失効したRunnerから届いた更新は反映しない。同じ指示や結果が再送されても、処理を重複させない。

### 8.7 Local Runnerの実行境界

Project AdminはProjectで使用するRepositoryと基準Branchを登録する。Runner Ownerは自分のPC上のRepository Pathを選び、そのRepositoryでの実行を明示的に許可する。両方が完了したRepositoryだけを実行対象にする。

Project Adminは、他ユーザーのPC上でRepositoryの実行を一方的に許可できない。Public RepositoryとPrivate Repositoryのどちらも登録できる。

Taskの実行に使うAI CLIとRepository由来CommandはTask単位で実行し、Task取消しやTimeout時に停止できるようにする。[依頼作成](./03-request-contract.md#61-request作成)、[候補の照会](./06-task-assignment.md#95-次に着手するチケットの提案)、[改善解析](./15-improvement-proposals.md#232-手動の改善解析)、[AWOP本体の改善の確認方法の提案](./16-awop-feedback.md#245-採用と検証)では、それぞれの操作権限と入力範囲を確認する。これらの操作にTaskの受領は必要ない。

Task AssigneeがAI CLIから受領したTaskでは、RunnerがWorkerの実行と結果通知を管理し、受領した対話Sessionを利用者向けCoordinatorとして維持する。Workerが追加判断を要する場合は結果をそのCLIへ返し、Runnerが利用者の許可を代行しない。CLI Sessionが切断された場合は判断待ちの作業を停止し、Control Serverへ安全な待機理由を通知する。Runnerは正式Task状態をCLI Sessionだけに保持しない。

コード変更はTask用Worktreeに限定する。Git認証を使うCommit、Push、PR操作は、AI CLIから分離したRunner機能として実行する。

AI CLIにはAI Providerの認証情報と、Runner OwnerがTask実行用に許可した環境変数だけを渡す。Git認証情報、他Repositoryの認証情報、他RepositoryのPathは渡さない。

Testに必要な環境変数とPC資源の上限はRunner Ownerが設定する。Project Adminはこれらの設定を上書きできない。

Repository由来Commandの外部通信は既定で無効にする。Runner OwnerはRepositoryごとに宛先と用途を指定して許可できる。AI CLIによるProvider通信はRepository由来Commandの通信許可と混同せず、Runner OwnerがLocal Runnerに設定した認証済みCLIから行う。Project単位のProvider／Adapter許可は要求しない。

localhost、LAN、link-local addressへの接続も、Runner Ownerが明示的に許可した場合だけ認める。

必要な実行制限を適用できないRunnerでは、Implementation TaskとRepository由来Commandの受領をdisabledにし、設定手順を表示する。

Mac版で未署名、notarization未成功、checksum不一致、未対応OS／CPU、local state migration失敗の配布物またはRunnerは成功扱いにせず、Production Runnerを`DISABLED`／`RELEASE_BLOCKER`に保つ。PKG Installer、Homebrew、GitHub Releases、自動Update、差分Update、System-wide daemon、root実行は対象外とする。

Mac版とdevコンテナ版は、自分またはチームが管理し、Runner Ownerが内容を信頼したRepositoryを対象にする。第三者の未知のRepositoryを安全に実行する機能は扱わない。

### 8.8 Mac版Runnerアプリの更新

MacのRunnerが新版を検出すると、macOSの通知で利用者に知らせる。通知を押すとAWOP Runnerアプリが開き、「更新する」ボタンが表示される。利用者が通知を閉じた場合やmacOSの通知を無効にしている場合も、Runnerアプリを自分で開いて更新できる。

通知を押してアプリを開いただけでは、現在の版で動作を続ける。「更新する」を押した時点でこのMacのRunnerがTaskを実行中の場合は、「作業が終わってから更新してください」と表示する。作業は中断せず、更新を予約しない。新しいTaskの受領設定も変更しない。

実行中の処理が終わった後、利用者がもう一度「更新する」を押すと、アプリはRunnerの状態を再確認する。最初から実行中の処理がなければ、初回の操作で更新を開始する。アプリは[配布物を検証](./10-deployment-and-quality.md#187-配布物の検証とログアウト)し、安全にRunnerを停止できることを確認してから、このMacの登録情報を引き継いで新版に切り替える。

更新後は受領を停止した状態で起動し、本人の設定と接続・実行準備を確認する。手動で一時停止していた場合は、その設定を維持する。更新に失敗した場合は、旧版と更新前の状態を保持して安全に停止し、利用者に失敗したことを知らせる。[既存の更新・再起動手順](./05-local-runner.md#82-自動起動と利用可否)

### 8.9 devコンテナ内のRunner

Linux devコンテナ版RunnerはCLIのみを配布し、ARM64版とAMD64版の両方を作成する。今回の動作テストはApple Silicon Mac上のARM64版に限り、AMD64版は未検証と明記する。開発者はコンテナ内のターミナルから導入、ペアリング、対象リポジトリの実行許可、更新、アンインストールを行える。

Runner CLIでは、登録、リポジトリの実行許可、状態確認、更新、アンインストールに、目的を表す短いコマンド名を使う。ヘルプには用途ごとの入力例を日本語で表示する。初めて使う開発者がヘルプから登録手順を見つけ、登録後は次に何をすればTaskを受領できるか分かるようにする。状態確認では、受領できない理由と次に取れる操作を示す。

Macを使う開発者は、ホストにAWOP Runnerアプリをインストールせずに、プロジェクトのLinux devコンテナ内にRunnerを導入し、自分のアカウントに登録できる。本人のTask受領、Runnerによる実行、Control Serverへの結果返送までをコンテナ内で行える。第2リリースで対応環境として表示するのは、Apple Silicon Mac上のLinux devコンテナ（ARM64）に限る。Windows上のdevコンテナは、Macでの検証結果をもとに検証の範囲と時期を決め、実機で確認してから対応環境に加える。Windowsに直接インストールするRunnerアプリは、将来のリリースでの配信を目指す。[Runnerの登録と実行条件](./05-local-runner.md)・[Runnerの対応環境](./13-decisions.md#b-06-承認済み決定)

個人利用では、開発者はWebのRunner設定ページで導入手順を開き、Runner名を入力して登録コードを発行する。起動中の自分のdevコンテナのターミナルでRunnerをインストールし、接続先と登録コードを入力してペアリングする。チームのリポジトリや共有のコンテナ設定を変更する必要はない。この方法で導入したコンテナを作り直した場合は、Runnerを再インストールし、新しいRunnerとしてペアリングする。[初回登録の手順](./05-local-runner.md#81-導入)

チームで利用する場合は、Runner本体をビルド時に組み込む設定をプロジェクトで共有できる。各開発者は、その設定から作った自分のコンテナを自分のAWOPアカウントとペアリングする。同じ設定を使った開発者のRunnerは、所有者ごとに個別に登録される。

どちらの導入方法でも、ペアリング直後はTaskの受領を停止している。本人がコンテナ内の対象リポジトリを選んで実行を許可し、設定の保存と接続・実行準備の確認が済むと、そのRunnerでTaskを受領できる。以降はWebの「Runner」から新しいTaskの受領を一時停止・再開できる。[受領への同意と一時停止](./05-local-runner.md#82-自動起動と利用可否)・[リポジトリごとの実行許可](./05-local-runner.md#87-local-runnerの実行境界)

#### 起動と再接続

個人で導入した場合もチームで組み込んだ場合も、登録済みのdevコンテナを起動すると、Runnerが自動で起動して同じRunner IDでControl Serverに再接続する。開発者は起動のたびにコマンドを入力したり、ペアリングし直したりする必要がない。

Runnerの起動だけで新しいTaskを受領したり、重い解析を始めたりしない。本人が新しいTaskの受領を一時停止していた場合、再接続後も一時停止を維持する。新しいTaskは、通常の受領条件を満たし、本人がWebかAI CLIで受領したときに開始する。[起動時の制約](./10-deployment-and-quality.md#185-pc負荷とai利用量)・[Taskの手動受領](./06-task-assignment.md#91-手動受領)

#### 作り直しと更新

一つのdevコンテナで使用するRunnerは一つとする。コンテナを作り直す場合、本人がWebのRunner一覧で旧Runnerの「置き換え」を選ぶ。Runner名には旧Runner名が入っており、そのままでも、変更しても登録コードを発行できる。新しいコンテナのRunner CLIでは接続先と登録コードだけを入力する。別のコンテナを増やす場合は「新規登録」を使う。

Control Serverは登録時に旧Runnerが本人の有効な登録であることと、指定した名前が本人のほかの登録と重複しないことを再確認する。置き換え対象の旧Runnerと同じ名前は使える。新しいRunner IDでの登録と指定した旧登録の失効を同時に確定する。登録コードを発行しただけでは旧登録を変更せず、登録に失敗しても旧登録と名前を維持する。

旧Runnerは一覧と実行候補から外す。旧Runnerの認証情報と接続セッションを失効させ、すべてのProject・リポジトリとの連携を解除する。過去の実行履歴は残す。新しいRunnerでは本人がリポジトリの実行を改めて許可する。別のコンテナを追加しただけで、既存のRunnerの登録を削除しない。

| 開発者の操作 | 期待する動作 |
| --- | --- |
| 登録済みのコンテナを停止し、同じコンテナを起動する | Runnerが自動で再接続する。中断したTaskは、再開条件と停止時の作業状態を照合してから再開する。 |
| 同じPC、同じプロジェクトでコンテナを作り直す | 新しいRunner IDでのペアリングと旧登録の削除が一度に完了する。旧Runnerで中断したTaskを新しいRunnerへ自動で移さない。 |
| 開発者が起動中のdevコンテナのターミナルで更新コマンドを実行する | そのコンテナのRunnerを同じ登録のまま新版に切り替える。更新後も本人が設定したリポジトリの実行許可と受領の一時停止設定を引き継ぐ。 |

同じRunnerで中断したTaskを再開するときは、[Runner切断時の受け入れシナリオ](./12-acceptance-scenarios.md#ac-08-runner切断)に従う。旧Runnerが復帰できない場合は、[恒久的にRunnerを失った場合の手順](./07-conflict-and-gates.md#125-cancelclaim解放恒久runner喪失)に従う。登録の置き換えだけでTaskを中止・完了にしない。

#### アンインストール

開発者はコンテナを残したまま、その中で一つのコマンドを実行して、AWOP側の登録解除とRunnerのアンインストールをまとめて行える。個人で導入した場合も、チームの設定で組み込んだ場合も、対象は操作中のコンテナのRunnerに限る。

対象のRunnerを停止し、AWOP側でそのRunnerの全Project・リポジトリとの連携と認証情報・接続セッションが失効したことを確認してから、コンテナ内のRunner本体、自動起動設定、Runner専用の設定と認証情報を削除する。登録解除を確認できない間は、Runnerを停止したまま再試行に必要な情報を保持し、同じコマンドでやり直せるようにする。[登録解除の確認と再試行](./05-local-runner.md#82-自動起動と利用可否)

AWOPの実行履歴、チームの共有設定、利用者のリポジトリと作業ツリー、GitやAI CLIの認証情報、ほかのRunnerは残す。アンインストール後に同じコンテナを起動してもRunnerは起動しない。

#### 実行制限と登録情報の保護

Mac版とdevコンテナ版は、通常の起動手順で受領したTaskに、工程ごとの読み書きの範囲と通信の許可を適用する。たとえば、AI CLIが認証済みのAI Providerと通信できても、リポジトリのテストコマンドに同じ通信許可は与えない。テストコマンドが外部に接続できるのは、Runner所有者がそのリポジトリについて許可した宛先と用途に限る。[Runnerの実行境界](./05-local-runner.md#87-local-runnerの実行境界)

devコンテナ版のRunnerは、登録時に発行される認証情報をコンテナ内のAWOP専用の場所に保存する。同じコンテナを再起動しても登録を維持し、コンテナを作り直すと失われる。Task中のAI CLIやリポジトリのコマンドからは、この認証情報を読めないようにする。これを含む実行制限を適用できないコンテナでは、実装Taskとリポジトリ由来のコマンドを受領せず、設定手順を表示する。[登録時の認証情報](./05-local-runner.md#81-導入)・[Runnerの実行境界](./05-local-runner.md#87-local-runnerの実行境界)

[配布物の検証](./10-deployment-and-quality.md#187-配布物の検証とログアウト)・[受領時の実行先](./06-task-assignment.md#96-実行先の選択)
