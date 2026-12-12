# Task受領とTask Group

[要件定義目次](../requirements-draft.md)

## Task受領フロー

```mermaid
flowchart TB
    READY["READY Task"]
    SELECT["ユーザーがWebまたはAI CLIで受領を選択"]
    CHECK{"明示Assignee・Membership・Role／Permission・<br/>依存関係・競合・Queue順・Runner枠を満たすか"}
    DISABLED["受領をdisabled<br/>理由と解除手順を表示"]
    LOCK["Claim・Lease・Change Reservationを確保"]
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

初期リリースでは、ユーザーがDashboardまたは自分のLocal Runner上で開いた認証済みAI CLIからTaskを選んで受領する。CLIには本人へ明示的に割り当てられたTaskと着手可否・解除条件を表示し、通知を受け取っただけで自動受領しない。WebとCLIの受領操作は同じTaskに対する同じ操作として扱う。

Taskを受領可能にする前に、Project AdminまたはMemberがTaskへ明示Assigneeを設定する。Assigneeが未設定のTaskは受領できない。

Webで認証済み利用者本人を担当者として選択し保存した場合、その明示操作を自己割当と受領の意思として扱い、同じ操作で受領を完了する。本人以外への割当や未割当への変更は割当だけとし、他人の受領意思を代行しない。本人が既に担当者でも、未受領なら同じ入口から受領できる。Webは自己割当の保存前に受領・実行開始を伴うことを表示する。自己割当と受領は同一Transactionで確定し、受領条件を満たさない場合は担当変更を含めて確定せず、理由と解除手順を表示する。再送・CLIとの競合で二重受領や二重実行を起こさない。既に開始済みのTaskやWAITINGの再開を担当者保存で暗黙に実行しない。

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

子Taskの受領、Claim、Lease、Runner Bindingは子Taskごとに行う。Groupを理由にした暗黙の一括割当や、未割当子Taskの受領は行わない。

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

再開可能になったTaskはWAITINGのまま「再開可能」と表示する。

Task AssigneeがWebアプリケーションまたは受領したAI CLIの対話Sessionから明示的に再開すると、新しいExecutionを作成してIN_PROGRESSへ移す。どちらの入口でもControl Serverが同じ再開条件を再確認する。

サービス全体の候補選択はProject間の公平性を持つSchedulerで行い、一つのProjectの高負荷が他Projectの候補を飢餓状態にしない。Project内では既存のFIFO、依存関係、Conflict、Change Reservationを維持する。Heartbeat、Cancel、Lease失効、safe stop、Execution Result／Report受領は、新しいTaskや解析・Map・Artifact処理に先立つ予約容量または分離Queueで処理し、受理済み操作を黙って捨てない。
