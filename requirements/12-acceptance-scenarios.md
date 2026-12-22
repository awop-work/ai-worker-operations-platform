# 受け入れシナリオ

[要件定義目次](README.md)

## 20. 受け入れシナリオ <!-- awop-requirement-id: REQ-12-20 -->

### AC-01 Requestの非公開と公開 <!-- awop-requirement-id: REQ-12-20-01 -->

RequesterがRequestを登録すると、CLARIFYINGとTask Contract DraftはRequesterだけに表示される。

ACTIVEなProject AdminまたはMemberはWeb ChatとLocal Runner上のAI CLIのどちらからでも自分をRequesterとするRequestを開始でき、開始した入口で質問への回答とTask Contract承認まで進められる。対象ProjectのACTIVE Membershipを持たないユーザーとViewerは両入口で作成を拒否される。

RequesterがTask Contractを承認すると承認済み内容がProject参加者へ公開され、その後に作成されたTaskもProjectへ公開される。

### AC-02 RequestからDONEまで <!-- awop-requirement-id: REQ-12-20-02 -->

RequesterがRequestを登録し、Supervisorの質問へ回答してTask Contractを承認する。

Supervisorが初期計画を提案し、Control Serverが検証してTask Group／Taskを作成する。Queue登録前で担当Taskが未成立ならRequester本人が見直しを相談できる。Taskに明示Assigneeが設定された後は、そのAssignee本人が承認済みTask Contractの範囲内で自分のTaskの計画を見直せる。計画見直し専用Roleは要求せず、Task Plan全体に他のAssigneeのTaskが含まれても他人のTaskは変更できない。操作時は対象ProjectのACTIVE Membership、本人とRequest／Taskの関係、状態・Version・競合を検査し、Viewerを拒否する。Goal、受け入れ条件、許可範囲を変える場合はRequesterが新しいTask Contract Versionを再承認する。

Task AssigneeがWebまたは認証済みAI CLIからTaskを明示的に受領し、Local Runner上で選択したCodex CLIまたはClaude CodeがWorktreeを変更する。CLIで受領した場合は同じ対話SessionがWorker結果と追加判断を受け取り、WebにもTaskの正式状態と成果が反映される。両CLIについて実接続から検証済み変更の統合までの受け入れを実施する。

VerifierとEvaluatorの合格後、Local Runnerが今回のPRの提出先への統合を確認し、Integration Evidenceを送信する。

Control ServerがDONE条件を検査し、TaskをDONEへ遷移させる。マップの更新中や更新失敗でも完了が妨げられない。

### AC-03 二重受領の防止 <!-- awop-requirement-id: REQ-12-20-03 -->

二人のユーザーが同じTaskを同時に受領しようとしても、一人だけがClaim、Lease、Change Reservationを取得する。

もう一人には受領できなかった理由と現在のTask Assigneeを表示する。

WebとCLIから同時に受領した場合も同じ結果とする。CLIで他人の担当Task、権限を失ったProjectのTaskを指定しても受領できない。未割当Taskは、対象と本人の受領意思が明確なときだけ自己割当と受領を同時に確定する。RunnerがWorker結果をCLIへ通知しても、その結果だけで正式状態を進めず、Control Serverへ検証済みの結果を反映する。

