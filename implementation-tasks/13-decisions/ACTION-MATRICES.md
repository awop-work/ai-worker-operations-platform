# AWOP-13-06 認証失効・複数Runner・Task Group決定表

この文書は、認証・Project権限・Runner・Task Groupに関する状態とEventの組合せを、後続Ticketが同じ結果へ到達するための決定表として整理する。正本は`requirements/02-project-access.md`、`requirements/05-local-runner.md`、`requirements/06-task-assignment.md`、`requirements/07-conflict-and-gates.md`、`requirements/09-interface-and-artifacts.md`、`requirements/12-acceptance-scenarios.md`である。

ここで定めるのは本番実装ではなく、状態遷移、停止条件、資源の所有、再認証と再開の境界である。B-01〜B-08はすべて`OPEN`であり、この表は未承認の数値、文言、配布方式、外部Resourceを決定しない。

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

- `Claim`はTaskまたはTask Groupの担当者を固定する。Claim成立後に別Runnerや別ユーザーへ暗黙に移さない。
- `Lease`は現在のExecutionの実行権を表す。停止、失効、切断、CancelでExecutionを無効化するとLeaseを解放する。
- `Change Reservation`は未統合の変更範囲を保護する。WAITING、Runner切断、権限失効ではTask Assignee、Task専用Worktree、Reservationを維持し、再開時に同じ範囲を再確認する。
- Group全体のClaim・Lease・Reservationを解放する処理は一つのTransactionで行う。途中の子Taskだけを解放して、残りを別ユーザーへ受領可能にしない。
- `Claim`または`Reservation`を保持したWAITING Taskの再開は自動で行わない。条件回復後、Task Assigneeが明示的に再開し、新しいExecutionとLeaseを作る。
- 同じEvent IDと同じ入力の再送は保存済み結果を返す。同じEvent IDで入力が異なる場合、または現在Versionより古いEventは拒否し、処理を繰り返さない。

## 2. OAuth Session、招待、確認Code

Sessionは発行時に`expiresAt`を持つ。Session期限の具体的な時間は要件にないため、この表では数値を推測せず、期限値が設定されていない場合はSessionを発行しない。OAuth TokenはIdentity取得後に破棄し、独自Sessionの発行とInvite受諾の再確認に使わない。確認Codeは要件どおり10分間有効で、招待URLは7日間有効である。

| 現在状態 | Eventと成立条件 | 結果 | 副作用と保存状態 | 再開・解除 |
| --- | --- | --- | --- | --- |
| `ACTIVE` Session | 保護されたRequestで、Session期限内かつUser・Project権限が有効 | `CONTINUE` | 最新のSession、Membership、Role、Capabilityを再確認してから処理する | なし |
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

## 3. Role、Capability、Binding、Provider許可の途中失効

操作開始時だけでなく、Runnerから指示・Result・Event・Artifactを受け取るたびに、User、Project、Repository、Task、Execution、復元世代を再確認する。

