# 受け入れシナリオ

[要件定義目次](../requirements-draft.md)

## 20. 受け入れシナリオ <!-- awop-requirement-id: REQ-12-20 -->

### AC-01 Requestの非公開と公開 <!-- awop-requirement-id: REQ-12-20-01 -->

RequesterがRequestを登録すると、CLARIFYINGとTask Contract DraftはRequesterだけに表示される。

ACTIVEなProject AdminまたはMemberはWeb ChatとLocal Runner上のAI CLIのどちらからでも自分をRequesterとするRequestを開始でき、開始した入口で質問への回答とTask Contract承認まで進められる。対象ProjectのACTIVE Membershipを持たないユーザーとViewerは両入口で作成を拒否される。

RequesterがTask Contractを承認すると承認済み内容がProject参加者へ公開され、その後に作成されたTaskもProjectへ公開される。

### AC-02 RequestからDONEまで <!-- awop-requirement-id: REQ-12-20-02 -->

RequesterがRequestを登録し、Supervisorの質問へ回答してTask Contractを承認する。

Supervisorは初期Task PlanとTask Group／Taskを自動作成する。Queue登録前で担当Taskが未成立ならRequester本人が見直しを相談できる。Taskに明示Assigneeが設定された後は、そのAssignee本人が承認済みTask Contractの範囲内で自分のTaskの計画を見直せる。計画見直し専用Roleは要求せず、Task Plan全体に他のAssigneeのTaskが含まれても他人のTaskは変更できない。操作時は対象ProjectのACTIVE Membership、本人とRequest／Taskの関係、状態・Version・競合を検査し、Viewerを拒否する。Goal、受け入れ条件、許可範囲を変える場合はRequesterが新しいTask Contract Versionを再承認する。

Task AssigneeがWebまたは認証済みAI CLIからTaskを明示的に受領し、Local Runner上で選択したCodex CLIまたはClaude CodeがWorktreeを変更する。CLIで受領した場合は同じ対話SessionがWorker結果と追加判断を受け取り、WebにもTaskの正式状態と成果が反映される。初期リリースでは両CLIについて実接続から検証済み変更の統合までの受け入れを実施する。

VerifierとEvaluatorの合格後、Local RunnerがRemoteの基準Branchへの統合を確認し、Integration Evidenceを送信する。

Control ServerがDONE条件を検査し、Baseline Mapを更新してTaskをDONEへ遷移させる。

同じDemoシナリオが3回連続で成功することを公開ベータの完了条件とする。

### AC-03 二重受領の防止 <!-- awop-requirement-id: REQ-12-20-03 -->

二人のユーザーが同じTaskを同時に受領しようとしても、一人だけがClaim、Lease、Change Reservationを取得する。

もう一人には受領できなかった理由と現在のTask Assigneeを表示する。

WebとCLIから同時に受領した場合も同じ結果とする。CLIで本人以外のTask、未割当Task、権限を失ったProjectのTaskを指定しても受領できない。RunnerがWorker結果をCLIへ通知しても、その結果だけで正式状態を進めず、Control Serverへ検証済みの結果を反映する。

CLIで受領したTaskが追加の利用者判断を必要とする場合は同じCLI Sessionに提示し、応答できない間は該当作業を待機させる。Task AssigneeはCLIから再開と手動Finalizerを明示操作でき、Webからの操作と同じ認可、検証Snapshot、操作ID、順序、Audit、安全停止を適用する。

### AC-04 仕様競合 <!-- awop-requirement-id: REQ-12-20-04 -->

既存仕様と新しい依頼が異なるときは、Supervisorが仕様変更か、別々に有効な仕様の食い違いかを先に判定する。意図が不明な場合は新しい依頼のRequesterへ質問する。仕様変更なら変更対象のTask ContractのRequesterが新Versionを承認し、影響を受けるTaskを見直す。これだけを理由に仕様競合のHuman Gateを作成しない。

別々に有効な仕様が同じフォーム要素の追加と削除を要求する場合は、後続Taskを理由付きでdisabledにする。

先行Taskの完了だけでは後続Taskを自動解除せず、Human Gateで仕様を確定する。

Human Gateには食い違う仕様、Supervisorの推奨案、根拠、影響を示し、判断待ちTaskの元の要件・仕様チケットのRequesterへ最初に割り当てる。Requesterは自分のTaskの取り下げ、保留、Task Contract内の修正を判断できる。

