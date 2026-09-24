# AWOP-13-06 認証失効・複数Runner・Task Group決定表

この文書は、認証・Project権限・Runner・Task Groupに関する状態とEventの組合せを、後続Ticketが同じ結果へ到達するための決定表として整理する。正本は`requirements/02-project-access.md`、`requirements/05-local-runner.md`、`requirements/06-task-assignment.md`、`requirements/07-conflict-and-gates.md`、`requirements/09-interface-and-artifacts.md`、`requirements/12-acceptance-scenarios.md`である。

ここで定めるのは本番実装ではなく、状態遷移、停止条件、資源の所有、再認証と再開の境界である。B-01〜B-07は`APPROVED`、B-08は`OPEN`である。B-03〜B-07の承認済み値はこの表へ反映し、B-07で承認した外部Resourceの選択条件と、実際の契約・接続・作成・Uploadは分離する。B-08の時間値は決定しない。

## 1. 共通の結果と不変条件

### 1.1 結果の意味

| 結果 | 意味 | 新しい副作用 | 次の操作 |
| --- | --- | --- | --- |
| `CONTINUE` | 現在の権限、Binding、状態を再確認したうえで継続する | 許可された範囲だけ許可 | 現在のExecutionまたはRequestを継続 |
| `STOP_WAITING` | 実行中の副作用を止め、判断または条件回復を待つ | 新しいCommand、外部通信、Artifact登録を開始しない | Blocker、解除者、番号付き解除手順を表示 |
| `REAUTH_REQUIRED` | SessionまたはRunner Credentialを再認証するまで認証済み操作を受け付けない | Membership、Task、Artifactを変更しない | Browserは再ログイン、Runner Ownerは再認証 |
| `CANCEL` | 現在のExecutionを無効化し、Cancelの規則へ進む | 無効化後の更新、再開、Finalizerを拒否 | Claim・Leaseを解放し、差異があればReservationを保持 |
| `REJECT_NO_SIDE_EFFECT` | Event、状態、権限またはVersionが受け入れ条件を満たさない | 何も開始・変更しない | 理由と再確認対象を監査へ記録 |

### 1.2 全表に適用する資源規則

- `Claim`は個々のTaskの明示Assigneeを固定する。Task Group自体に単一Assigneeを置かず、Claim成立後に別Runnerや別ユーザーへ暗黙に移さない。
- `Lease`は現在のExecutionの実行権を表す。停止、失効、切断、CancelでExecutionを無効化するとLeaseを解放する。
- `Change Reservation`は未統合の変更範囲を保護する。WAITING、Runner切断、権限失効ではTask Assignee、Task専用Worktree、Reservationを維持し、再開時に同じ範囲を再確認する。
- Task Groupを理由にした暗黙のClaim・Lease・Reservationは作らない。子Taskの資源解放は各子Taskの現在状態とVersionを確認して行う。
- `Claim`または`Reservation`を保持したWAITING Taskの再開は自動で行わない。条件回復後、Task Assigneeが明示的に再開し、新しいExecutionとLeaseを作る。
- 同じEvent IDと同じ入力の再送は保存済み結果を返す。同じEvent IDで入力が異なる場合、または現在Versionより古いEventは拒否し、処理を繰り返さない。

## 2. OAuth Session、招待、確認Code

Sessionは発行時に`expiresAt`を持つ。Session期限の具体的な時間は要件にないため、この表では数値を推測せず、期限値が設定されていない場合はSessionを発行しない。OAuth TokenはIdentity取得後に破棄し、独自Sessionの発行とInvite受諾の再確認に使わない。確認Codeは要件どおり10分間有効で、招待URLは7日間有効である。