| 現在状態 | Eventと成立条件 | 結果 | 副作用、資源、Task状態 | 再開・解除 |
| --- | --- | --- | --- | --- |
| `AUTHORIZED` Execution | Role、Project Membership、必要Capability、Repository Binding、Provider許可のすべてが有効 | `CONTINUE` | Task Contractの範囲内のCommandだけ許可する | 次の境界で再確認 |
| `AUTHORIZED` Execution | RoleまたはProject Membershipが失効し、対象Projectの権限がなくなった | `STOP_WAITING` | AI CLIとRepository由来Commandを停止開始し、Executionを無効化する。Leaseを解放し、Claim・Reservation・Worktree・Checkpoint・Assigneeは維持する。別Userへ自動移行しない | 権限回復後、同じAssigneeが明示再開。回復しない場合はProject AdminがCancelを選ぶ |
| `AUTHORIZED` Execution | 必要Capabilityが削除・無効化された | `STOP_WAITING` | 新しいWork Areaの副作用を拒否し、Executionを無効化する。Leaseを解放し、該当TaskのClaim・Reservationを維持する | Capabilityを再付与して再確認後、明示再開。別CapabilityのUserへ暗黙移行しない |
| `AUTHORIZED` Execution | Project AdminのRepository Binding、またはRunner OwnerのローカルRepository許可が失効した | `STOP_WAITING` | Repository由来Command、Git操作、Artifact送信を停止する。Leaseを解放し、Task、Assignee、Worktree、Reservationを維持する | Project側BindingとOwner側許可の両方を再確認して明示再開 |
| `AUTHORIZED` Execution | Project AdminのProvider許可、またはRunner OwnerのProvider Account利用許可が失効した | `STOP_WAITING` | AI CLIの起動・継続とProvider送信を停止する。未送信Contextを送らず、Executionを無効化してLeaseを解放する。Claim・Reservationは維持する | 両方の許可を再確認して明示再開。許可が戻らなければCancelへ進む |
| `AUTHORIZED` Execution | 権限変更はあったが、対象Taskに必要な全権限がまだ有効 | `CONTINUE` | 変更された権限を含む最新状態を保存し、不要なTask停止や再受領を行わない | 各Message境界で再確認 |
| `WAITING` `AUTH_REVOKED` | 権限が回復したが、Assignee、Repository、Worktree、Map Versionを未確認 | `STOP_WAITING` | 自動再開しない。古いExecutionやLeaseを復活させない | 同じAssigneeが最新状態を確認して新しいExecutionを作成 |
| 任意のExecution | 無効化済みExecution、失効Credential、古いSessionからResult、Event、Artifact、Git操作報告を受信 | `REJECT_NO_SIDE_EFFECT` | Task状態、Artifact、Remote操作を更新しない。保存済み結果だけを返すか拒否理由をAuditへ記録する | 現行Execution、Session、Credentialを再取得 |
| 任意のExecution | Messageの復元世代が現在のControl Serverの復元世代と異なる | `STOP_WAITING` | 旧Session、Credential、Command、Result、Event、Artifact、Git操作報告を受け付けない。TaskをWAITINGにし、照合前の外部書込みを止める | Browser再ログイン、Runner再認証、新しいExecutionで照合後に再開 |
| 任意の権限状態 | Role、Capability、Binding、Provider許可の判定が矛盾または未定義 | `STOP_WAITING` | Fail-closedで新しい副作用を止め、Leaseを解放する。Claim・Reservationは状態確認まで維持し、矛盾を自動補正しない | Control Serverの状態再読込、Project AdminまたはSecurity担当の確認 |

権限失効による`WAITING`は「同じAssigneeへ戻せる安全な停止」であり、Task Groupや別Runnerへの自動引き継ぎを意味しない。Projectを退出したUserの他ProjectのSession、Role、Runner Bindingは変更しない。

## 4. 複数Runnerの候補、選択、Binding

Runnerは、Project側のRepository登録とRunner Owner側のローカル許可の両方が有効な場合だけ候補になる。`AVAILABLE`以外、実行枠不足、失効Credential、Project不参加、必要Capability不足のRunnerは候補から除外する。