Requesterが判断できない場合、別のRequesterのTaskを変更する場合、またはProject全体の優先順位を決める場合はProject Adminへエスカレーションする。

### AC-05 APIの協調変更 <!-- awop-requirement-id: REQ-12-20-05 -->

同じProjectでFrontendとBackendが別Repositoryにあり、同じAPI契約を目指す場合、Conflict Reviewは依存関係またはTask Groupとして分類する。

異なるRequest／Responseを前提にする場合、CONFIRMED_CONFLICTまたはNEEDS_HUMAN_DECISIONとして扱う。

同じProjectではRepositoryが異なることだけを理由にNO_CONFLICTと判定しない。異なるProjectのTask、Repository、API契約はConflict、依存、FIFOの比較対象にしない。

### AC-06 Taskの明示担当と受領権限 <!-- awop-requirement-id: REQ-12-20-06 -->

Taskを受領可能にする前に、Project AdminまたはMemberがTaskへ明示Assigneeを設定する。Assigneeが未設定のTaskは受領できない。

受領時は、受領者と明示Assigneeの一致、対象ProjectのMembership、Role／Permission、依存関係、競合、Queue順、Runner／Repository Binding、Runnerの空き枠を再確認する。

ViewerはRequest／Taskの作成、作業計画の見直し、割当、受領、実行を拒否される。Project AdminとMemberも、対象ProjectのACTIVE Membership、本人とRequest／Taskの関係、Role／Permission、対象Projectの状態を満たさない操作を実行できない。計画見直しには独立した追加Roleを要求しない。RequesterはQueue登録前で担当Taskが未成立の自分のRequestを見直せる。Taskに明示Assigneeが設定された後はそのAssigneeが自分のTaskだけを見直せる。他人のRequest／Taskは、Project AdminであることやTask Plan全体に含まれることだけでは変更できない。

Task Groupは単一Assigneeを要求せず、子Taskごとに別のAssigneeを設定できる。同じAssigneeを設定することもできるが、子Taskの受領と資源確保は子Taskごとに行い、Group全体への暗黙の一括割当は行わない。

### AC-07 依存待ちと別Task <!-- awop-requirement-id: REQ-12-20-07 -->

Taskが依存待ちのWAITINGになると、実行プロセスを終了し、Runnerの実行枠を解放する。

Task Assignee、Task専用Worktree、Change Reservationは維持する。

他ユーザーの対応待ちである間、Task Assigneeは別の競合しないTaskを受領できる。

依存Task完了後、競合とBaselineを再確認して元のTaskを再開可能にする。

再開可能になったTaskはWAITINGのまま表示し、Task Assigneeが再開するまで新しいTaskを受領できない。

Task Assigneeが再開すると、保存済みCheckpointから新しいExecutionを作成する。

### AC-08 Runner切断 <!-- awop-requirement-id: REQ-12-20-08 -->

実行中にRunnerが切断されても、Control ServerはTaskを別Runnerへ自動移行しない。

Runnerは10秒間隔でHeartbeatとLease更新を行う。Control Serverは30秒間応答がなければRunnerをOFFLINE、TaskをWAITINGとする。

Local Runnerは60秒間Leaseを更新できなければprocess groupの停止を開始する。30秒以内にCheckpointを保存して正常停止できない場合は強制終了する。

切断前のExecutionから届いた状態更新やGit操作の報告は受け付けない。

Runner再接続後、Checkpoint、Worktree、操作履歴の安全を確認し、新しいExecutionとして再開する。完了を確認できないCommandとTestは再実行する。

再開前後でRunner IDは維持する。再接続時のSession IDとExecution IDは新しく発行する。

切断中にTaskがCancelされた場合は再開しない。Control Serverは切断前のExecutionを無効化してClaimとLeaseを解放する。未確認のGit外部操作がなければChange Reservationも解放する。Runnerは再接続時に残っているプロセスを終了してWorktreeを破棄対象にする。