| 現在状態 | Eventと成立条件 | 結果 | 副作用と保存状態 | 再開・解除 |
| --- | --- | --- | --- | --- |
| `ACTIVE` Session | 保護されたRequestで、Session期限内かつUser・Project権限が有効 | `CONTINUE` | 最新のSession、Membership、Role／Permissionを再確認してから処理する | なし |
| `ACTIVE` Session | `expiresAt`到達、または期限後の保護Request | `REAUTH_REQUIRED` | Sessionを失効させ、現在のRequestと新しい副作用を拒否する。TaskやRunnerをLogoutだけでCancelしない | Browserの再ログイン後に権限を再確認する |
| `ACTIVE` Session | Logout | `REAUTH_REQUIRED` | Sessionを無効化し、以後の保護Requestを拒否する。LogoutだけではTask、Claim、Reservationを変更しない | 再ログイン。Runnerの状態はRunner Credential表で判定 |
| `ACTIVE` Session | Server、Project AdminまたはSecurity処理によるSession失効 | `REAUTH_REQUIRED` | Sessionを無効化し、失効前のBrowser操作を拒否する。Project権限失効を伴う場合は3章を適用する | 再ログイン。失効理由の解除を別途確認 |
| `EXPIRED`、`REVOKED`、`LOGGED_OUT` Session | 保護Request、再送、古い操作ID | `REAUTH_REQUIRED` | Session、Task、Artifact、Projectの状態を変更しない。古いSession由来のEventをAuditへ記録する | 新しい認証と最新権限の確認 |
| `CODE_ISSUED` | 正しいCode、発行から10分以内、Inviteが`PENDING`、発行者が現在もProject Admin、対象Identityが一致 | `CONTINUE`から参加処理 | Codeを原子的に`CONSUMED`へ変更し、Invite受諾と指定Role付与を一度だけ行う。平文Codeは保存しない | 参加完了後のCode再利用は拒否 |
| `CODE_ISSUED` | Code不一致 | `STOP_WAITING` | 試行回数だけを増やし、Membershipを作らない。許容回数は認証実装の設定として必須化し、未設定なら受諾不可 | 制限内は新しい入力、上限到達後は`EXHAUSTED`として再発行 |
| `CODE_ISSUED` | 発行から10分を超えた | `REAUTH_REQUIRED` | Codeを`EXPIRED`へ変更し、Invite受諾とMembership作成を拒否する | Project Adminによる再発行 |
| `CODE_ISSUED` | Invite再発行、取消し、期限切れ、発行者のAdmin権限喪失 | `REJECT_NO_SIDE_EFFECT` | 旧Codeを`REVOKED`または`EXPIRED`として無効化し、旧Inviteから参加させない | 有効なInviteとCodeを再発行 |
| `CONSUMED` | 同じCodeまたは同じInviteの再入力 | `REJECT_NO_SIDE_EFFECT` | Membership、Role、Sessionを追加・変更しない。再利用拒否をAuditへ記録する | 新しいInviteが必要 |
| `EXPIRED`、`REVOKED`、`EXHAUSTED` | Code入力またはInvite受諾 | `REJECT_NO_SIDE_EFFECT` | 参加、Role付与、Project情報の表示を行わない | 有効なInviteの再発行 |
| 任意のSession、Invite、Code状態 | 表にないEvent、状態Version不一致、InviteとIdentityの矛盾 | `REJECT_NO_SIDE_EFFECT` | 状態を推測して補正しない。認証情報、Projectデータ、Invite内容をResponseへ含めない | 状態再読込、必要なら再認証またはProject Adminへ確認 |

確認Codeの検証は、Invite状態、Code状態、期限、発行者権限、OAuth Identityを同じ受諾Transaction内で再確認する。参加完了前はProject名、Project内Data、Roleの詳細を返さない。

## 3. Role、Membership、Binding、Provider許可の途中失効

操作開始時だけでなく、Runnerから指示・Result・Event・Artifactを受け取るたびに、User、Project、Repository、Task、Execution、復元世代を再確認する。