| 対象 | 候補条件 | Binding時点と原子性 | 候補不成立時の結果 |
| --- | --- | --- | --- |
| Request作成、CLARIFYING、Task Contract Draft | Requester本人の登録済みRunner、SessionとProject権限、Runner Credential、必要なRepositoryアクセスが有効。RequesterがRunnerを明示選択する | Request作成時に`requesterRunnerId`を保存する。選択、権限確認、Bindingを同じ作成Transactionで確定する | 選択Runnerが使えなければRequestをWAITINGにし、理由と操作を表示。他ユーザーのRunnerへ承認前Requestを転送しない |
| TaskのClaim | Task Assignee本人の登録済みRunner、Project Membership、Project Repository Binding、Runner Owner許可、必要Capability、`AVAILABLE`、Taskの実行枠がすべて有効。AssigneeがRunnerを明示選択する | 選択Runnerの再確認、Task Assignee、Claim、Lease、Change Reservation、`runnerId`を一つの受領Transactionで確定する。いずれかが失敗したら全てRollbackする | Claimを成立させず、受領操作をdisabledにする。複数候補から最初・最短・最終接続時刻だけで暗黙選択しない |
| Task GroupのClaim | Groupの全子Taskについて、同一AssigneeがCapability、Repository、Binding、Runner枠を満たす | Assigneeが選択した一つのRunnerへ全子TaskをBindingする。全子TaskのClaim・Lease・Reservationを一つのTransactionで確定し、部分受領を許可しない | 一子でも不成立ならGroup全体を受領不可にし、Task分割またはHuman Gateへ送る。子Taskごとの別Runnerへの暗黙転送をしない |
| Claim成立前のConflict Review | Requesterが選択したRunnerが有効であること | Requester RunnerでReviewを実行し、Runner IDをEvidenceへ記録する | Runner Offlineなら別Runnerへ移さず、WAITINGとして再接続を待つ |
| Claim成立後のConflict Review、再計画、Evidence統合 | Task AssigneeがBindingした同じRunnerが有効であること | Task Assignee Runnerで実行する。別Runnerを使う場合は明示的な新Taskまたは明示引き継ぎとして、Capability・Repository・Evidenceを再確認する | 自動移行せずWAITING。新しいExecutionは同じRunnerの再接続と照合後に作る |
| Binding済みRunnerがOFFLINE、PAUSED、Credential失効 | なし | BindingされたRunner ID、Assignee、Worktree、Claim、ReservationをTaskへ保持し、旧Executionを無効化する | TaskをWAITINGにして別Runnerへ移さない。Runner再接続または再認証後、同じRunnerで新しいExecutionを作る |
| 任意のRunner選択 | 候補が0件、または候補状態に矛盾がある | Binding、Claim、Lease、Reservationを作らない | 理由、解除者、番号付き解除手順を表示し、SupervisorまたはProject Adminへエスカレーション |

選択Runnerが複数ある場合も、ユーザーが`runnerId`を指定しない限りClaimを成立させない。これを固定のTie-breakerとし、Runnerの暗黙の負荷分散や他ユーザーのRunner利用を導入しない。

## 5. Task Groupの全件受領、部分失敗、Cancel、資源解放

Task Groupは同じ成果を一貫して変更する子Taskの集合である。全子Taskを同じAssigneeと明示選択Runnerへ予約し、子Taskの一部だけを別Assigneeへ移さない。

| 現在状態 | Eventと成立条件 | 結果 | Claim・Lease・Reservationと次状態 |
| --- | --- | --- | --- |
| `READY` Group | 全子TaskのCapability、依存、競合、Queue順、Runner枠、Repository Binding、必要Provider許可が再確認で有効 | `CONTINUE` | 全子TaskのClaim、Lease、Change Reservation、Assignee、Runner Bindingを一Transactionで作成。全件成功後だけ受領済みとする |
| `READY` Group | 一子でも条件不成立、状態Version不一致、Runner枠不足 | `REJECT_NO_SIDE_EFFECT` | Groupと全子TaskのClaim・Lease・Reservationを作らない。READYまたは理由付きdisabledを維持し、部分受領を作らない |
| 受領済みGroup | 一子のCommand、Test、AI CLIが失敗し、原因とWorktreeを確認できる | `STOP_WAITING` | Group内の実行中の全Executionへ停止を指示し、各Leaseを無効化する。GroupのClaim、全子TaskのReservation、Assignee、Worktree、既存Artifactは維持し、兄弟Taskを別Userへ移さない |
| 受領済みGroup | 一子の権限失効、Runner切断、Remote結果未確認、検証Snapshot差異 | `STOP_WAITING` | Group内の実行中の全Executionへ停止を指示し、各Leaseを無効化する。Group全体をWAITINGにし、Claim・Reservationは維持する。復旧後も自動再開しない |
| 受領済みGroup | 一子が完了したが他の子Taskが未完了 | `CONTINUE` | 完了子のExecution Leaseは解放するが、GroupのAssignee、未完了子のClaim・Lease・Reservationを維持する。全子Task完了前にGroupをDONEにしない |
| `IN_PROGRESS`、`WAITING`、`REVIEW` Group | 権限を持つUserがCancelし、未確認のGit外部操作またはSnapshot差異がない | `CANCEL` | 全子Executionを無効化し、全子TaskのClaim・Lease・Reservationを一Transactionで解放してGroupをCANCELEDにする。Worktreeは破棄対象として残す |
| `IN_PROGRESS`、`WAITING`、`REVIEW` Group | 一子でもGit外部操作、Remote、PR、検証Snapshotの結果が未確認または不一致 | `CANCEL` | 全Executionを無効化し、ClaimとLeaseを解放する。全子TaskのChange Reservationは保持してGroupをCANCELINGにし、子Task単位のCANCELED確定や部分解放をしない |
| `CANCELING` Group | すべての子TaskのRemote状態を確認できた | `CANCEL` | 「キャンセルする」なら必要なClose、Branch削除、Revertを完了・確認してから全Reservationを一Transactionで解放し、GroupをCANCELEDにする |
| `CANCELING` Group | Remote確認に失敗、または一子でも差異が残る | `STOP_WAITING` | GroupをCANCELINGに保ち、Reservationを全件保持する。新しいCommandや別Runnerへの引き継ぎを開始しない |
| `CANCELING` Group | Task Assigneeが「変更を残す」を選び、通常Workflowへ戻す条件が満たされた | `CONTINUE` | Cancelを取り消し、Reservationを保ったままGroupを通常Workflowへ戻す。影響子Taskは新しいExecutionで再検証し、Groupを自動DONEにしない |
| 任意のGroup状態 | `Claim`、`Lease`、`Reservation`の一部だけを解放する要求 | `REJECT_NO_SIDE_EFFECT` | Group単位の解放Transactionを実行せず、状態を変えない。通常のExecution Lease失効だけは5行目のWAITING規則に従う |
| 任意のGroup状態 | 表にないEvent、子Task状態の矛盾、Group構成の不一致 | `STOP_WAITING` | 全新規副作用を止め、既存Reservationを保持して`GROUP_STATE_INCONSISTENT`を記録する。状態を推測して部分解放しない |