Cancel済みTaskを持つRunnerの再接続後ローカル整理は、旧ExecutionのAI CLI、Test、Build、Repository由来Commandのprocess groupを終了して消滅を確認し、stale ResultとTask再開を拒否してからWorktreeを破棄対象として記録する。再接続直後に1回、失敗時は5秒固定間隔で3回、合計4 attemptまで実行する。再試行中と上限到達後は接続を維持してRunnerを`PAUSED`とし、新しいTask受領と`AVAILABLE`遷移を拒否する。上限後は`CANCEL_CLEANUP_FAILED`を記録し、Heartbeat、状態表示、手動再試行だけを許可する。全段階の完了確認後だけ`AVAILABLE`へ戻せる。画面には失敗段階、安全な理由Code、attempt数、最終試行日時、Task ID、Runner表示名だけを示し、絶対Path、Raw Log、Command出力、Secretを表示しない。操作は「再試行」と「手順を表示」に限定する。

### AC-09 Baseline Map <!-- awop-requirement-id: REQ-12-20-09 -->

既存Repositoryを登録すると、Project Adminは初期解析を開始できる。

Local RunnerはGeneric Analyzerと利用可能な追加Analyzerを実行し、Code Graph Draftを作成する。

追加Analyzerがない場合も、Directory、File、Git差分を使ったDraftを作成する。

Supervisorは関連範囲からImpact Map Draftを提案し、解析で確定できない関係を未確認またはPROPOSEDとして区別する。

解析結果はDraftとなり、Project Adminが確定するまでBaseline Mapへ反映されない。

Remoteの基準Branchへの統合後、変更部分だけを再解析してBaseline Mapを更新する。

解析対象のソースコード本文はControl Serverへ自動送信しない。

TypeScript、Next.js、PrismaのDemo Repositoryで、初期解析、Task Impact作成、競合判定、増分更新が一連で成功する。

### AC-10 Private Repository <!-- awop-requirement-id: REQ-12-20-10 -->

Private RepositoryのソースコードとGit認証情報はLocal Runnerに残る。

Control ServerはRepository識別子、Map、Commit SHA、許可範囲、構造化したArtifactを管理する。

完全なCode Diff、Raw Log、Build Artifact、AI CLIの未加工Session出力は自動送信しない。

ユーザーがCode Snippet、Diff抜粋、Log抜粋、Screenshotを選択した場合、送信前に内容を表示して確認を求める。

ユーザーが共有を確定すると、Control Serverは添付内容を保存し、共有者、対象Task、種別、日時を監査記録へ追加する。

Project合計Quotaは`1 GiB`、User確認済み添付は1件`25 MiB`、構造化Artifactは1件`1 MiB`とする。上限到達時は新規保存を拒否して自動削除せず、完了必須Artifactを保存できないTaskは完了させない。完全Diff、Raw Log、Build Artifact、AI CLIの未加工Session出力はQuotaとBackup対象から除外する。

添付本体はArtifactごとのrandom IVと認証Tagを持つAES-256-GCMで暗号化し、DBとArtifact Volumeは暗号化Storageを使う。鍵はVersionを持ち、Repository、DB、Artifact、Backupへ保存しない。Secret、鍵、IV、認証Tagその他の暗号化内部値を画面・Log・Auditへ出さない。構造化Artifact MetadataとArtifact lifecycle AuditはProject存続中に自動削除しない。

テキストから既知形式のSecret候補を検出した場合、Control Serverへ送信しない。

### AC-11 Human Gateのエスカレーション <!-- awop-requirement-id: REQ-12-20-11 -->

実行中に追加の技術範囲が必要になった場合、判断結果に依存する作業だけを停止し、Task AssigneeへHuman Gateを表示する。

Task Assigneeが判断できない場合、理由、選択肢、影響、推奨案、Evidenceを付けて適切なユーザーへエスカレーションする。

エスカレーション後も同じHuman Gateを使い、現在の承認者と履歴を更新する。

完全に停止したTaskはWorktreeとCheckpointを保持してRunnerの実行枠を解放する。

### AC-12 Map Change Approval <!-- awop-requirement-id: REQ-12-20-12 -->

Taskの実装、検証、Remoteの基準Branchへの統合後、Git差分、検証記録、Verified Impactが一致する場合はBaseline Mapを自動更新する。

一致しない場合、またはNodeの同一性、統合、分割を確定できない場合だけTask AssigneeへMap Change Approvalを表示する。

Task Assigneeが判断できない場合、RequesterまたはProject Adminへエスカレーションする。

### AC-13 Finalizer <!-- awop-requirement-id: REQ-12-20-13 -->

Project設定で自動Commit、自動Push、Draft PR作成を有効にすると、VerifierとEvaluatorの合格後にLocal Runnerが設定どおり実行する。