| 現在状態 | Eventと成立条件 | 結果 | 副作用、資源、Task状態 | 再開・解除 |
| --- | --- | --- | --- | --- |
| `AUTHORIZED` Execution | Role、Project Membership、Role／Permission、Repository Binding、Provider許可のすべてが有効 | `CONTINUE` | Task Contractの範囲内のCommandだけ許可する | 次の境界で再確認 |
| `AUTHORIZED` Execution | RoleまたはProject Membershipが失効し、対象Projectの権限がなくなった | `STOP_WAITING` | AI CLIとRepository由来Commandを停止開始し、Executionを無効化する。Leaseを解放し、Claim・Reservation・Worktree・Checkpoint・Assigneeは維持する。別Userへ自動移行しない | 権限回復後、同じAssigneeが明示再開。回復しない場合はProject AdminがCancelを選ぶ |
| `AUTHORIZED` Execution | Project AdminのRepository Binding、またはRunner OwnerのローカルRepository許可が失効した | `STOP_WAITING` | Repository由来Command、Git操作、Artifact送信を停止する。Leaseを解放し、Task、Assignee、Worktree、Reservationを維持する | Project側BindingとOwner側許可の両方を再確認して明示再開 |
| `AUTHORIZED` Execution | Project AdminのProvider許可、またはRunner OwnerのProvider Account利用許可が失効した | `STOP_WAITING` | AI CLIの起動・継続とProvider送信を停止する。未送信Contextを送らず、Executionを無効化してLeaseを解放する。Claim・Reservationは維持する | 両方の許可を再確認して明示再開。許可が戻らなければCancelへ進む |
| `AUTHORIZED` Execution | 権限変更はあったが、対象Taskに必要な全権限がまだ有効 | `CONTINUE` | 変更された権限を含む最新状態を保存し、不要なTask停止や再受領を行わない | 各Message境界で再確認 |
| `WAITING` `AUTH_REVOKED` | 権限が回復したが、Assignee、Repository、Worktree、Map Versionを未確認 | `STOP_WAITING` | 自動再開しない。古いExecutionやLeaseを復活させない | 同じAssigneeが最新状態を確認して新しいExecutionを作成 |
| 任意のExecution | 無効化済みExecution、失効Credential、古いSessionからResult、Event、Artifact、Git操作報告を受信 | `REJECT_NO_SIDE_EFFECT` | Task状態、Artifact、Remote操作を更新しない。保存済み結果だけを返すか拒否理由をAuditへ記録する | 現行Execution、Session、Credentialを再取得 |
| 任意のExecution | Messageの復元世代が現在のControl Serverの復元世代と異なる | `STOP_WAITING` | 旧Session、Credential、Command、Result、Event、Artifact、Git操作報告を受け付けない。TaskをWAITINGにし、照合前の外部書込みを止める | Browser再ログイン、Runner再認証、新しいExecutionで照合後に再開 |
| 任意の権限状態 | Role、Membership、Binding、Provider許可の判定が矛盾または未定義 | `STOP_WAITING` | Fail-closedで新しい副作用を止め、Leaseを解放する。Claim・Reservationは状態確認まで維持し、矛盾を自動補正しない | Control Serverの状態再読込、Project AdminまたはSecurity担当の確認 |

権限失効による`WAITING`は「同じAssigneeへ戻せる安全な停止」であり、Task Groupや別Runnerへの自動引き継ぎを意味しない。Projectを退出したUserの他ProjectのSession、Role、Runner Bindingは変更しない。

## 4. 複数Runnerの候補、選択、Binding

Runnerは、Project側のRepository登録とRunner Owner側のローカル許可の両方が有効な場合だけ候補になる。`AVAILABLE`以外、実行枠不足、失効Credential、Project不参加、Role／Permission不足のRunnerは候補から除外する。

| 対象 | 候補条件 | Binding時点と原子性 | 候補不成立時の結果 |
| --- | --- | --- | --- |
| Request作成、CLARIFYING、Task Contract Draft | Requester本人の登録済みRunner、SessionとProject権限、Runner Credential、必要なRepositoryアクセスが有効。RequesterがRunnerを明示選択する | Request作成時に`requesterRunnerId`を保存する。選択、権限確認、Bindingを同じ作成Transactionで確定する | 選択Runnerが使えなければRequestをWAITINGにし、理由と操作を表示。他ユーザーのRunnerへ承認前Requestを転送しない |
| TaskのClaim | Task Assignee本人の登録済みRunner、Project Membership、Project Repository Binding、Runner Owner許可、Role／Permission、`AVAILABLE`、Taskの実行枠がすべて有効。AssigneeがRunnerを明示選択する | 選択Runnerの再確認、Task Assignee、Claim、Lease、Change Reservation、`runnerId`を一つの受領Transactionで確定する。いずれかが失敗したら全てRollbackする | Claimを成立させず、受領操作をdisabledにする。複数候補から最初・最短・最終接続時刻だけで暗黙選択しない |
| Task Groupの子Task | 各子Taskの明示AssigneeがMembership、Role／Permission、Repository、Binding、Runner枠を満たす。子TaskごとにRunnerを明示選択する | 各子TaskのRunner再確認、Claim、Lease、Change Reservation、`runnerId`を子Task単位の受領Transactionで確定する。Group自体のClaimは作らない | 条件不成立の子Taskだけを受領不可にし、未割当子Taskを受領可能にしない。別Runnerや別Userへ暗黙転送しない |
| Claim成立前のConflict Review | Requesterが選択したRunnerが有効であること | Requester RunnerでReviewを実行し、Runner IDをEvidenceへ記録する | Runner Offlineなら別Runnerへ移さず、WAITINGとして再接続を待つ |
| Claim成立後のConflict Review、再計画、Evidence統合 | Task AssigneeがBindingした同じRunnerが有効であること | Task Assignee Runnerで実行する。別Runnerを使う場合は明示的な新Taskまたは明示引き継ぎとして、Membership、Role／Permission、Repository・Evidenceを再確認する | 自動移行せずWAITING。新しいExecutionは同じRunnerの再接続と照合後に作る |
| Binding済みRunnerがOFFLINE、PAUSED、Credential失効 | なし | BindingされたRunner ID、Assignee、Worktree、Claim、ReservationをTaskへ保持し、旧Executionを無効化する | TaskをWAITINGにして別Runnerへ移さない。Runner再接続または再認証後、同じRunnerで新しいExecutionを作る |
| 任意のRunner選択 | 候補が0件、または候補状態に矛盾がある | Binding、Claim、Lease、Reservationを作らない | 理由、解除者、番号付き解除手順を表示し、SupervisorまたはProject Adminへエスカレーション |