Group Cancel ReviewにHuman Gateの第三の選択肢は設けない。Task Assigneeは「変更を残す」または「キャンセルする」のどちらかを選び、差し戻しや自動再試行の回数・画面文言はB-03の承認前に固定しない。

## 6. 最後のProject AdminとRequesterの離脱

| 現在状態 | Event | 結果 | 副作用と解除 |
| --- | --- | --- | --- |
| ProjectにAdminが一人だけ | そのAdminが自発的に退出・削除を要求 | `REJECT_NO_SIDE_EFFECT` | 退出を確定せず、Membership、Task、Runner Bindingを変更しない。先に既存MemberをProject Adminへ追加する手順を要求する。自動昇格しない |
| ProjectにAdminが一人だけ | アカウント削除、外部Identity失効などでAdminが強制的に失われる | `STOP_WAITING` | Projectを`ADMIN_REQUIRED`として記録し、Admin権限が必要な新規設定、優先順位、Capability変更、承認者変更をdisabledにする。既存Taskは現在のAssignee権限が有効な限り継続可能とし、Adminが必要なGateはWAITINGにする | 運用上の再認証または既存Memberの明示的なAdmin付与。自動昇格しない |
| Requestが未承認、Task Groupが未Claim | RequesterがProjectを退出 | `STOP_WAITING` | Request、Contract、Groupを`REQUESTER_REQUIRED`で保持し、新しいTask・副作用を作らない。Project AdminはCancelを選べるが、別Requesterへ自動置換しない | Requester再参加、Requesterの明示判断、またはProject AdminによるCancel |
| Claim後のTask Group | Requesterが退出したが、承認済みContractに依存する処理がない | `CONTINUE` | Task Assignee、Runner、Claim、Reservationを変更せず、Requester退出をAuditへ記録する | 既存のTask Workflowを継続 |
| Claim後のTask Group | Requester退出によりContract再承認、仕様判断、Evidence確認が必要 | `STOP_WAITING` | 判断に依存する副作用だけを止め、Task Assignee、Worktree、Reservationを維持する。別Requesterや承認者へ自動変更しない | Requester再参加、同じGateへの再提出、またはProject AdminによるCancel |
| Project AdminまたはRequesterの離脱 | 既存Session、Runner Credential、Task状態と別Projectの権限を処理 | `CONTINUE` | 対象Projectだけを再認可し、他ProjectのMembership、Session、Runner Bindingを変更しない | 対象ProjectのBlockerだけを解消 |
| 任意の離脱状態 | 表にない退出Event、最後のAdmin判定とMembership状態の矛盾 | `STOP_WAITING` | Project設定、Task受領、外部書込みを止め、既存TaskのReservationを自動解放しない。状態再読込とProject Admin相当の確認を要求 | 状態を一致させた後、該当表から再判定 |