通常Projectの作成時は三つともOFF、Demo Projectの作成時は三つともONとし、三つの設定をProject単位で独立して保持する。通常Projectで明示的にProject設定を有効化するまで、自動Commit、自動Push、Draft PR自動作成を開始しない。

自動実行をOFFにした操作は、VerifierとEvaluatorの合格後にTask AssigneeがWebアプリケーションから実行できる。Control Serverが発行した操作IDを使い、自動実行と同じFinalizer、検証Snapshot照合、再送規則、Audit、安全停止を通す。

前の操作が未完了の場合、または検証Snapshotと対象内容が一致しない場合は、後続の手動操作を実行できない。後段だけをONにしても、前段未完了の操作を自動補完または迂回しない。

検証した変更とCommit対象が一致する場合だけ外部書き込みを行う。

正常に実行できる場合、TaskごとのHuman Gateを作成しない。

想定外の差分、認証エラー、Remote Branchの更新、競合を検出した場合、後続操作を実行せずTaskをWAITINGにする。

FinalizerはForce Pushと自動Mergeを行わない。

### AC-14 Remote基準BranchとDONE <!-- awop-requirement-id: REQ-12-20-14 -->

Draft PRを作成した時点ではTaskをREVIEWに留める。

Task AssigneeのLocal RunnerがRemoteの基準Branchへの統合を確認し、Integration EvidenceをControl Serverへ送る。

追跡中のPRから自動確認できない場合はIntegration Confirmationを表示する。Task Assigneeが別のPR番号またはCommit SHAを手動指定でき、初期リリースでは候補を自動探索しない。Runnerが対象Repository、Remote基準Branch、検証済み変更との一致、Revertの有無を照合し、指定のみまたは不一致の状態では統合済みにできない。

Control Serverは検証した変更、Commit対象、Remoteへ統合された変更の一致と、Verifier、Evaluator、Finalizer、統合、Human Gate、Baseline Mapの条件を検査し、すべて満たす場合だけTaskをDONEへ遷移させる。

Local RunnerがOfflineの場合はREVIEWに留め、再接続後に確認を再実行する。

Taskを完了させず終了する場合はCANCELEDとし、DONEへの強制変更は行わない。

### AC-15 Conflict Engineの判定境界 <!-- awop-requirement-id: REQ-12-20-15 -->

同じNodeをREADするTask同士は受領可能にする。

Conflict Engineが自動比較するのはProjectに登録済みのRepositoryだけとする。

未登録Repositoryへの依存を検出した場合は「管理対象外の依存」と表示して判定を保留し、Project AdminがRepositoryを登録するか今回の変更対象外と確認するまでImplementationを開始または再開しない。

GitHubアカウント内のRepositoryを自動探索しない。

同じNodeへ両立可能なWRITEを行うTaskはFIFOで順番待ちにする。

同じ機能、API契約、Data Modelに対して、複数Taskの受け入れ条件を同時に満たせない場合はCONFIRMED_CONFLICTとする。採用する仕様の判断が必要な場合はHuman Gateへ送る。

Requesterが判断できる要件、変更後状態、既存Taskとの関係は、Task作成前のCLARIFYINGで質問する。

Task Impact、解析範囲、その他のEvidenceを確認しても、競合判定を左右する具体的な未確認事項が残る場合、SupervisorはExplore Taskを作成し、その事項を解消するまでImplementation Taskを作成しない。

固定の解析カバレッジ率は設けず、解析範囲が狭いことだけを理由にExplore Taskを作成しない。

ClarifyingとExploreの後もTask間の意味上の関係を確定できない場合だけ、SupervisorがConflict Reviewを行う。

Human Gateで仕様を決定した後もConflict Engineを再実行し、有効なChange Reservation、FIFO、依存関係を確認する。

同じ入力に対する機械判定は同じ結果を返す。

### AC-16 Explore Taskの正常終了 <!-- awop-requirement-id: REQ-12-20-16 -->

技術範囲が不明な承認済みRequestから、Explore Taskを独立したTaskとして作成する。

Explore Workerは、指定された調査を行い、事実、仮説、未確認事項、Evidence、読み取り範囲、書き込み候補、依存関係を確認できた範囲で提出する。

Supervisorが結果を受理し、Implementation Task、追加Explore Task、Human Gate、対応不要のいずれかを次の処理として決定した場合、Explore TaskをDONEにする。

