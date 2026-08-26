# Task受領とTask Group

[要件定義目次](../requirements-draft.md)

## Task受領フロー

```mermaid
flowchart TB
    READY["READY Task"]
    SELECT["ユーザーが受領を選択"]
    CHECK{"Capability・依存関係・競合・<br/>Queue順・Runner枠を満たすか"}
    DISABLED["受領をdisabled<br/>理由と解除手順を表示"]
    LOCK["Claim・Lease・Change Reservationを確保"]
    GROUP{"Task Groupか"}
    CHILDREN["子Taskを同じAssigneeへ予約"]
    RUN["Task AssigneeのRunnerで実行"]

    READY --> SELECT --> CHECK
    CHECK -->|満たさない| DISABLED
    CHECK -->|満たす| LOCK --> GROUP
    GROUP -->|はい| CHILDREN --> RUN
    GROUP -->|いいえ| RUN
```

## 9. Task受領とTask Group <!-- awop-requirement-id: REQ-06-09 -->

### 9.1 手動受領

初期リリースでは、ユーザーがDashboardからTaskを選んで受領する。

Control Serverは受領時にCapability、依存関係、競合、Queue順、Runnerの空き枠を再確認し、Claim、Lease、Change Reservationを確保して二重受領を防ぐ。

Taskを受領したユーザーがTask Assigneeになる。

TaskはTask AssigneeのRunnerで実行する。

### 9.2 Task Group

同じ成果を一貫して変更する必要があるTaskは、Task Groupとして扱える。

同一Repositoryで一つのImplementation Taskにまとめられる場合、過度に分割しない。

RepositoryまたはWorktreeを分ける必要がある場合、同じTask Group内の子Taskとして管理する。

Task Groupを受領したユーザーが子Taskも担当する。

子Taskはそのユーザーへ予約し、他ユーザーには理由付きでdisabledとして表示する。

### 9.3 依存関係と担当方針

| 関係 | 担当方針 |
| --- | --- |
| 一体変更 | 対応Capabilityを持つユーザーにTask Groupを許可 |
| 同一担当が効率的 | 同一担当を推奨するが、契約が固定できれば分割可能 |
| 順序依存 | 前後のTaskを別ユーザーが担当可能 |
| 仕様競合 | 解決まで受領不可 |

対応Capabilityを持つユーザーが存在しても、一体変更Task Groupの採用を強制しない。

Supervisorは変更のまとまり、Taskの大きさ、API契約、チーム構成を見てTask Groupまたは分割を選ぶ。

該当ユーザーがいない場合、SupervisorはAPI契約などの安定した境界を先に定義し、Taskを安全に分割する。

変更を安全に分割できない場合、Task Groupの制約を外さずHuman Gateへ送る。

### 9.4 待機中のTask

完全に停止したWAITING TaskはRunnerの実行枠を消費しない。

Task AssigneeとTask専用Worktreeは維持する。

他ユーザーの承認または回答を待っている場合、Task Assigneeは別の競合しないTaskを受領できる。

Task Assignee自身の操作待ち、または待機理由が解消して再開可能になった場合、新しいTaskを受領できない。

別Taskを実行中に待機理由が解消しても、現在のTaskを強制停止しない。

現在のTaskが終了した後、一時停止していたTaskの再開を優先する。

依存Taskが完了した後、Control Serverは競合と最新Baselineを再確認して、一時停止したTaskを再開可能にする。

再開可能になったTaskはWAITINGのまま「再開可能」と表示する。

Task AssigneeがWebアプリケーションから再開すると、新しいExecutionを作成してIN_PROGRESSへ移す。
