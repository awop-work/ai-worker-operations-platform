# Task受領とTask Group

[要件定義目次](README.md)

## Task受領フロー

```mermaid
flowchart TB
    READY["本人の担当・未割当から候補を表示"]
    SELECT["本人がTaskと実行先を指定して受領を指示"]
    CHECK{"本人への割当が可能で、依存・競合・待ち順・権限・実行枠を満たすか"}
    DISABLED["受領をdisabled<br/>理由と解除手順を表示"]
    LOCK["担当を確定し、Claim・Lease・Change Reservationを確保"]
    GROUP{"Task Groupか"}
    CHILDREN["子Taskごとに担当と資源を確定"]
    RUN["Task AssigneeのRunnerで実行"]

    READY --> SELECT --> CHECK
    CHECK -->|満たさない| DISABLED
    CHECK -->|満たす| LOCK --> GROUP
    GROUP -->|はい| CHILDREN --> RUN
    GROUP -->|いいえ| RUN
```

## 9. Task受領とTask Group <!-- awop-requirement-id: REQ-06-09 -->

### 9.1 手動受領

Taskは本人がWebか自分のLocal Runner上の認証済みAI CLIから選んで受領する。通知や候補照会だけで受領しない。WebとCLIの操作は同じTaskに対する同じ受領として扱う。

CLIを使う本人は、対象のRunnerからプロジェクトとCLIを指定して申請する。本人がWebでプロジェクト、Runner、CLIと照合用の表示を確認し、5分以内に許可する。許可だけでTaskを受領しない。本人のWebログインと対象のRunnerセッションが有効な間だけ、許可から最長30分間利用できる。本人が取り消したとき、ログアウトしたとき、所属や権限の喪失、登録の失効、Runnerの再接続、復元世代の変更があったときは、古い許可を使わない。認証用の秘密値は表示せず、コマンド引数や操作記録に残さない。

未割当Taskを引き受けるには、本人がWebで「自分に割り当てて受領」を選ぶか、AI CLIの対話欄で対象のチケットを特定して「これを引き受ける」と指示する。Webでは操作前に受領と実行開始を伴うことを表示する。対話欄からの指示はLocal RunnerがControl Serverに取り次ぐ。対象と受領の意思が明確なら、追加の最終確認は必須としない。どちらかが不明なままでは受領しない。

Control Serverは認証済みの利用者と受領を指示した本人が一致することを確認する。Runnerの認証だけでは受領を認めない。未割当Taskを引き受ける場合は、対象がまだ未割当であること、本人の権限、受領条件を再確認し、本人への割当と受領を同時に確定する。対話欄で指示した場合は、操作中のRunnerで実行を始める。受領条件を満たさなければ割当も確定しない。別の人が先に引き受けた場合は、その担当を維持し、後から操作した人に理由を返す。同じ受領操作が再送されても実行は一件とする。

ほかの人への割当と担当の解除には、Webの担当者変更APIを使う。このAPIにはRunner IDを送らず、受領も実行も開始しない。未割当のTaskを引き受けるときも、既に自分が担当するTaskを受領するときも、Webは実行先のRunner IDを添えて受領専用APIを一回呼ぶ。

担当者欄で本人を選ぶ場合も、Webは確定前に受領と実行開始を伴うことを表示し、本人の明示操作で受領専用APIを呼ぶ。先に担当者変更APIで自己割当を保存しない。Control Serverは必要な自己割当、受領、実行先の確定を同一Transactionで行う。失敗時はこの操作による担当変更を残さず、理由と解除手順を表示する。再送やLocal Runnerからの同時受領で二重に実行しない。担当者の保存で開始済みのTaskを再実行したり、WAITINGのTaskを再開したりしない。

対象ProjectのACTIVEなProject AdminまたはMemberは、実行開始前のTaskのAssigneeを手動で変更し、未割当に戻せる。割当先は同じProjectのACTIVEなProject AdminまたはMemberに限る。

受領済みでもRunnerへの実行指示が未送信なら、担当変更と同じTransactionで元の受領を解除する。未送信の指示と未開始Executionを無効化し、Claim、Lease、Change Reservationを解放して、元のQueue Entryを元の待ち順へ戻す。新しいAssigneeは通常の受領条件を満たして受領し直す。実行指示の送信後は担当変更を許可せず、担当変更と指示送信の競合では一方だけを成立させる。変更時は現在のMembership、Session、Restore GenerationとTask Versionを再確認し、Auditへ記録する。解除された受領を古い操作の再送で復活させない。

