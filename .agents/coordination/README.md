# Development Agent Coordination

この仕組みは、このRepositoryを複数のCoding Agentで開発するためのローカル開発支援である。製品の`requirements/`、本番Task/Execution、Control Server、Local Runnerの仕様ではない。

## 普段使うコマンド

利用者が直接使うのは原則この3つだけとする。

```sh
npm run agents -- start
npm run agents -- status
npm run agents -- stop
```

`start`はWezTermのnative pane機能を使い、次を自動で行う。

1. `.agents/runtime/`を初期化する。
2. Coordinator 1体とWorker 3体を4 paneで起動する。
3. `AWOP_AGENT_ID`を各paneへ自動設定する。
4. Workerは全て`gpt-5.6-luna`で起動し、reasoning effortを`low`/`high`/`max`に分ける。
5. Coordinator/Workerの役割Promptを自動投入する。
6. Coordinator paneをactiveにする。

起動後、利用者はCoordinatorへ通常の日本語で依頼するだけでよい。Task JSON作成、Risk判定、Dispatch、Worker開始、Report、Acceptなどの内部コマンドはCoordinatorとWorkerが自分で実行し、利用者へ要求しない。

## 前提

WezTermとCodex CLIを使用する。

通常はWezTerm内で次を実行するだけでよい。

```sh
npm run agents -- start
```

WezTerm CLIがPATHに無い場合、macOSでは`/Applications/WezTerm.app/Contents/MacOS/wezterm`も自動検出する。特殊な配置の場合だけ明示する。

```sh
AWOP_WEZTERM_COMMAND=/path/to/wezterm npm run agents -- start
```

Workerの基底Commandは既定で`codex`である。Codex互換Executableを明示する必要がある場合だけ、引数を含まないExecutable path/nameを指定する。

```sh
AWOP_BASE_AGENT_COMMAND=/path/to/codex npm run agents -- start
```

各CLIの認証は事前に完了している必要がある。

## 固定構成とReasoning Profile

Agentは次の4つだけを使う。Risk Routingのために子Workerを増やさない。

- `coordinator`: 司令塔。Task分解、Risk判定、割当、依存関係、競合、成果確認、再割当、完了判定を担当する。
- `worker-1`: `gpt-5.6-luna` + `model_reasoning_effort=low`。
- `worker-2`: `gpt-5.6-luna` + `model_reasoning_effort=high`。
- `worker-3`: `gpt-5.6-luna` + `model_reasoning_effort=max`。

WorkerのTask Roleは固定しない。Taskごとに`explore`、`implement`、`review`、`verify`のいずれかをCoordinatorが指定する。一方、Modelは常にLunaで、Riskに応じて選ばれるWorkerのreasoning effortだけが変わる。

## Risk-based routing

Coordinatorは新規Taskを`.agents/runtime/inbox/`へ作成し、通常は次の内部CommandでDispatchする。

```sh
node dist/repository-agents/scripts/agents/risk-dispatch.js <task.json>
```

Task Templateの`risk.level`は通常`AUTO`とする。RoutingはTask内容と`risk.factors`から`LOW`/`HIGH`/`MAX`を判定する。

| Risk | Model | Reasoning effort | Worker |
| --- | --- | --- | --- |
| `LOW` | `gpt-5.6-luna` | `low` | `worker-1` |
| `HIGH` | `gpt-5.6-luna` | `high` | `worker-2` |
| `MAX` | `gpt-5.6-luna` | `max` | `worker-3` |

認証/認可、Credential/Secret、Database Migration、Project分離、Restore/Backup、Production/Release、不​​可逆な外部Writeなどは`MAX`へ引き上げる。Concurrency、Shared Contract、外部Side Effect、広いScope等は`HIGH`へ引き上げる。それ以外の局所的な変更は`LOW`を基本とする。

Risk RoutingはTaskを分割しない。**1 Task = 1 Worker実行**であり、自動的な`implement -> review -> verify`連鎖や子Worker/Sub-Agent生成は行わない。必要なReview/Verifyは独立Taskとして定義し、そのTaskを再度Risk Routingへ通す。

指定profileのWorkerがBUSYなら、別profileへfallbackしてeffortを変えず、Workerが空くまで待つか別Taskを進める。