原因を完全に特定できない場合も、調査限界と未確認事項をEvidence付きで提出していれば正常終了できる。必要な調査またはEvidenceが不足する場合はDONEにしない。

Explore TaskのDONEには、Commit、Push、Remote統合、Baseline Map更新を要求しない。実装が必要な場合はImplementation Taskを別に作成する。

### AC-17 Backup復元後の旧実行拒否 <!-- awop-requirement-id: REQ-12-20-17 -->

Control ServerをBackupから復元すると、復元世代を更新し、復元前のExecution、Lease、Browser Session、Runner Session、未完了Command、Runner Device Credentialを失効させる。

復元前の復元世代を持つResult、Event、Artifact、Git操作報告を送信しても、Control Serverは受け付けない。

実行中だったTaskはWAITINGとなり、復元後の照合が完了するまで新しい実行、Commit、Push、PR作成を開始できない。

Browser利用者は再ログインする。Runner OwnerがWebから既存Runnerを再認証すると、Runner IDを維持したまま新しいRunner Device Credentialを発行できる。

DBとArtifactは同じ整合点で12時間ごとにBackupし、RPOは最大12時間とする。直近5回の成功世代を保持する。6世代目の成功後に最古の成功世代を削除し、Backup失敗時は既存の最終成功世代を削除せず異常を通知する。古いBackupを部分書換えせず、削除済みArtifactを新世代へ含めない。削除記録をBackupへ含め、復元時はArtifactを提供する前に削除記録を再適用する。復元は障害復旧時に運用者が手動実行し、本番公開前に復元Testを一度行う。個別Artifact復元、User向け復元、自動復元は追加しない。

復元後のRunner再認証または再配布は、B-06で承認した配布入口と対象環境だけを使用する。未署名、notarization未成功、checksum不一致、未対応OS／CPU、migration失敗のRunnerを復元後の実行開始や公開ベータの成功と扱わない。

### AC-18 Cancel Review <!-- awop-requirement-id: REQ-12-20-18 -->

Cancel時に、未確認のGit外部操作または検証Snapshotとの差異を検出した場合、TaskをCANCELINGに保ち、Change Reservationを維持してTask AssigneeへCancel Reviewを表示する。Executionを無効化してLeaseを解放するため、Cancel ReviewはRunnerの実行枠を消費しない。

Cancel Reviewには「変更を残す」と「キャンセルする」だけを表示する。

「変更を残す」を選ぶとCancel処理を取り消し、未統合の変更は通常のWorkflowへ戻し、統合済みの変更はRemote上の内容を再検証する。

「キャンセルする」を選ぶと、未統合のopen PRをCloseしてTask専用Remote Branchを削除する。基準Branchへ統合済みの場合はRevert用Requestを作成し、Revert統合後に元TaskをCANCELEDとする。

Remoteの状態を確認できるまで、TaskをCANCELINGに保ってChange Reservationを解放しない。Cancel ReviewからHuman Gateへの選択肢は表示しない。

Cancel ReviewのRemote確認と二択は別Workflowであり、B-03の再接続後ローカル整理にPR Close、Remote Branch削除、Revert、Worktree自動削除、Task retry、新しいCheckpoint・Test・Diff作成を含めない。

### AC-19 Supervisorの実行先 <!-- awop-requirement-id: REQ-12-20-19 -->

RequesterがRequestを作成すると、Request整理、質問、Task Contract Draft、初期Task Planの作成は、Requesterが選択した自分のLocal Runner上のSupervisorで実行される。

Web Chatから始めてもAI CLIから始めてもこの実行先は同じとする。Queue登録前でTaskが未成立の見直しはRequester本人のRunner上のSupervisorが担当する。Taskに明示Assigneeが設定された後の見直しはそのAssignee本人のRunner上のSupervisorが担当し、Control Serverは認証済みRunner本人、Project Membership、Task Contract範囲、状態・Version・競合を検査する。他人のTaskを含むTask Plan全体の変更は許可しない。

選択したRunnerが利用できない場合、Requestには待機理由と必要な操作が表示され、他ユーザーのRunnerへ承認前のRequestを自動転送しない。

別のユーザーが生成されたTaskを受領すると、そのTaskの実行、Evidence統合、再計画、実行開始後のConflict ReviewはTask AssigneeのRunner上のSupervisorが担当する。

### AC-20 メール招待 <!-- awop-requirement-id: REQ-12-20-20 -->