Control Serverは受領時に、受領者と明示Assigneeの一致、対象ProjectのMembership、Role／Permission、依存関係、競合、Queue順、Runner／Repository Binding、Runnerの空き枠を再確認し、Claim、Lease、Change Reservationを確保して二重受領を防ぐ。

CLIからの受領はRunnerを経由してControl Serverへ送る。RunnerのDevice Credentialだけを利用者本人の受領意思とみなさず、CLI利用者の認証済みIdentityと明示操作を照合する。WebとCLIが同時に同じTaskを受領してもClaimは一つだけ成立させ、失敗した入口には受領できない理由と現在状態を返す。

Runnable Queueと高負荷Job Queueには、Project単位とサービス全体の両方で上限を設ける。上限到達時は新しい受領またはQueue投入をAtomicに拒否し、部分的なClaim、Lease、Change Reservation、Outboxを残さず、安定した理由Codeと再試行可能時刻を返す。

Canonical Identityが異なるForkは、同じProjectまたは別Projectへ独立したRepositoryとして所属できる。Forkを含むRepository横断のConflict、依存、FIFO、Change Reservationは同じProject内だけで判定し、別Projectとは比較しない。

ViewerはRequest／Taskの作成、割当、受領、実行を行えない。

Taskを受領したユーザーがTask Assigneeになる。

TaskはTask AssigneeのRunnerで実行する。

### 9.2 Task Group

関連する複数のTaskをまとめて追跡する必要がある場合、Task Groupとして扱える。

同一Repositoryで一つのImplementation Taskにまとめられる場合、過度に分割しない。

RepositoryまたはWorktreeを分ける必要がある場合、同じTask Group内の子Taskとして管理する。

Task Group自体にAssigneeを設定せず、子Taskごとに明示Assigneeを設定する。子Taskには別々のAssigneeを設定でき、同じAssigneeを設定することもできる。

子Taskごとに受領、Claim、Lease、Runner Bindingを確定する。Groupを理由にした暗黙の一括割当や一括受領は行わない。未割当の子Taskには本人による個別の自己割当と受領が必要になる。

### 9.3 依存関係と担当方針

| 関係 | 担当方針 |
| --- | --- |
| 子Taskごとの明示担当 | 各子TaskのAssignee、Membership、Role／Permission、依存、競合、Runner条件が成立する場合に受領可能 |
| 同一担当が効率的 | 同一Assigneeを設定できるが、同じ担当にすることを受領条件や一括割当の根拠にしない |
| 順序依存 | 前後のTaskを別ユーザーが担当可能 |
| 仕様競合 | 解決まで受領不可 |

子Taskに対応するAssigneeが存在しても、Task Groupの採用や同一Assigneeの設定を強制しない。

Supervisorは変更のまとまり、Taskの大きさ、API契約、チーム構成を見てTask Groupまたは分割を選ぶ。

該当するAssigneeを設定できない場合、SupervisorはAPI契約などの安定した境界を先に定義し、Taskを安全に分割する。

変更を安全に分割できない場合、未割当Taskを受領可能にせずHuman Gateへ送る。

### 9.4 待機中のTask

完全に停止したWAITING TaskはRunnerの実行枠を消費しない。

Task AssigneeとTask専用Worktreeは維持する。

他ユーザーの承認または回答を待っている場合、Task Assigneeは別の競合しないTaskを受領できる。

Task Assignee自身の操作待ち、または待機理由が解消して再開可能になった場合、新しいTaskを受領できない。

別Taskを実行中に待機理由が解消しても、現在のTaskを強制停止しない。

現在のTaskが終了した後、一時停止していたTaskの再開を優先する。

依存Taskが完了した後、Control Serverは競合と最新Baselineを再確認して、一時停止したTaskを再開可能にする。