## 不変条件

1. WorkerはCoordinatorから割り当てられたTaskだけを実行する。
2. Worker同士はTaskを直接依頼、再割当、完了判定しない。追加作業はReportの`followup_requests`でCoordinatorへ返す。
3. 一つのWorkerが同時に持てるActive Taskは一つだけとする。
4. 未完了Task同士で`write_scope`を重複させない。`REPORTED`、`CHANGES_REQUESTED`、`BLOCKED`も、Coordinatorが`ACCEPTED`または`CANCELED`にするまでScopeを保持する。
5. `explore`、`review`、`verify`は読み取り専用とし、Repository変更を報告できない。
6. `implement`は`write_scope`内だけを変更する。Scope外変更が必要なら作業を広げずCoordinatorへ返す。
7. 依存Taskは`ACCEPTED`になるまで後続TaskをDispatchできない。
8. Modelは全WorkerでLuna固定とし、Task Riskによってreasoning effortだけを切り替える。
9. Risk Routingのために子Worker/Sub-Agentを生成しない。
10. 完了判定はCoordinatorだけが行い、Reportだけでなく実際の差分、Acceptance Criteria、Validationを確認する。
11. `.agents/runtime/`は一時的な協調状態であり正本ではない。要件、チケット、ADR、決定記録を上書きしない。
12. 長期的な引き継ぎは既存の`implementation-tasks/summaries/`へ残し、runtime Reportを恒久記録の代用にしない。

## 起動後の流れ

```text
User
  ↓ 通常の依頼
Coordinator
  ↓ Task分解 + Risk判定
Risk Router
  ├─ LOW  → worker-1 / Luna low
  ├─ HIGH → worker-2 / Luna high
  └─ MAX  → worker-3 / Luna max
       ↓ 1 Taskを1 Workerで実行
Coordinator
  ↓ Report・差分・AC・Validation確認
Accept / Changes Requested / Follow-up Task
```

CoordinatorがTaskをDispatchすると、`wezterm cli send-text`で対象Worker paneへ自動通知する。WorkerがReportするとCoordinator paneへ自動通知する。利用者がpane間でTask内容をコピーする必要はない。

## Runtime

Runtimeは`.gitignore`対象の`.agents/runtime/`に作る。

```text
.agents/runtime/
├── state.json
├── session.json
├── inbox/
├── tasks/
├── reports/
└── archive/
```

状態更新はlock fileとatomic renameを使う。同時に3 WorkerがReportしても、`state.json`を直接共同編集しない。

`stop`はAgent用WezTerm paneだけを終了し、Task stateは残す。再度`start`した場合、CoordinatorとWorkerは残ったstateを確認して継続できる。

## status

別paneから次を実行すると、Agent paneと3 Worker、Task状態を確認できる。

```sh
npm run agents -- status
```

各Taskの永続Task JSONには`routing.strategy=risk-effort`、Risk、Luna、reasoning effort、Worker IDが保存される。

## WezTermでの操作

`start`はCoordinator paneをactiveにする。

pane間の移動やtab操作は、普段使っているWezTermのkey bindingをそのまま利用できる。

既存の4 Agent paneが残っている場合、`start`は新しいAgentを増やさずCoordinator paneをactiveにする。paneの一部だけが残る場合は残存paneを終了して4 paneを作り直す。

## 内部Protocol

Task/Report形式は[`templates/task.json`](./templates/task.json)と[`templates/report.json`](./templates/report.json)を使う。通常の新規Taskは`risk-dispatch.js`を入口とし、既存`_dispatch`は復旧・明示的な低レベル操作に残す。

Coordinatorの詳細規約は[`coordinator.md`](./coordinator.md)、Workerは[`worker.md`](./worker.md)を参照する。

## Git / Worktree

3 Workerは同じRepositoryを利用するため、Coordinatorは`write_scope`が重複する実装Taskを同時Dispatchしない。WorkerはTaskに明示されない`git add`、Commit、Pushを行わない。

より強い隔離が必要なTaskでは既存のGit worktreeを利用できるが、通常起動でworktreeを自動生成・削除しない。Branchや統合方式は対象Taskに応じてCoordinatorが決める。