Project Adminが未登録ユーザーのメールアドレスとRoleを指定すると、Project名とProject内データを含まない招待メールを送信する。

招待先ユーザーが7日以内に招待URLを開き、GitHub OAuthによる登録またはログインと、10分以内のメール確認コード入力を完了すると、指定されたRoleでProjectへ参加する。

使用済み、期限切れ、取消し済み、再発行前の招待では参加できない。確認コードを再発行すると、以前の確認コードは使えない。

招待の受諾時に発行者がProject Adminでなくなっている場合は参加できない。一つの招待を別のGitHubアカウントから再利用しても、メンバーは追加されない。

### AC-21 外部送信とSecret検査 <!-- awop-requirement-id: REQ-12-20-21 -->

同じRunnerで複数のArtifactが作成されると、Secret ScannerはAI Workerの実行枠を使わず、設定された上限まで並列に検査する。

既知形式のSecretを含むArtifactまたは検査を完了できなかったArtifactはLocal Runnerへ隔離され、Control Serverへ送信されない。AI Workerは作業を継続できるが、そのArtifactを必要とする工程は完了しない。

Project単位のProvider／Adapter個別許可を要求しない。Runner Ownerがローカルで認証済みのCodex CLIまたはClaude Codeを選択し、対応Adapter、Runner／Repository Binding、Task実行権限が揃った場合だけ、Taskの実行範囲内にある必要なContextをProviderへ送信できる。未設定のCLIや権限のないTaskは起動しない。

許可していない宛先へのRepository由来Commandの外部通信は拒否する。メール配信サービスには、招待に必要なメールアドレス、URL、Token、確認コード以外のProjectデータを送信しない。

### AC-22 Human Gateの差し戻し <!-- awop-requirement-id: REQ-12-20-22 -->

承認者がHuman Gateを差し戻すと、不足している情報、必要な作業、提出するEvidence、再提出条件を記録し、判断結果に依存する作業をWAITINGに保つ。

Supervisorは、判断材料を作るExplore TaskまたはTask Contractの承認済み範囲内にあるImplementation Taskを作成できる。未承認範囲の変更やTask Contract外のTaskは、必要な承認を得るまで実行できない。

差し戻し対応Taskの完了後、SupervisorはEvidenceを添えて同じHuman Gateを同じ承認者へ再提出する。Human Gateは自動承認されず、承認者が承認、却下、再度の差し戻し、再エスカレーションのいずれかを選ぶ。

### AC-23 Project Repository所有と公平な負荷境界 <!-- awop-requirement-id: REQ-12-20-24 -->

同じCanonical Repository Identityを、基準Branch、表示名、SSH／HTTPS aliasだけを変えて複数Projectへ同時登録しようとすると、Control ServerのTransactionとDatabase一意制約により一つだけが成功する。敗者には他ProjectのID、名前、Member、Task、登録者を示さない安定した拒否理由を返す。登録済みRepositoryを別Projectへ移す場合は、実行中Task、Claim、Lease、Change Reservation、Runner Binding、未確認の外部Git操作を解消して監査可能なunregisterを先に行い、直接再割当を許可しない。

同じProject内では、Repositoryをまたぐ機能、API契約、Data Modelの依存・Conflict・FIFOを従来どおり判定する。別Canonical IdentityのForkは同じProjectまたは別Projectへ独立したRepositoryとして所属でき、同じProjectに属する場合だけRepository横断の依存・Conflict・FIFO・Change Reservationの判定対象に含める。異なるProjectのTask、Repository、Data Model、Queueは比較せず、別Projectに属するForkもProject間の比較対象にしない。

Runnable Queueと高負荷Job Queueの投入、受領、Claim、Lease、Change ReservationはProject単位とサービス全体の両方の上限を超えない。上限到達時に部分状態を残さず、安定した理由Codeと再試行可能時刻を返す。Heartbeat、Cancel、Lease失効、safe stop、Execution Result／Report受領は予約容量または分離Queueで処理され、受理済み操作を黙って捨てない。

複数Projectに高負荷Taskを投入しても、一つのProjectだけがサービス全体の候補を占有せず、Project公平な選択で各Projectの実行可能候補が進む。Project内のFIFO、依存関係、Conflict、Change Reservationは維持する。