選択Runnerが複数ある場合も、ユーザーが`runnerId`を指定しない限りClaimを成立させない。これを固定のTie-breakerとし、Runnerの暗黙の負荷分散や他ユーザーのRunner利用を導入しない。

## 5. Task Groupの子Task受領、部分失敗、Cancel、資源解放

Task Groupは複数Taskをまとめる枠である。Group自体をClaimせず、子TaskごとにAssignee、Runner、Claim、Lease、Reservationを現在条件に基づいて確定する。

| 現在状態 | Eventと成立条件 | 結果 | Claim・Lease・Reservationと次状態 |
| --- | --- | --- | --- |
| `READY` Group | Groupの構成と子Taskの状態Versionを確認できる | `CONTINUE` | GroupのClaim、Lease、Reservationは作らず、各子Taskを個別の受領対象として扱う |
| `READY` child Task | 明示Assigneeが受領者本人で、Membership、Role／Permission、依存、競合、Queue順、Runner枠、Repository Bindingが有効 | `CONTINUE` | 子TaskのClaim、Lease、Change Reservation、Runner Bindingを一つの受領Transactionで作成する |
| `READY` child Task | Assignee未設定、Viewer、状態Version不一致、または条件不成立 | `REJECT_NO_SIDE_EFFECT` | その子TaskにClaim、Lease、Reservationを作らず、理由付きdisabledを維持する。兄弟Taskの状態を変更しない |
| 受領済みchild Task | Command、Test、AI CLIが失敗し、原因とWorktreeを確認できる | `STOP_WAITING` | その子TaskのExecutionとLeaseを無効化し、Assignee、Worktree、Reservation、既存Artifactを維持する。別Userへ自動移行しない |
| 受領済みchild Task | 権限失効、Runner切断、Remote結果未確認、検証Snapshot差異 | `STOP_WAITING` | その子TaskをWAITINGにし、Claim・Reservationを維持する。復旧後も自動再開しない |
| 受領済みGroup | 一つの子Taskが完了し、他の子Taskが未完了 | `CONTINUE` | 完了子のExecution Leaseだけを解放し、未完了子Taskの状態と資源を維持する。Groupは子Taskの完了状況を集約するだけとする |
| `IN_PROGRESS`、`WAITING`、`REVIEW` child Task | 権限を持つUserがCancelし、未確認のGit外部操作またはSnapshot差異がない | `CANCEL` | 対象子TaskのExecution、Claim、Lease、Reservationを確認済みの範囲で解放し、子TaskをCANCELEDにする。兄弟Taskは変更しない |
| `IN_PROGRESS`、`WAITING`、`REVIEW` child Task | Git外部操作、Remote、PR、検証Snapshotの結果が未確認または不一致 | `CANCEL` | 対象子TaskのExecutionとLeaseを無効化し、Reservationを保持してCANCELINGにする。新しいCommandや別Userへの引き継ぎを開始しない |
| `CANCELING` child Task | Remote状態を確認できた | `CANCEL` | 「キャンセルする」なら必要なClose、Branch削除、Revertを完了・確認してから対象子TaskのReservationを解放し、CANCELEDにする |
| `CANCELING` child Task | Remote確認に失敗、または差異が残る | `STOP_WAITING` | 子TaskをCANCELINGに保ち、Reservationを保持する |
| 任意のGroup状態 | 表にないEvent、子Task状態の矛盾、Group構成の不一致 | `STOP_WAITING` | 全新規副作用を止め、対象子TaskのReservationを保持して`GROUP_STATE_INCONSISTENT`を記録する |