RequesterまたはHuman Gate承認者の退出は、承認者不在Blockerとして記録する。初期リリースではProject AdminによるHuman Gateの強制担当者変更を行わない。

## 7. AC Coverageと矛盾確認

| 要件 | 対応する表と不変条件 | 検証観点 |
| --- | --- | --- |
| AC-03 二重受領 | 4章Task Claim、5章Group全件受領。Claim・Lease・Reservationは全件成功または全件Rollback | 同一TaskまたはGroupを二人が受領したとき一方だけが成立し、Assigneeと理由を表示する |
| AC-06 Capability | 3章Capability失効、4章候補条件、5章全子TaskEligibility | 一体変更Capability不足、Work Area無効化、対応User不在、分割不可をそれぞれdisabledまたはHuman Gateへ送る |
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
5. Group受領とGroup解放について、一子だけが成功または解放された中間状態を生成しないことを、Transaction境界と否定Testで確認する。
6. B項目を承認した場合は、承認された値と影響先をこの表、要件、Ticket、Testへ反映してから該当Gateを再確認する。承認履歴だけを更新して実装へ進めない。

## 8. 未承認B項目との依存

| B項目 | この表との関係 | 承認前の扱い |
| --- | --- | --- |
| B-01 Service名・Domain | 認証・招待の内部状態判定に依存しない | 表の状態名とProject境界だけを使い、表示名・Domainを固定しない |
| B-02 Capability初期値 | 4章の候補条件と5章の全子TaskEligibilityに影響する | 明示的に保存されたCapabilityだけを使い、未承認の既定値を補わない。初期値が必要なら受領をdisabledにする |
| B-03 Cancel後処理の再試行・文言 | 5章のCancel、CANCELING、Cancel Reviewに影響する | 安全停止、二択、Remote確認、Reservation保持だけを固定し、再試行回数・間隔・上限後の文言を決めない |
| B-04 Artifact保持・暗号化 | 3章のArtifact拒否・Audit、5章の既存Artifact保持に影響する | 送信可否と失効時の停止だけを扱い、容量・保持期間・暗号化・削除方式を決めない |
| B-05 Commit・Push・Draft PR初期値 | 5章のRemote差異とCancel確認に影響する | Project設定が明示的に有効な操作だけを対象とし、通常Projectの未承認既定値を推測しない |
| B-06 Runner配布・Code Signing | 4章の候補Runnerが登録済みであることに影響する | 配布・署名方式を決めず、既存の登録・Credential・Owner許可だけを検査する |
| B-07 VPS・Domain・外部Backup | 状態表のProject境界と外部接続承認に影響する | 外部Resourceを作成・選択・接続せず、表の決定から除外する |
| B-08 Heartbeat・OFFLINE・Lease・停止猶予 | 3章の失効停止、4章のOFFLINE、7章AC-08検証に影響する | 現行要件の閾値を参照するだけに留め、実測前に変更しない。承認値が変わったら表とTest条件を同時に更新する |

## 9. 参照とReview境界

- `AWOP-02-08`、`AWOP-05-07`、`AWOP-05-09`、`AWOP-06-04`、`AWOP-06-06`、`AWOP-06-07`、`AWOP-06-08`、`AWOP-07-06`、`AWOP-07-11`、`AWOP-07-12`、`AWOP-09-01`、`AWOP-09-03`、`AWOP-09-04`は、本表の結果を本番実装へ適用する担当Ticketである。決定表自身は認証、Runner、Task Assignment、Policy Engineを実装しない。
- B-01〜B-08の承認前は、決定責任者、必須Review担当、Project Admin、Requester、Task Assignee、Runner Ownerの責務を入れ替えない。AI WorkerとSupervisorは承認者にならない。
- 実装開始前に、CoordinatorはAC Coverage、表の未定義Event fallback、資源Transaction境界、B依存をReviewする。承認または要件変更があった場合は、変更箇所と検証先を新しいSummaryへ記録する。