Local Runner上のAI CLIで受領したTaskに本人の判断が必要になった場合、同じ対話Sessionで判断が必要な内容を確認できる。必要な回答や承認が得られるまで、それに依存する作業は進まない。担当者が受領時の対話を終えても、[Webで修正を指示できる](#ac-26-自動修正と担当者の再指示)。

担当者は受領時の対話から再開と手動Finalizerを明示操作できる。Webと同じ認可、検証Snapshot、操作ID、順序、Audit、安全停止を適用する。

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

本人の担当Taskと、本人がその場で引き受ける未割当Taskを受領できる。受領条件を満たさない場合に担当変更だけが残らない。

Webで他人への割当と解除を行い、担当者変更APIだけが呼ばれ、Runner IDの送信も実行開始もないことを確認する。未割当から引き受ける場合と、既に本人が担当している場合は、どちらも受領専用APIを一回呼ぶ。受領できなければ前者は未割当、後者は本人の担当のままとする。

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

Repositoryと基準Branchの登録時に初期解析を予約し、必要な権限とRunnerの実行条件がそろったときに一度だけ開始する。

Local RunnerはGeneric Analyzerと利用可能な追加Analyzerを実行し、Code Graph Draftを作成する。

追加Analyzerがない場合も、Directory、File、Git差分を使ったDraftを作成する。

Supervisorは関連範囲からImpact Map Draftを提案し、解析で確定できない関係を未確認またはPROPOSEDとして区別する。

解析結果はDraftとなり、Project Adminが確定するまでBaseline Mapへ反映されない。

リモートの基準Branchへの統合後、変更箇所と依存を確認した周辺だけを再解析し、AC-12の条件で反映する。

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

実行中に契約内で追加の技術範囲が必要になった場合、判断結果に依存する作業だけを停止し、Task AssigneeへHuman Gateを表示する。

Task Assigneeが判断できない場合、理由、選択肢、影響、推奨案、Evidenceを付けて適切なユーザーへエスカレーションする。

エスカレーション後も同じHuman Gateを使い、現在の承認者と履歴を更新する。

完全に停止したTaskはWorktreeとCheckpointを保持してRunnerの実行枠を解放する。

### AC-12 構成マップの増分更新 <!-- awop-requirement-id: REQ-12-20-12 -->

Taskの実装、検証、Remoteの基準Branchへの統合後、Git差分、検証記録、Verified Impactが一致する場合はBaseline Mapを自動更新する。

対応を確定できない場合は確定版を維持し、担当者への承認依頼や未反映の変更を追うための別記録は作らない。Taskの検証と統合の根拠は保持する。

| 統合後の状況 | 確認する動作 |
| --- | --- |
| ファイル名だけが変わり、Git差分・検証記録・確認済みの影響範囲が一致する | 自動更新後も、以前のTaskから同じノードIDで改名後のファイルを参照できる。 |
| 検証記録が別のパスを指している、または分割・統合で元の役割を引き継ぐノードを判別できない | 現行マップを維持し、マップ変更の承認依頼を作らない。この不一致がマップの対応付けに限られ、実装の完了条件がそろっていればTaskは完了する。 |
| 後続のTaskが同じファイルを変更し、統合後の再解析で対応を確認できた | その時点の構成を反映する。過去のチケットと変更箇所の対応は補わない。 |
| 管理者が手動で下書きを確定した後、古い版を使った自動更新の結果が届く | 確定済みのマップを古い結果で上書きしない。最新の版と変更履歴に基づいて影響を再評価する。 |

### AC-13 Finalizer <!-- awop-requirement-id: REQ-12-20-13 -->

Project設定で自動Commit、自動Push、Draft PR作成を有効にすると、VerifierとEvaluatorの合格後にLocal Runnerが設定どおり実行する。

通常Projectの作成時は三つともOFF、Demo Projectの作成時は三つともONとし、三つの設定をProject単位で独立して保持する。通常Projectで明示的にProject設定を有効化するまで、自動Commit、自動Push、Draft PR自動作成を開始しない。

自動実行をOFFにした操作は、VerifierとEvaluatorの合格後にTask AssigneeがWebまたは受領時の対話Sessionから実行できる。Control Serverが発行した操作IDを使い、自動実行と同じFinalizer、検証Snapshot照合、再送規則、Audit、安全停止を通す。

前の操作が未完了の場合、または検証Snapshotと対象内容が一致しない場合は、後続の手動操作を実行できない。後段だけをONにしても、前段未完了の操作を自動補完または迂回しない。

検証した変更とCommit対象が一致する場合だけ外部書き込みを行う。

[合格した検査結果の再利用](./04-workflow.md#合格した検査結果の再利用)は、同じ実行で独立した検査AとBを行い、Aが合格し、Bが不合格になった後の再検証で確かめる。

| 修正後の状況 | 検査の実行記録と最終処理で確認すること |
| --- | --- |
| 影響範囲の版や検査Aの入力・環境は変わらず、修正は検査Bだけに影響する | Aの実行は通算1回、Bは2回。必須の結合試験は2回行う。今回の記録からAの元の合格と再利用理由をたどれ、全条件を評価し直した新しい検証記録だけで先へ進める。 |
| 共通の依存先が変わる、または影響先を特定できない | AとBをともに再実行する。契約版、影響範囲の版、実行環境、実行IDのいずれかを変えた場合も同様とする。 |
| 提出先を `develop` から `main` に変え、再び `develop` に戻す | 選択の版が進んでいるため、そのリポジトリの変更前の結果を使わない。 |
| Aの根拠が失効し、再実行もできない | 以前の合格や別のTaskの結果では補えない。手動・自動ともCommitに進まない。 |

正常に実行できる場合、TaskごとのHuman Gateを作成しない。

想定外の差分、認証エラー、Remote Branchの更新、競合を検出した場合、後続操作を実行せずTaskをWAITINGにする。

FinalizerはForce Pushと自動Mergeを行わない。

<a id="ac-14-remote基準branchとdone"></a>

### AC-14 PRの提出先とDONE <!-- awop-requirement-id: REQ-12-20-14 -->

担当者が受領時にリポジトリごとに提出先を選び、PR作成前に選び直せる。初期値は登録済みの基準ブランチ。作業ブランチ自身、削除されたブランチ、本人の権限を確認できない提出先には手動・自動とも作成せず、別の提出先に切り替えない。

提出先を変更した場合は差分、承認範囲、競合、検証と評価を再確認する。変更前の検証結果、別の提出先のPRや統合記録では完了しない。基準が `main`、提出先が `develop` の場合は、検証済みの変更が `develop` に取り込まれ、ほかの完了条件も満たせばDONEになる。`main` とその構成マップは変更しない。

Draft PRを作成した時点ではTaskをREVIEWに留める。

Task AssigneeのLocal Runnerが今回のPRの提出先への統合を確認し、Integration EvidenceをControl Serverへ送る。

追跡中のPRから自動確認できない場合はIntegration Confirmationを表示する。Task Assigneeが別のPR番号またはCommit SHAを手動指定でき、候補を自動探索しない。Runnerが対象Repository、同じ提出先、検証済み変更との一致、Revertの有無を照合し、指定のみまたは不一致の状態では統合済みにできない。

Control Serverは検証した変更、Commit対象、Remoteへ統合された変更の一致、VerifierとEvaluatorの合格、必要なFinalizer操作と統合確認の完了、未解決のHuman Gateがないことを確認してDONEにする。構成マップの更新は待たない。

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

競合判定を左右する技術上の不明点があれば、実装と調査の両チケットを作る。調査結果が反映されるまで実装は受領できない。確定マップの版が変われば最新の版で判定する。統合済みで完了したTaskの変更記録を、マップ未反映だけを理由に競合として残さない。

固定の解析カバレッジ率は設けず、解析範囲が狭いことだけを理由にExplore Taskを作成しない。

ClarifyingとExploreの後もTask間の意味上の関係を確定できない場合だけ、SupervisorがConflict Reviewを行う。

Human Gateで仕様を決定した後もConflict Engineを再実行し、有効なChange Reservation、FIFO、依存関係を確認する。

同じ入力に対する機械判定は同じ結果を返す。

### AC-16 Explore Taskの正常終了 <!-- awop-requirement-id: REQ-12-20-16 -->

承認済みの範囲で技術調査が必要な場合、同じ計画から別々のIDを持つ調査チケットと実装チケットを作成して相互に紐づける。依頼者のRunnerで対象を読めない場合は両方を依頼者に割り当てる。接続と権限を確認するまで調査を受領できない。

Explore Workerは、指定された調査を行い、事実、仮説、未確認事項、Evidence、読み取り範囲、書き込み候補、依存関係を確認できた範囲で提出する。

Supervisorが結果を受理し、Implementation Task、追加Explore Task、Human Gate、対応不要のいずれかを次の処理として決定した場合、Explore TaskをDONEにする。

原因を完全に特定できない場合も、調査限界と未確認事項をEvidence付きで提出していれば正常終了できる。必要な調査またはEvidenceが不足する場合はDONEにしない。

Explore TaskのDONEにはCommit、Push、Remote統合、Baseline Map更新を要求しない。元の実装チケットのIDと担当を保ち、調査結果の反映後に受領条件を再確認する。

たとえば「発送後の注文は取り消せないようにしたい」という依頼で、仕様案を作成したときに注文画面とAPIを影響範囲として確認したとする。依頼者が仕様を承認した後、次の場面を確認する。

| 場面 | 期待する動作 |
| --- | --- |
| テストの実行記録はないが、現在のコードから画面とAPIの動作、修正箇所、影響範囲が分かり、競合を判断できる | 実装チケットだけを作成する。実装後は契約で求められた検証を行う。 |
| 依頼者のRunnerでリポジトリを読み取れないが、利用を許された現在の解析結果から同じ判断ができる | 読み取れないことだけを理由に調査チケットを作成しない。実装チケットの受領には通常の権限確認が必要になる。 |
| 画面の動作は分かったが、APIが発送後の取消を受け付けるかは未確認で、承認範囲内で調べられる | 実装チケットとAPIの動作を調べるチケットが同時に作成される。どちらからも相手を開ける。実装チケットは候補に出ず、Web・AI CLIで直接指定しても受領できない。 |
| 取消処理のあるファイルや関数が分からない | 承認範囲内で処理箇所を特定することを調査に含め、両チケットを作成する。 |
| APIの動作を調べる必要があり、依頼者のRunnerでは対象リポジトリを読み取れない | 両チケットを作成し、どちらの担当者も依頼者にする。自動で受領や実行は始まらない。読み取れないRunnerでは、Web・AI CLIのどちらからも調査を受領できず、理由と必要な操作が分かる。 |
| 依頼者のRunnerで再び読み取れるようになった | チケットを作り直さず、通常の条件を満たせば依頼者が元の調査チケットを受領できる。実装チケットは調査結果を待つ。 |
| APIの調査を中止した後、同じ依頼を承認済みの範囲で続ける | 元の実装チケットのIDを保ち、中止した調査を履歴に残す。新しい調査チケットを紐づけ、その調査が完了して結果が反映されるまで実装チケットを受領できない。 |
| 再調査の結果が元の実装チケットに反映された | 中止した調査の完了は待たない。競合など通常の受領条件を満たせば、元の実装チケットを受領できる。実装は自動で始まらない。 |
| 調査でAPIの修正が必要と分かったが、実装チケットはまだ更新されていない | 引き続き実装チケットを受領できない。 |
| 調査担当者と実装担当者が異なり、APIの修正が承認範囲内だと分かった | 調査に使ったRunnerのSupervisorが更新案を作り、Control Serverの照合後に元の実装チケットにAPIの修正内容、変更箇所、確認方法が反映される。IDと調査結果へのリンクが保たれ、競合などの受領条件を満たすと受領できる。担当者が受領するまで実装は始まらない。 |
| 調査の結果、画面とAPIのどちらも発送後の取消をすでに拒否していた | 変更が不要な根拠と検証方法を示し、自動で中止・完了にはしない。担当者が元の実装チケットを受領し、変更なしで検証・評価に合格して未解決のHuman Gateがなければ、Commit・PR作成・統合なしで完了し、後続Taskの依存条件を満たす。 |
| 調査は完了したが、APIの修正が必要かどうかを判断するには追加調査や人の回答が必要だった | 調査の完了だけでは実装チケットを受領できない。 |
| 調査結果から、契約外の変更も必要と分かった | 依頼者の再承認が済み、実装チケットの内容と受領条件を再確認するまで受領できない。 |

### AC-17 Backup復元後の旧実行拒否 <!-- awop-requirement-id: REQ-12-20-17 -->

Control ServerをBackupから復元すると、復元世代を更新し、復元前のExecution、Lease、Browser Session、Runner Session、未完了Command、Runner Device Credentialを失効させる。

復元前の復元世代を持つResult、Event、Artifact、Git操作報告を送信しても、Control Serverは受け付けない。

実行中だったTaskはWAITINGとなり、復元後の照合が完了するまで新しい実行、Commit、Push、PR作成を開始できない。

Browser利用者は再ログインする。Runner OwnerがWebから既存Runnerを再認証すると、Runner IDを維持したまま新しいRunner Device Credentialを発行できる。

本番のDBとArtifactは同じ整合点で12時間ごとにBackupし、RPOは最大12時間とする。直近5回の成功世代を保持する。6世代目の成功後に最古の成功世代を削除し、Backup失敗時は既存の最終成功世代を削除せず異常を通知する。古いBackupを部分書換えせず、削除済みArtifactを新世代へ含めない。削除記録をBackupへ含め、復元時はArtifactを提供する前に削除記録を再適用する。復元は障害復旧時に運用者が手動実行し、本番公開前に復元Testを一度行う。個別Artifact復元、User向け復元、自動復元は追加しない。

復元後のMac版Runner再認証または再配布は、B-06で承認した配布入口と対象環境だけを使用する。未署名、notarization未成功、checksum不一致、未対応OS／CPU、migration失敗のRunnerを復元後の実行開始や公開の成功と扱わない。

### AC-18 Cancel Review <!-- awop-requirement-id: REQ-12-20-18 -->

Cancel時に、未確認のGit外部操作または検証Snapshotとの差異を検出した場合、TaskをCANCELINGに保ち、Change Reservationを維持してTask AssigneeへCancel Reviewを表示する。Executionを無効化してLeaseを解放するため、Cancel ReviewはRunnerの実行枠を消費しない。

Cancel Reviewには「変更を残す」と「キャンセルする」だけを表示する。

「変更を残す」を選ぶとCancel処理を取り消し、未統合の変更は通常のWorkflowへ戻し、統合済みの変更はRemote上の内容を再検証する。

「キャンセルする」を選ぶと、未統合のopen PRをCloseしてTask専用Remote Branchを削除する。PRの提出先へ統合済みの場合はRevert用Requestを作成し、同じ提出先へのRevert統合後に元TaskをCANCELEDとする。

Remoteの状態を確認できるまで、TaskをCANCELINGに保ってChange Reservationを解放しない。Cancel ReviewからHuman Gateへの選択肢は表示しない。

Cancel ReviewのRemote確認と二択は別Workflowであり、B-03の再接続後ローカル整理にPR Close、Remote Branch削除、Revert、Worktree自動削除、Task retry、新しいCheckpoint・Test・Diff作成を含めない。

### AC-19 Supervisorの実行先 <!-- awop-requirement-id: REQ-12-20-19 -->

RequesterがRequestを作成すると、Request整理、質問、Task Contract Draft、初期Task Planの作成は、Requesterが選択した自分のLocal Runner上のSupervisorで実行される。

Web Chatから始めてもAI CLIから始めてもこの実行先は同じとする。Queue登録前でTaskが未成立の見直しはRequester本人のRunner上のSupervisorが担当する。Taskに明示Assigneeが設定された後の見直しはそのAssignee本人のRunner上のSupervisorが担当し、Control Serverは認証済みRunner本人、Project Membership、Task Contract範囲、状態・Version・競合を検査する。他人のTaskを含むTask Plan全体の変更は許可しない。

選択したRunnerが利用できない場合、Requestには待機理由と必要な操作が表示され、他ユーザーのRunnerへ承認前のRequestを自動転送しない。

別のユーザーが生成されたTaskを受領すると、そのTaskの実行、Evidence統合、再計画、実行開始後のConflict ReviewはTask AssigneeのRunner上のSupervisorが担当する。

### AC-20 メール招待 <!-- awop-requirement-id: REQ-12-20-20 -->

Project Adminが未登録ユーザーのメールアドレスとRoleを指定すると、Project名とProject内データを含まない招待メールを送信する。

招待先ユーザーが7日以内に招待URLを開き、GitHub Appによる登録またはログインと、10分以内のメール確認コード入力を完了すると、指定されたRoleでProjectへ参加する。

使用済み、期限切れ、取消し済み、再発行前の招待では参加できない。確認コードを再発行すると、以前の確認コードは使えない。

招待の受諾時に発行者がProject Adminでなくなっている場合は参加できない。一つの招待を別のGitHubアカウントから再利用しても、メンバーは追加されない。

### AC-21 外部送信とSecret検査 <!-- awop-requirement-id: REQ-12-20-21 -->

同じRunnerで複数のArtifactが作成されると、Secret ScannerはAI Workerの実行枠を使わず、設定された上限まで並列に検査する。

既知形式のSecretを含むArtifactまたは検査を完了できなかったArtifactはLocal Runnerへ隔離され、Control Serverへ送信されない。AI Workerは作業を継続できるが、そのArtifactを必要とする工程は完了しない。

Project単位のProvider／Adapter個別許可を要求しない。Runner Ownerがローカルで認証済みのCodex CLIまたはClaude Codeを選択し、対応Adapter、Runner／Repository Binding、Task実行権限が揃った場合だけ、Taskの実行範囲内にある必要なContextをProviderへ送信できる。未設定のCLIや権限のないTaskは起動しない。

許可していない宛先へのRepository由来Commandの外部通信は拒否する。招待メールと本番の定期バックアップ失敗の運用通知のいずれにも、Project名やProject内のデータを含めない。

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

### AC-24 Markdownからの依頼作成 <!-- awop-requirement-id: REQ-12-20-25 -->

[6.1 Request作成](./03-request-contract.md#61-request作成)

WebとLocal Runner上の対話で、書式が異なるMarkdownを読み込む。依頼者が目的、受け入れ条件、変更範囲を確認・訂正し、複数の候補から1件だけを選んで承認すると、選んだ依頼だけが計画作成に進む。本人だけが残りの下書きを開ける。開閉や訂正だけでは相談が増えず、本人が確認して開始したときだけ別の相談が1件できる。同時操作や応答消失後の再送でも同じ相談に戻る。先の依頼や承認は変わらず、新しい相談も個別に承認するまで計画は始まらない。残りの下書きは保存から30日で自動削除される。

### AC-25 候補の順序と実行先 <!-- awop-requirement-id: REQ-12-20-26 -->

[9.5 次に着手するチケットの提案](./06-task-assignment.md#95-次に着手するチケットの提案)

同じProjectに本人の担当、未割当、他人の担当、調査待ちを用意する。両CLIとWebで、着手できる本人の担当、引き受け可能な未割当の順に並ぶ。問い合わせだけでは状態は変わらず、他人の担当と調査待ちは候補に出ない。

自己割当と受領を同時に確定できるTaskは、未割当だけを理由にBLOCKEDにならない。本人が引き受けたとき、自己割当によって元のQueue投入日時が変わらず、末尾に並び直さないことを確認する。

同じ区分で優先度が同じなら、ほかの人が完了を待つTaskが先に並ぶ。ほかの条件も同じなら先着順になる。同じ対象の順番待ちは優先度で追い越せない。Memberが編集画面を開いた後に担当を外れた場合、その優先度は保存できない。

Mac版とdevコンテナ版の両方が利用できるとき、Webでは本人が実行先を選ぶ。選択したRunnerが確定前に切断された場合、割当だけが残らない。CLIからの候補は操作中のRunnerに限る。別のRunnerで独立したTaskを受領でき、結果がそれぞれのチケットに届く。

実行可能なRunnerが一台のときは選択を省き、複数のときは選んだ一台のRunner IDを送る。どちらも受領要求にIDが含まれる。選択後に同名の新しいRunnerへ置き換えても、古いIDの受領要求で新しいRunnerが作業を始めない。

### AC-26 自動修正と担当者の再指示 <!-- awop-requirement-id: REQ-12-20-27 -->

[7.10 自動修正と担当者の判断](./04-workflow.md#710-自動修正と担当者の判断)

[未確認の条件の引き継ぎ](./04-workflow.md#未確認の条件を次の実行に引き継ぐ)は、次の順で確かめる。

1. 一つの評価で「操作を拒否する」は未達、「データを変更しない」は未確認とする。保存直後に応答を失い、再送してから再開する。次の実行とTask詳細の両方で、各条件の理由と根拠、未確認の保存結果と次の確認方法を重複なく参照できる。
2. 拒否の不備だけを修正する。保存結果を確かめる根拠が届くまでは、未確認が残り、Git操作にも完了にも進まない。追加調査だけでは修正回数は増えない。許可が足りなければ対象の処理を止める。
3. 同じ契約と変更内容に対して保存前後を照合し、両条件を満たすことを再評価する。古い結果の遅着で未確認に戻らない。契約の再承認で条件の順序や内容が変わった場合は、同じ番号の旧判定を引き継がない。

条件の欠落・重複、調査済みの根拠がない「未確認」、同じ結果IDで内容が異なる再送は拒否する。いずれも引き継ぐ項目や修正回数を変えない。3回目の修正後に未確認だけが残る場合も、担当者に不足する根拠を示して判断を待つ。

たとえば、初回の検証と3回の修正後の再検証がすべて不合格になったとする。担当者がWebで質問し、原因の見立てを訂正するだけでは再開しない。本人が修正の実行を指示し、必要な承認と再開条件がそろうと、同じTaskで新たに最大3回の修正ができる。指示直後の修正が1回目で、同じ指示を再送しても回数は増えない。3回とも不合格なら、通算7回目の検証後に再び「待機中」となり、担当者本人に通知が届く。検証対象や指摘が変わっても修正回数は戻らない。途中で合格すれば残りの修正は行わない。

### AC-27 専門性と実行権限 <!-- awop-requirement-id: REQ-12-20-28 -->

[7.11 工程ごとの専門性](./04-workflow.md#711-工程ごとの専門性)

Codex CLIとClaude Codeのそれぞれで、調査・実装・評価の各工程にDatabase、Security、Architecture、Impact、API、Testingを一つずつ適用し、通常手順（`general`）も試す。計42通りについて、実際に使ったCLIとモデル、適用分野、運営用の選択理由コード、対象Taskに届いた結果を照合する。複数の分野に該当する例では、主分野を優先し、両立する手順だけを同じ実行で併用する。最大の比重で並ぶ場合、DatabaseとSecurityではSecurity、ArchitectureとImpactではArchitectureを主分野とする。Securityの比重がDatabaseより小さければDatabaseを優先する。調査・評価は読み取り専用、実装は承認範囲内に限る。分析用記録に人間の担当者情報や自由記述の理由を含めず、記録のために顧客リポジトリへ書き込まない。

### AC-28 範囲追加と契約変更 <!-- awop-requirement-id: REQ-12-20-29 -->

[11.1 同じ責務内の範囲変更](./07-conflict-and-gates.md#111-同じ責務内の範囲変更)

ボタンの文言は許可済みで、入力チェックの修正だけにファイル追加の承認が必要なTaskを使う。承認待ちでも文言を直せる間は「作業中」と表示する。却下後は追加修正とその代替案の検討を止める。承認後も競合を解消して範囲を確保するまで書き込まない。

目的や受け入れ条件の変更が必要になれば、独立した作業も含めて停止する。

| 仕様の再承認後の場面 | 確認する動作 |
| --- | --- |
| 依頼者が再承認し、担当者がWebのTask詳細または受領したAI CLIから計画を見直す | 担当者本人の停止中のTaskを対象に、見直しを始めた入口で結果を確認できる。以前の計画では再開しない。 |
| 計画の見直しと再開条件の確認が済んだ | 同じ担当者の同じRunnerで、再開操作なしに同じTaskが「作業中」に戻る。新しいExecutionは1件で、新しい契約と計画を使う。 |
| 変更範囲の競合、Runnerの切断、作業ツリーとCheckpointの不一致などが残る | 「待機中」の理由を表示する。「再開可能」とは表示しない。 |
| 自動で開始できず、まだ開始していないことと手動で再開できることを確認した | 「再開可能」と表示する。手動操作の時点で再び競合していれば開始しない。 |
| 自動再開の応答が届かない、または手動操作と重なった | 実行記録を照合し、同じ停止から新しいExecutionが複数作られないことを確認する。 |

### AC-29 担当者への通知と既読 <!-- awop-requirement-id: REQ-12-20-30 -->

[14.4 担当者への通知と既読](./09-interface-and-artifacts.md#144-担当者への通知と既読)

担当者がPCでWebを開き、スマートフォンで閉じた状態で承認依頼、再承認、修正上限の通知を送る。PCにはトーストと未読の印が出る。スマートフォンで後から開くと未読の印だけが出る。依頼者の閲覧やトーストの消滅では既読にならない。

担当者本人がチケットを開くと、その時点までの通知が全端末で既読になる。遅延した既読処理で新たな通知は消えない。権限を失った利用者には届かない。既読だけで承認や再開は成立しない。

### AC-30 Runnerの導入と更新 <!-- awop-requirement-id: REQ-12-20-31 -->

[8.8 Mac版Runnerアプリの更新](./05-local-runner.md#88-mac版runnerアプリの更新)・[8.9 devコンテナ内のRunner](./05-local-runner.md#89-devコンテナ内のrunner)

Mac版で更新通知を開いただけでは更新しない。実行中に更新を選んでも処理を中断せず、予約も残さない。失敗時は旧版と設定を保ち、安全に停止する。

| 操作 | 確認する結果 |
| --- | --- |
| Mac版またはdevコンテナ版の新規登録を開く | Runner名欄は記入例だけを示す。空欄では発行できず、本人が入力した名前でコードを発行するとペアリング後にその名前が表示される。 |
| 本人が登録時または改名時に同じ名前を指定する | 登録中ならオフラインでも重複を拒否する。別の利用者の名前や失効済みの名前は使える。 |
| 本人が実行中にWebでRunner名を変更する | 再登録せず、ID、権限、進行中の作業、履歴を維持する。 |
| 非公開リポジトリをWebから登録し、コンテナ内にRunnerをペアリングした後、本人が「実行を許可」する前に利用状態を確認する | このリポジトリの一般Taskはまだ受領できない。本人が実行を許可し、ローカル設定の保存と接続・実行準備の確認が済むと受領できる。 |
| macOS版Runnerアプリを入れていないMacで、本人がRunner設定ページの手順に従い、起動中のdevコンテナにRunnerを入れてペアリングする | チームのリポジトリやコンテナ設定を変更せずに本人のRunnerが登録される。対象リポジトリの実行を許可して自分のTaskを受領すると、そのRunnerで処理した結果をWebの対象Taskで確認できる。 |
| 同じProjectの開発者2人が、同じ設定から各自のコンテナを起動し、それぞれのアカウントでペアリングする | 所有者の異なる2台のRunnerとして登録される。各自のCLIで本人に割り当てられたTaskを受領でき、相手のTaskを指定した場合は受領が拒否される。 |
| 個人導入とチームでの組み込みの両方で、登録済みのコンテナを停止し、翌日に同じコンテナを起動する | Runnerの起動コマンドや再登録なしで、同じRunner IDがWebで接続中になる。新しいTaskの受領や重い解析は起動だけでは始まらない。 |
| 本人がWebで新しいTaskの受領を一時停止し、同じコンテナを再起動する | 同じRunner IDで再接続し、受領は一時停止のままとなる。本人がWebで「再開」を選び、接続・設定・安全条件の確認が済むと、新しいTaskを受領できる。 |
| Taskの実行を中断し、同じコンテナを再起動する | 同じRunner IDで再接続する。Checkpoint・Worktree・操作履歴を照合できた場合は、新しいExecution IDで作業を再開する。切断中にキャンセルしたTaskは再開せず、残った処理を整理する。 |
| Webで旧Runnerの「置き換え」を選び、登録コードを発行する | 入力済みの旧Runner名を維持しても、別の利用可能な名前に変えても発行できる。発行だけでは旧登録は変わらない。 |
| 個人またはチームの設定でコンテナを作り直し、新しいコンテナで接続先と置き換え用の登録コードだけを入力する | 指定した名前と新しいIDで登録が完了すると同時に旧Runnerが一覧と受領候補から消える。旧RunnerはどのProjectにも再接続できず、実行履歴は残る。本人の別のRunnerや他の開発者の登録に影響しない。 |
| 新しいRunnerの登録が成立しない | 旧登録だけが削除されることはない。 |
| 同じリポジトリ用のコンテナをもう一台追加する | 本人が置き換えを指定していない既存のRunnerは引き続き利用できる。 |
| 中断したTaskがある状態でコンテナを作り直す | 旧RunnerのTaskを新しいRunnerに自動で移さない。再登録後も、旧Runnerの実行結果が新しいRunnerの結果として受理されることはない。 |

登録解除の応答を失った場合、停止したRunnerで同じアンインストール操作を再試行できる。完了後にコンテナを再起動してもRunnerは動かない。作業ツリー、GitとAI CLIの認証情報、ほかのRunner、過去の履歴は保たれる。

### AC-31 GitHub Appと本人の権限 <!-- awop-requirement-id: REQ-12-20-32 -->

[4.7 GitHub Appとセッション](./02-project-access.md#47-github-appとセッション)

アカウント名を変更しても同じGitHub数値IDの本人に担当Taskと登録済みRunnerが表示される。再認可で別のIDを選んだ場合は元の利用者として連携できない。

| 場面 | 期待する動作 |
| --- | --- |
| リポジトリ連携時にトークンの期限が切れ、自動更新に成功した | 再ログインや再認可を求めず、そのまま連携に必要な権限を確認する。 |
| 自動更新に失敗した | AWOPのログインは維持する。リポジトリを連携するときにGitHubの再認可を案内する。再認可前でも保存済みマップのリンクからGitHubを別タブで開ける。 |
| 本人がGitHubで再認可した | AWOPにログインした本人とGitHubの数値IDが一致し、現在の権限を確認できれば、リポジトリ連携を再び行える。 |
| 再認可の際に別のGitHubアカウントを選んだ | そのアカウントの権限で元の利用者のリポジトリ連携を再開しない。[本人の識別](./02-project-access.md#42-認証と参加) |
| 更新中に別のタブでログアウトし、その後に更新が成功した | 失効したセッションもトークンも復活しない。ログアウトしたセッションからはリポジトリを連携できない。 |

個人とOrganizationの非公開リポジトリでAppと本人の双方の許可を確認する。個人所有では共同作業者も連携できる。本人や対象の数値IDが一致しなければ拒否する。Organizationの初回連携には対象リポジトリの管理権限、既存Projectへの追加にはProject Adminも必要になる。不足時は登録も初期解析の予約も行わない。連携後にAppだけが権限を失った場合は保存済みのマップと本人のRunnerでの作業を保つ。

### AC-32 改善解析と提案の採用 <!-- awop-requirement-id: REQ-12-20-33 -->

[23.2 手動の改善解析](./15-improvement-proposals.md#232-手動の改善解析)

[評価の正誤](./15-improvement-proposals.md#評価の見逃しと誤った差し戻し)は、同じProjectで期間内に受理した条件別判定6件を使って確かめる。手戻りのないTaskと、期間後に当時の版で再現できた事例を含める。

| 独立した検証で分かったこと | 元の判定が「達成」 | 「未達」 | 「未確認」 |
| --- | ---: | ---: | ---: |
| 実際は未達 | 1 | 1 | 0 |
| 実際は達成 | 1 | 1 | 0 |
| 根拠不足 | 1 | 0 | 1 |

見逃しと誤った差し戻しは各1件／2件、未確認は1件／6件、正誤を確かめられたのは4件／5件となる。再送でも件数は変わらない。見逃しの根拠を取り消すと、見逃しは0件／1件、正誤の確定は3件／5件となり、元の判定は変わらない。実際に未達と確定したものがなくなれば見逃し率は「算出不可」となる。別Projectの根拠は使えず、管理権限を失った人は集計を開けない。

元の担当者がオフラインでも、管理者が自分のRunnerで完了済みTaskの手戻りを解析できる。リポジトリのファイルは変わらない。必要な許可を一つでも失えば解析全体を止める。再開・再実行で提案やリンクを重複させない。

2台のRunnerが同じ原因と修正内容の改善案を同時に提案した場合も、同じProjectに作成する改善チケットは1件とする。たとえば、一方がTask AとB、もう一方がTask BとCを検出した場合、管理者の一覧には1件、詳細には双方の報告とA、B、Cへのリンクが1件ずつ残る。一方の送信を再試行しても、報告は2件のままとする。

顧客のProjectで、管理者AとBが同じ改善提案を同時に採用し、Aの操作が先に確定したとする。Aを依頼者とする通常の依頼が1件だけ作られ、同じ操作を再送しても増えない。Bには採用結果として「採用済み」とだけ表示する。Aが契約を承認するまで、Bには依頼の存在もリンクも表示しない。承認後に改善Taskが作成されると、Bも提案からそのTaskを開ける。AとSupervisorの会話は引き続きBには見えない。改善後の手順を使ったときに同じ原因の手戻りが起きた場合だけ「改善後に再発」と表示する。

### AC-33 報告の取消しと受付 <!-- awop-requirement-id: REQ-12-20-34 -->

[24.2 取消しと受付](./16-awop-feedback.md#242-取消しと受付)

報告確定後に利用者やAIが本文を変更できないことを確認する。収集前に現在の管理者が取り消したら、本文を修正して再報告できる。再収集しても届くのは訂正後の1件だけとする。先に収集が確定したら取消しや再報告はできない。

| 収集前の変更 | 期待する動作 |
| --- | --- |
| 報告者がMemberに変わった | そのまま収集し、報告者に受付を通知する。 |
| 報告者がProjectから外れた | そのまま収集して元のチケットを「受付済み」にし、報告者には通知しない。 |
| 管理者の交代後、現在のProject Adminが収集前に取り消した | お問い合わせを作成せず、受付の通知も送らない。 |
| Projectが「削除保留」になった | 収集処理を再実行しても報告は届かず、お問い合わせも受付通知も作成されない。 |

#### 受付後の閲覧条件

[AWOP管理者の登録と権限](./16-awop-feedback.md#243-お問い合わせの閲覧)を、管理者専用アカウント、通常の利用者、個人を識別できる運用アカウントで確認する。報告元のProjectには参加させない。

| 操作 | 期待する動作 |
| --- | --- |
| 通常画面でログインしたまま `admin.awop.app` を開く | 管理用のセッションがなければ専用のログイン画面が開く。管理者IDだけではログインできない。管理者専用パスキーによる本人確認に成功すると「AWOPの改善」が開く。通常画面のProjectは変わらない。 |
| 通常アカウントを持たない管理者を登録し、ログインと復旧を行う。通常用GitHubを使えない場合も試す | どちらも管理者用パスキーでログインできる。復旧後は旧パスキーを拒否する。通常のGitHub認証、通常用の復旧手段、同名の利用者では管理権限を取得できない。 |
| 同じIPで両ホストを使い、Cookieや認証の戻り先を取り違える | 通常用と管理用の認証は相互に利用できない。通常ホストでは管理画面や管理操作を利用できず、通常画面から送った管理用の更新要求、別ホストの戻り先、使用済みの認証結果も拒否する。 |
| 端末の管理者用パスキーでログインし、登録リンクの発行と管理者の解除を試す。指紋認証に対応する端末では指紋での本人確認も試す | 本人確認を必須とし、署名、管理者ID、用途、オリジン、RP ID、チャレンジを検証する。ログイン結果の再利用、本人確認なし、対象や付与する権限の取り違え、古い結果は拒否する。 |
| リンクの発行・解除でパスキーの本人確認を中断する、本人確認に失敗する、または管理用セッションが失効する | 対象の権限は変わらない。本人確認をやり直すときは新しいチャレンジを使う。失効後は管理情報を再取得できず、再ログインしても古い操作を自動で再送しない。 |
| 管理者が未登録の状態でログインする | 最初の利用者にも開発Projectの作成者にも管理権限を付与しない。管理画面とAPIを直接開いても内容を返さない。 |
| システム管理者が本人確認済みの人と権限を選んで自分のパスキーで承認する | 専用リンクを発行し、「登録待ち」と表示する。権限は付かず、管理者数にも含めない。開発管理者は発行できない。管理者ログインには新規登録の入口を置かない。 |
| 運用責任者が初回登録を同時に2件実行する | 本人確認を済ませた管理者IDのうち1件だけがシステム管理者になる。未登録ID、権限のない実行者、別環境、初期化済みの再実行は拒否する。 |
| 登録待ちの本人が登録リンクからパスキーを登録する | 本人のPCで登録を完了すると、発行時の権限だけが追加の承認なしで有効になる。登録だけではセッションは発行しない。本人がログインすると「AWOPの改善」が開く。通常アカウントの変更やProjectの切り替えで別人に権限が移らない。 |
| 登録を同時に2回行う。中断、監査失敗、発行者の権限失効、権限の差し替え、別環境と再発行前のリンクも試す | 成功は1件に限る。パスキーの保存、リンクの消費、権限付与、監査の一部だけを確定しない。使用済み・無効なリンクからは本人情報を取得できない。 |
| 両管理者が「AIからの提案」で一覧の要約を選び、詳細から一覧に戻る | 未報告、自動検出、手動解析の提案を含む。要約と対応状況が並び、要約が同じでも選んだ提案の発生箇所、問題の内容、改善案、改善の確認方法と対応状況が開く。Projectの選択欄はなく、0件なら「まだ提案はありません」と表示する。問い合わせや本体の改善提案は増えない。 |
| 非公開情報を含む提案を開く。権限の解除中に別タブで詳細を再取得する | 一覧と詳細にProject名・ID、コード、パス、個人情報、元チケットの識別子やリンク、非公開の会話を返さない。表示できない要約は「要約なし」、詳細は該当項目だけ「表示できません」とする。解除後は直接URLと再取得を拒否し、古い応答でも内容を再表示しない。管理用の権限では採否を変更できない。 |
| AWOPの開発者が運用中に問題を見つける | 通常の開発チケットで扱う。管理画面には問題の手動登録操作がない。 |
| 両管理者が同じ提案の報告を2件閲覧し、片方だけを別の提案に移す | 各報告の「履歴を見る」で、その報告の日時、操作した人と閲覧・移動の記録だけを確認できる。移動した報告には以前の閲覧と移動元・移動先が残る。他方の報告や権限変更の履歴は出ない。 |
| 開発管理者が管理者設定と変更履歴を直接開き、追加・解除も試みる | 一覧・本人照合・履歴は取得できず、権限も変わらない。報告の履歴に管理者の権限変更は含まれない。 |
| 受付済みのお問い合わせを開く | AWOPの手順名、症状、改善案、報告時点のProject名だけが表示される。閲覧者、日時、対象を監査記録から確認できる。 |
| 報告元のTaskや会話を直接開く | お問い合わせの閲覧権限では開けず、元の内容は返らない。 |
| Projectで参加・昇格・降格・退会する | AWOPの管理者登録は変わらない。バックアップ通知は開発Projectの現参加者だけに表示し、管理者登録だけでは読めない。 |
| 管理者を解除して別タブで操作し、後から再登録する | 解除後は次の取得・変更を拒否し、失効を検知した画面の内容を消す。古い応答と再登録前の要求は反映しない。通常の利用権限は変わらない。 |
| システム管理者が2人で互いの解除を同時に確定する | 最大1件だけが成功する。残る1人の解除も拒否し、開発管理者の人数は含めない。 |
| 監査記録の保存が失敗する | 登録・解除を取り消し、閲覧記録を保存できない場合は問い合わせを返さない。 |
| 全員がログインできなくなり、運用責任者が復旧する | 本人を照合し、専用コマンドで復旧した管理者だけが再び管理者設定を開ける。以前の認証手段・セッションは使えない。システム管理者が初回登録・追加・解除・復旧の実行者、日時、対象と変更前後を確認できる。 |

#### 改善提案への紐付けと採用

2社の報告を同じ提案にまとめた場合と、誤った紐付けを直した場合を確認する。再処理で移動を取り消さない。

- 報告の確定・取消しの段階でIssueは作らず、受付後に新しい提案を作るときだけ所定のリポジトリに1件作る。同時受付、追加報告、再集約、移動、再送、復元でも重複しない。提案名と本文3項目を照合し、顧客情報を除外できない場合はAIとGitHubの両方への送信が0件である。
- 開発側のAIへの入力は手順名・症状・改善案だけとし、初回の判定が高・中・低なら対応するラベルが1つ付く。判定不能、障害、時間切れ、不正な出力でも受付とIssue作成は完了する。遅延結果や再処理でGitHub側の優先度を変更しない。
- 管理側では未決定の一覧と詳細から同じIssueを開ける。採用時にIssueを作成・終了・再オープンしない。採用後も番号とリンクを表示し、修正内容の入力や保存は求めない。キャンセル、失権、旧版、別のIssueへの差し替えでは判断を確定しない。
- 見送り時は該当Issueの終了を確認してから、判断と現在の報告チケットの内部処理を確定する。移動した報告、元の作業、他のIssueは変わらない。報告0件でも該当Issueだけを閉じる。作成や終了の結果が不明なら照合まで再送・成功表示を止める。成功時に管理者だけが一覧で「見送り」と対象番号の一時通知を確認できる。
- どちらも報告した利用者には「受付済み」と表示し続ける。採否やIssueの情報を返さず、受付時の通知を増やさない。

### AC-34 構成マップの再解析と閲覧 <!-- awop-requirement-id: REQ-12-20-35 -->

[13.14 一括再解析](./08-maps.md#1314-一括再解析)

| 確認する場面 | 期待する動作 |
| --- | --- |
| 最後の進捗報告から60秒が経ち、終了結果がまだ届いていない | 「進捗を確認できません」と最後に確認した段階・時刻を表示する。報告が途絶えただけで新しい解析を開始しない。 |
| 初回解析が実行中でなく、下書きもないことを確認できた | 明示的な失敗通知がなくても、Project Adminが画面から開始できる。登録時の予約と重なっても解析は1件だけ実行される。 |
| 下書きは保存済みで、Webが本文を取得するときだけ失敗した | 保存済みの下書きを再取得し、同じ結果を表示する。Runnerで解析をもう一度実行する必要はない。 |

WebとAPIの確定マップを一括で再解析する。APIの失敗がWebの確定を妨げず、別の下書きが届いても閲覧位置が変わらない。APIだけを更新した版でWebの履歴を開くと「変更なし」と分かり、直前のWebの基準コミットとパスでGitHubが開く。AWOPへの本文取得や閲覧結果の記録は行わない。どの階層でも `.env` と `.env.*` へのリンクは表示しない。

コードグラフで同名の関数を区別し、呼び出し元と呼び出し先をたどれる。[対象言語](./08-maps.md#1313-多言語の静的解析)ごとに、静的に解決できた関係と未解決の参照を区別する。たとえばRubyでは、固定の相対パスで読み込むファイルへの関係をたどれる。実行時にしか決まらないパスやメソッド名から参照先を推測しない。

### AC-35 削除保留とバックアップ <!-- awop-requirement-id: REQ-12-20-36 -->

[18.9 定期バックアップと復元](./10-deployment-and-quality.md#189-定期バックアップと復元)

| 状況 | 期待する動作 |
| --- | --- |
| 実行中のTaskなどが残っている | 削除を拒否し、Projectのステータスを変えない。 |
| 削除条件を満たしたが、S3の台帳への記録を確認できず、DBにProjectが残っている | 切り替えメニューには名前だけが表示される。参加者が別の端末からチケットを直接開いても、各画面の上部に「削除保留」と理由が表示される。参加者は従来の権限で閲覧でき、現在のProject Adminは通常の削除条件を満たせば再試行できる。 |
| DBからProjectが消えたが、台帳の更新を確認できない | 運営が削除記録とDBにProjectが残っていないことを照合する。確認が済むまで削除完了を知らせない。 |

削除保留中は、Webで依頼とTaskの作成、Taskの受領と実行、Project設定の変更、改善解析ができないことを確認する。Runnerからの受領指示や自動処理にも同じ制限がかかり、収集待ちの報告がAWOPに届かないことも確かめる。

本番の定期バックアップ失敗時は直前の成功世代が残り、運営にメールが届く。アカウントの「バックアップ通知」ではAWOP本体の開発Projectに参加中のProject Admin、Member、Viewerが失敗通知を閲覧できる。チームを離れた人、運用担当者を含む非参加者、同名の別Projectだけの参加者には通知の有無も開示しない。公開前に[削除前の世代からの復元](./11-release-plan.md#193-s3からの復元)を確認する。

### AC-36 配布とセッションの失効 <!-- awop-requirement-id: REQ-12-20-37 -->

[18.7 配布物の検証とログアウト](./10-deployment-and-quality.md#187-配布物の検証とログアウト)

Stagingと本番で、CIが検証したWeb・Control Plane・サービス定義がインストール完了まで変わらないことを確認する。Mac版では署名、公証、配布元、整合性の確認に失敗した場合、devコンテナ版では署名かチェックサムが無効な場合に、初回実行前に処理が止まる。

許可された接続元からStagingの同じブラウザでGitHubログインを終えたとき、Basic認証の再入力は不要となる。別タブで更新中でも、ログアウト成功後は再ログインまでProjectにアクセスできない。

### AC-37 Git操作の再送と監査 <!-- awop-requirement-id: REQ-12-20-38 -->

[16.5 Git操作の監査と保存失敗](./09-interface-and-artifacts.md#165-git操作の監査と保存失敗)

Push後に別人のGitHub CLI認証を検出した場合はPR作成を止める。本人が認証を直して再開したら、Push済みの変更を照合してPR作成から進める。PR作成の成功通知を失っても対象リポジトリ・作業ブランチ・提出先・コミットが一致する既存のPRを照合して結果だけを再送し、PRは1件のままとする。

TaskからFinalizerの各操作と担当者による統合確認を別々に追跡できる。監査記録だけを保存できなかった場合に架空のIDを返さず、成立済みの完了条件を保つ。

DBの一時的な利用不能、その他の確定した保存失敗、保存結果が不明な場合を用意する。WebとLocal Runnerが三つを区別でき、応答に内部情報が出ないことを確認する。受領の保存結果が不明なら、結果を照合するまで再送せず、既に受領済みなら実行を増やさない。

### AC-38 解析の集中とProject間の公平性 <!-- awop-requirement-id: REQ-12-20-39 -->

[18.10 システム全体の負荷対策](./10-deployment-and-quality.md#1810-システム全体の負荷対策)

一つのProjectで一括再解析と改善解析が重なっても、別のProjectで受領したTaskが開始し、生存確認、キャンセル、実行結果の受領が処理される。同じ操作とデータ量で待ち時間、応答時間、失敗件数、転送量、CPU・メモリ使用量を測り、大きなグラフの初回表示と選択後の再描画も記録する。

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
- Runner設定・CLI利用手順ページを正式な配布入口とし、Apple Silicon上のmacOS 26.x向けVersion付きDMG、固定VersionのNode.js 24 runtime、SHA-256 checksum、署名・notarization確認方法、install・手動更新・uninstall手順を一意に案内する
- Mac版で未署名、notarization未成功、checksum不一致、未対応OS／CPU、local state migration失敗のRunnerは成功扱いにせず、Production Runnerを`DISABLED`／`RELEASE_BLOCKER`に保つ
- Mac版Runnerのinstall・更新・uninstallはUser scopeに限定し、管理者権限、System-wide install、自動Updateを要求しない。失敗時は旧Version・旧stateを保持して安全停止し、Repository、通常Worktree、Git／AI CLI Credential、他Runnerの状態を削除しない
- Code SigningのPrivate Keyは運用担当のmacOS KeychainとOffline recovery copy以外へ保存せず、Repository、Control Server、配布物、Log、Audit、Summaryへ含めない
- Artifact保存がProject合計1 GiB、添付1件25 MiB、構造化Artifact1件1 MiBを超える場合は新規保存を拒否し、自動削除やTaskの強制完了を行わない
- 同じCanonical Repository Identityの登録競争、Aliasを使った越境登録、移動前の安全条件違反を拒否し、他Projectの情報を返さない
- Project・サービス全体のQueue上限で部分状態を残さず、Heartbeat、Cancel、Lease失効、safe stop、Result／Report受領を高負荷処理より先に受け付ける
- 高負荷Projectが他Projectを飢餓状態にせず、Project内のFIFO、依存、Conflict、Change Reservationを維持する
- 添付本体の削除予定、解除、成功、失敗、翌日再試行をAuditへ記録し、Project存続中のArtifact Metadataとlifecycle Auditを自動削除しない