Group Cancel ReviewにHuman Gateの第三の選択肢は設けない。Task Assigneeは「変更を残す」または「キャンセルする」のどちらかを選ぶ。B-03で承認した自動再試行は、Cancel済みTaskを持つRunnerの再接続後ローカル整理に限り、再接続直後1回、失敗時5秒間隔で3回（合計4 attempt）とする。Cancel Reviewの二択や別WorkflowのRemote操作へ、この自動再試行を拡張しない。

## 6. 最後のProject AdminとRequesterの離脱

| 現在状態 | Event | 結果 | 副作用と解除 |
| --- | --- | --- | --- |
| ProjectにAdminが一人だけ | そのAdminが自発的に退出・削除を要求 | `REJECT_NO_SIDE_EFFECT` | 退出を確定せず、Membership、Task、Runner Bindingを変更しない。先に既存MemberをProject Adminへ追加する手順を要求する。自動昇格しない |
| ProjectにAdminが一人だけ | アカウント削除、外部Identity失効などでAdminが強制的に失われる | `STOP_WAITING` | Projectを`ADMIN_REQUIRED`として記録し、Admin権限が必要な新規設定、優先順位、Role／Permission変更、承認者変更をdisabledにする。既存Taskは現在のAssignee権限が有効な限り継続可能とし、Adminが必要なGateはWAITINGにする | 運用上の再認証または既存Memberの明示的なAdmin付与。自動昇格しない |
| Requestが未承認、Task Groupが未Claim | RequesterがProjectを退出 | `STOP_WAITING` | Request、Contract、Groupを`REQUESTER_REQUIRED`で保持し、新しいTask・副作用を作らない。Project AdminはCancelを選べるが、別Requesterへ自動置換しない | Requester再参加、Requesterの明示判断、またはProject AdminによるCancel |
| Claim後のTask Group | Requesterが退出したが、承認済みContractに依存する処理がない | `CONTINUE` | 各子TaskのAssignee、Runner、Claim、Reservationを変更せず、Requester退出をAuditへ記録する | 既存のTask Workflowを継続 |
| Claim後のTask Group | Requester退出によりContract再承認、仕様判断、Evidence確認が必要 | `STOP_WAITING` | 判断に依存する子Taskの副作用だけを止め、子TaskのAssignee、Worktree、Reservationを維持する。別Requesterや承認者へ自動変更しない | Requester再参加、同じGateへの再提出、またはProject AdminによるCancel |
| Project AdminまたはRequesterの離脱 | 既存Session、Runner Credential、Task状態と別Projectの権限を処理 | `CONTINUE` | 対象Projectだけを再認可し、他ProjectのMembership、Session、Runner Bindingを変更しない | 対象ProjectのBlockerだけを解消 |
| 任意の離脱状態 | 表にない退出Event、最後のAdmin判定とMembership状態の矛盾 | `STOP_WAITING` | Project設定、Task受領、外部書込みを止め、既存TaskのReservationを自動解放しない。状態再読込とProject Admin相当の確認を要求 | 状態を一致させた後、該当表から再判定 |

RequesterまたはHuman Gate承認者の退出は、承認者不在Blockerとして記録する。初期リリースではProject AdminによるHuman Gateの強制担当者変更を行わない。

## 7. AC Coverageと矛盾確認