再承認後に計画を見直したTaskは、[再開条件](./07-conflict-and-gates.md#115-再承認後の再開)がすべてそろえば自動で再開する。自動で開始できず手動なら再開できる場合に限り、WAITINGのまま「再開可能」と表示する。ほかに本人の判断や指示が必要な場合は、解消すべき理由と操作を示す。

手動再開では、Task AssigneeがWebアプリケーションまたは受領したAI CLIの対話Sessionから明示的に再開すると、新しいExecutionを作成してIN_PROGRESSへ移す。どちらの入口でもControl Serverが同じ再開条件を再確認する。

サービス全体の候補選択はProject間の公平性を持つSchedulerで行い、一つのProjectの高負荷が他Projectの候補を飢餓状態にしない。Project内では既存のFIFO、依存関係、Conflict、Change Reservationを維持する。Heartbeat、Cancel、Lease失効、safe stop、Execution Result／Report受領は、新しいTaskや解析・Map・Artifact処理に先立つ予約容量または分離Queueで処理し、受理済み操作を黙って捨てない。

### 9.5 次に着手するチケットの提案

本人がWebで次のチケットを確認したときも、AI CLIの対話欄で「次は何を進めればいい？」と尋ねたときも、同じProjectで本人が今着手できるTaskを提案する。AI CLIでは操作中のRunnerで受領できるTaskだけを提案する。本人の別のRunnerでしか受領できないTaskは候補から外す。候補を表示するだけでは担当者もTaskの状態も変わらない。

Control Serverは、依存関係、競合、実行順、本人の権限、Runnerの利用可否などの受領条件をTaskごとに確認する。同じ対象を順番に変更する必要がある場合は、先に待ち行列に入ったTaskの順番を守る。独立して着手できるTaskは、Projectの待ち行列の途中にあっても提案・受領できる。受領を確定する際に、同じ条件を最新の状態で再確認する。[FIFOと担当方針](./07-conflict-and-gates.md#104-fifoと担当方針)・[手動受領](./06-task-assignment.md#91-手動受領)

新しいTaskチケットの優先度は「中」とする。Webで「高・中・低」から選んで変更できる。Project AdminはそのProjectのすべてのTask、Memberは自分が担当するTaskに限り変更できる。Memberは未割当のTaskやほかの人のTaskの優先度を変更できない。Viewerは優先度を変更できない。

Control Serverは保存時点のProjectへの参加状況、Role、担当者を確認する。優先度は着手できる候補の並び順にだけ使い、依存関係、競合、同じ対象を変更する順番は変えない。仕様の競合などでProject全体の優先順位を決める権限は、引き続きProject Adminに限る。[Project管理用Role](./02-project-access.md#43-project管理用role)・[仕様競合の判断者](./07-conflict-and-gates.md#106-仕様競合の判断者)

チケットには現在の優先度だけを保存する。優先度の変更履歴、最終変更者、変更日時は記録しない。WebとAI CLIは次の提案から保存後の優先度を使い、着手できる候補を次の順で並べる。

1. 本人の担当Taskを先に、本人が引き受けられる未割当Taskをその後に並べる。
2. 各区分内では優先度が「高」「中」「低」の順に並べる。
3. 優先度も同じなら、ほかの人が担当する後続Taskが完了を待っているものを先にする。
4. ここまでの条件が同じなら、先に待ち行列に入ったTaskを先にする。

たとえば、本人が担当する「API仕様の確定」と「文言修正」がともに「中」で、別の担当者の「画面実装」がAPI仕様の確定を待っていれば、「API仕様の確定」を先に勧める。本人の担当Taskが他の人の対応待ちでも、別のTaskを受領できる状態なら、競合のない未割当Taskを提案できる。[依存関係と担当方針](./06-task-assignment.md#93-依存関係と担当方針)・[待機中のTask](./06-task-assignment.md#94-待機中のtask)

### 9.6 実行先の選択

Webには、本人が所有し、今回のTaskを実行できるRunnerを名前で表示する。候補が一台なら選択を省き、複数なら本人が一台を選ぶ。どちらの場合もWebはそのRunner IDを受領専用APIに送る。指定は今回のTask一件だけに適用する。Control Serverは確定時に指定されたRunnerの所有者、実行許可、接続と空き枠を再確認する。切断や置き換えで利用できなくなった場合は、同名のRunnerを含めてほかのRunnerへ自動で切り替えず、理由を表示して本人に選び直してもらう。[Taskの受領条件](./06-task-assignment.md#91-手動受領)・[Runnerの表示名](./05-local-runner.md#85-画面上のrunner表示)

Local Runner上の対話から受領したTaskは、操作したRunnerで実行する。受領を確定する前にそのRunnerを利用できなくなった場合、別のRunnerへ自動で切り替えない。実行先の選択に失敗した場合は自己割当も確定しない。