AWOP-10-08では、サービス・Project上限、予約容量、拒否理由・再試行時刻、Fairness、安全処理の優先と部分状態なしを、合成Dataと専用Databaseの自動Testで確認する。実VPSのLoad／Soak、再起動、Memory圧迫と2 GB／4 GBの容量合否はこのTicketの受け入れ条件から外し、未確認と記録する。B-09の承認前はProductionの数値を確定しない。

### 20.1 共通の安全確認 <!-- awop-requirement-id: REQ-12-20-23 -->

- 参加していないProjectのIDを指定しても、データやその存在を推測できる情報を取得できない
- 招待による参加完了前は、招待対象のProject名とProject内データを取得できない
- Projectから外されたユーザーのBrowserとRunnerは対象Projectを操作できず、他Projectの権限には影響しない
- Project AdminがRepositoryを登録しただけでは他ユーザーのRunnerで実行できず、Runner Ownerによるローカル実行許可を必要とする
- 信頼済みにしていない第三者の未知のRepositoryではAI CLI、Test、Build、Install Scriptを実行できない
- 同じ操作IDと同じ実行内容を再送しても処理は一度だけ実行され、同じ操作IDで異なる実行内容を送ると拒否される
- Git操作後に結果通知が失われても、Remoteの状態を確認してから結果を再送し、同じ操作を繰り返さない
- 通常Projectでは三つのGit自動操作を明示設定前に開始せず、後段設定だけで前段未完了の操作を自動補完または迂回しない
- 停止前のExecutionや重複した結果通知から、Task状態やArtifactが二重に反映されない
- Control ServerまたはRunnerの再起動後、Worktree、Checkpoint、Remoteを確認してから安全に停止または再開できる
- AI CLIとTest Commandは、Task用Worktreeの外や不要な認証情報へアクセスできない
- BackupからDBとArtifactを復旧し、復旧前のRunner接続や実行結果を無条件に受け付けない
- Runner設定・CLI利用手順ページを正式な配布入口とし、Apple Silicon上のmacOS 26.x向けVersion付きZIP、固定VersionのNode.js 24 runtime、SHA-256 checksum、署名・notarization確認方法、install・手動更新・uninstall手順を一意に案内する
- 未署名、notarization未成功、checksum不一致、未対応OS／CPU、local state migration失敗のRunnerは成功扱いにせず、Production Runnerを`DISABLED`／`RELEASE_BLOCKER`に保つ
- Runnerのinstall・更新・uninstallはUser scopeに限定し、管理者権限、System-wide install、自動Updateを要求しない。失敗時は旧Version・旧stateを保持して安全停止し、Repository、通常Worktree、Git／AI CLI Credential、他Runnerの状態を削除しない
- Code SigningのPrivate Keyは運用担当のmacOS KeychainとOffline recovery copy以外へ保存せず、Repository、Control Server、配布物、Log、Audit、Summaryへ含めない
- Artifact保存がProject合計1 GiB、添付1件25 MiB、構造化Artifact1件1 MiBを超える場合は新規保存を拒否し、自動削除やTaskの強制完了を行わない
- 同じCanonical Repository Identityの登録競争、Aliasを使った越境登録、移動前の安全条件違反を拒否し、他Projectの情報を返さない
- Project・サービス全体のQueue上限で部分状態を残さず、Heartbeat、Cancel、Lease失効、safe stop、Result／Report受領を高負荷処理より先に受け付ける
- 高負荷Projectが他Projectを飢餓状態にせず、Project内のFIFO、依存、Conflict、Change Reservationを維持する
- 添付本体の削除予定、解除、成功、失敗、翌日再試行をAuditへ記録し、Project存続中のArtifact Metadataとlifecycle Auditを自動削除しない

## 2026-10-09 Phase 1

利用者の確定指示によりMap同期とFinalizer監査保存の拡充を次フェーズへ送る。今回のImplementation DONEは、Verifier・Evaluator、検証した変更とCommit／Remote変更の一致、必要なFinalizer操作、基準Branchへの統合Evidence、未解決Human Gateなしを必須とする。Map未同期だけではDONEを止めず、`baselineMapUpdated=false`と既存Map Versionを保持する。存在しない監査Event IDを返さない。DB保存エラーを503に変換する分類修正は今回の対象外。

[Phase 1引渡し](../docs/dev/task-workflow-phase1-delivery-20261009.md)を今回の範囲とし、Map同期を含む最終構成は後続Gateとして残す。