| 要件 | 対応する表と不変条件 | 検証観点 |
| --- | --- | --- |
| AC-03 二重受領 | 4章Task Claim、5章子Task単位の受領。Claim・Lease・Reservationは各受領Transactionで成功またはRollback | 同一Taskを二人が受領したとき一方だけが成立し、Assigneeと理由を表示する |
| AC-06 Taskの明示担当と受領権限 | 3章権限失効、4章候補条件、5章子Task単位のEligibility | 未割当、Viewer、Membership／Role／Permission、依存、競合、Binding、枠の不成立をdisabledまたはWAITINGへ送る |
| AC-07 依存待ちと別Task | 3章失効時WAITING、5章部分失敗。Leaseのみを止め、Assignee・Worktree・Reservationを維持 | 他Userの対応待ちなら別Taskを受領でき、再開可能表示後は新しいTaskを受領せず、明示再開時に新Executionを作ることを確認する |
| AC-08 Runner切断 | 4章Binding済みRunnerのOFFLINE。自動移行なし、同じRunner IDで新Session・新Execution | Heartbeat・Lease停止後のWAITING、late update拒否、Checkpoint照合、Cancel時の旧Process終了を確認する |
| AC-17 Backup復元後の旧実行拒否 | 3章復元世代不一致。旧Session、Credential、Command、Result、Event、Artifact、Git報告を拒否 | 復元世代更新後、再ログイン・Runner再認証・照合前の外部書込み拒否を確認する |
| AC-19 Supervisorの実行先 | 4章Requester RunnerとAssignee RunnerのBinding時点 | Claim前はRequesterの明示Runner、Claim後はAssigneeの明示Runnerで実行し、他Runnerへ転送しないことを確認する |
| AC-20 メール招待 | 2章Invite、Code、Identity、発行者Admin再確認 | 7日、10分、再発行、使用済み、別Identity、発行者失効の否定経路を確認する |
| 20.1 共通の安全確認 | 1章Event idempotency、3章権限・復元世代、4章Binding、5章原子性、6章Project境界 | 未参加Project、未許可Repository、重複Event、停止前Execution、矛盾状態から副作用が発生しないことを確認する |

### 7.1 未定義状態・矛盾・重複副作用の確認方法

1. 各表の全行について、現在状態、Eventと成立条件、結果、保存状態または資源、副作用、解除手順が空欄でないことをReviewする。
2. 表にない状態とEventの組合せは、各表の最終行の`REJECT_NO_SIDE_EFFECT`または`STOP_WAITING`へ到達することを確認する。暗黙の`CONTINUE`、自動Transfer、部分解放を追加しない。
3. `ACTIVE`と`REVOKED`、`AVAILABLE`と`OFFLINE`、`PENDING`と`CONSUMED`など相互排他的な状態が同時に存在する場合は、矛盾として副作用を止め、状態を自動補正しない。
4. 同じEvent ID・同じ入力、同じEvent ID・異なる入力、古い状態Versionの三つを分けて、保存済み結果返却、拒否、再読込のどれになるか確認する。
5. Group受領とGroup解放について、Group自体のClaim、Lease、Reservationを生成せず、子TaskごとのTransaction境界と状態を明示することを確認する。
6. B項目を承認した場合は、承認された値と影響先をこの表、要件、Ticket、Testへ反映してから該当Gateを再確認する。承認履歴だけを更新して実装へ進めない。

## 8. B項目との依存

| B項目 | この表との関係 | 現在の扱い |
| --- | --- | --- |
| B-01 Service名・Domain | 認証・招待の内部状態判定に依存しない | 表の状態名とProject境界だけを使い、表示名・Domainを状態判定へ使わない。Production Domainの値と取得GateはB-01／B-07の決定記録で管理する |
| B-02 Capability廃止方針 | 4章の候補条件と5章の子Task Eligibilityに影響する | 技術領域の設定を参照せず、明示Assignee、Membership、Role／Permission、依存、競合、Binding、Runner枠だけを現在条件として検査する |
| B-03 Cancel後処理の再試行・文言 | 5章のCancel、CANCELING、Cancel Reviewに影響する | 承認済み値を適用する。Cancel済みTaskのRunner再接続後にローカル整理を即時1回、失敗時5秒間隔で3回（合計4 attempt）実行し、整理中と上限後は接続を維持して`PAUSED`、上限後は`CANCEL_CLEANUP_FAILED`とする。手動再試行と全段階完了後だけ`AVAILABLE`を許可し、画面は安全な理由・手順だけを表示する |
| B-04 Artifact保持・暗号化 | 3章のArtifact拒否・Audit、5章の既存Artifact保持に影響する | 承認済み値を適用する。Project合計1 GiB、確認済み添付1件25 MiB、構造化Artifact1件1 MiB、添付本体0〜60日保持・60日目予定化・60〜90日猶予・90日目再確認削除、失敗翌日再試行、添付AES-256-GCM、既存Application側Backup AES-256-GCM送信前暗号化、S3 SSE-S3、成功Backup直近5世代を使用する。Project存続中のMetadata／lifecycle Auditは自動削除しない |
| B-05 Commit・Push・Draft PR初期値 | 5章のRemote差異とCancel確認に影響する | 承認済み値を適用する。通常Projectは自動Commit、自動Push、Draft PR自動作成をすべてOFF、Demo Projectは三つともONとする。三つはProject単位の独立設定として保持し、OFFでもTask Assigneeが同じFinalizerをWebから手動実行できる。自動／手動ともSnapshot照合、Operation ID、再送、Audit、安全停止を共通利用し、Commit完了後だけPush、Push完了後だけDraft PRを許可する。後段だけをONにしても前段未完了を自動補完または迂回せず、Taskごとの追加Human Gateも設けない |
| B-06 Runner配布・Code Signing | 4章の候補Runnerが登録済みであること、登録後に利用者が安全な配布物を検証できることに影響する | 承認済み値を適用する。正式入口は`awop.app`と同一OriginのRunner設定・CLI利用手順ページ、初期配布物はApple Silicon／macOS 26.x向けのDeveloper ID Application署名・Apple notarization成功確認済みRunner Host bundleと固定VersionのNode.js 24 runtimeを含むVersion付きZIPとする。checksum、署名・notarization確認、User scope install／手動更新／uninstall、LaunchAgent、Pairing、安全停止を案内する。Private Keyは運用担当のKeychainとOffline recovery copyだけで管理し、実署名、notarization、Upload、Keychain、LaunchAgent操作は後続Ticketの明示承認まで実行しない |
| B-07 VPS・Domain・外部Backup | 状態表のProject境界と外部接続承認に影響する | 初期VPSはKAGOYA CLOUD VPS Ubuntu Server 24.04 LTS、2 vCPU、2 GB memory、NVMe SSD 200 GB、日額28円、月額上限770円の日額・月額契約。2 GB不合格時はB-04 Quotaを変えず同じKAGOYAの4 vCPU、4 GB memory、NVMe SSD 600 GB、日額63円、月額上限1,760円へ変更して再検証し、4 GB不合格または安全な変更不可ならB-07をOPENへ戻す。DomainはPorkbun LLCの`awop.app`を1年登録し、購入直前に登録可能・非Premium・初年度8.75 USD以下・更新・移管14.93 USD以下を確認する。外部BackupはAmazon S3 Standard東京（`ap-northeast-1`）を使い、Block Public Access、SSE-S3、TLS、最小権限IAM、5成功世代保持、既存Application側AES-256-GCM送信前暗号化を適用する。契約、Resource作成、Credential発行、Data Upload、外部設定変更は個別明示承認なしに実行しない |
| B-08 Heartbeat・OFFLINE・Lease・停止猶予 | 3章の失効停止、4章のOFFLINE、7章AC-08検証に影響する | 現行要件の閾値を参照するだけに留め、実測前に変更しない。承認値が変わったら表とTest条件を同時に更新する |

## 9. 参照とReview境界

- `AWOP-02-08`、`AWOP-05-07`、`AWOP-05-09`、`AWOP-06-04`、`AWOP-06-06`、`AWOP-06-07`、`AWOP-06-08`、`AWOP-07-06`、`AWOP-07-11`、`AWOP-07-12`、`AWOP-09-01`、`AWOP-09-03`、`AWOP-09-04`は、本表の結果を本番実装へ適用する担当Ticketである。決定表自身は認証、Runner、Task Assignment、Policy Engineを実装しない。
- B-08の承認前は、決定責任者、必須Review担当、Project Admin、Requester、Task Assignee、Runner Ownerの責務を入れ替えない。B-01〜B-07は承認済み値だけを適用し、別の値や外部Resourceをこの表から追加しない。B-06の実署名、notarization、Upload、実Keychain／LaunchAgent操作と、B-07の契約、Resource作成、Credential発行、Data Upload、外部設定変更は後続Ticketの明示承認なしに行わない。AI WorkerとSupervisorは承認者にならない。
- 実装開始前に、CoordinatorはAC Coverage、表の未定義Event fallback、資源Transaction境界、B依存をReviewする。承認または要件変更があった場合は、変更箇所と検証先を新しいSummaryへ記録する。
