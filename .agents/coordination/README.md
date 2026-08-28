# Development Agent Coordination

この仕組みは、このRepositoryを複数のCoding Agentで開発するためのローカル開発支援である。製品の`requirements/`、本番Task/Execution、Control Server、Local Runnerの仕様ではない。

## 普段使うコマンド

利用者が直接使うのは原則この3つだけとする。

```sh
npm run agents -- start
npm run agents -- status
npm run agents -- stop
```

`start`はWezTermのnative pane機能を使い、Coordinator 1体とWorker 3体を起動する。Coordinator paneは対話型Codex Sessionを保持し、3つのWorker paneは固定Worker hostとして常駐する。Worker hostはTaskを受信するたびに`codex exec`を1回だけ起動し、Routingで確定したreasoning effortを`gpt-5.6-luna`へ渡す。effort変更のためにWorker paneをkill／再作成しない。

起動後、利用者はCoordinatorへ通常の日本語で依頼するだけでよい。Task JSON作成、Risk/Complexity判定、Worker選択、effort選択、Dispatch、Report、Acceptなどの内部操作を利用者へ要求しない。

## 前提

WezTermとCodex CLIを使用する。

```sh
npm run agents -- start
```

WezTerm CLIがPATHに無い場合、macOSでは`/Applications/WezTerm.app/Contents/MacOS/wezterm`も自動検出する。特殊な配置の場合だけ`AWOP_WEZTERM_COMMAND`を指定する。

WorkerがTaskごとに起動するCodex executableは既定で`codex`である。Codex互換Executableを明示する必要がある場合だけ、引数を含まないExecutable path/nameを`AWOP_BASE_AGENT_COMMAND`へ指定する。

## 固定構成

Agentは次の4つだけを使う。Routingのために子Worker/Sub-Agentを増やさない。

- `coordinator`: 対話型Codex。Task分解、Risk/Complexity判定、割当、依存関係、競合、成果確認、完了判定を担当する。
- `worker-1`: 固定Worker host。TaskごとにLunaの`codex exec`を起動する。
- `worker-2`: 固定Worker host。TaskごとにLunaの`codex exec`を起動する。
- `worker-3`: 固定Worker host。TaskごとにLunaの`codex exec`を起動する。

Worker番号にRiskや専門Roleを固定しない。空いているWorkerへTaskを割り当て、そのTask executionだけに必要なreasoning effortを渡す。pane IDとpane配置は`start`から`stop`まで維持する。

## Risk + Complexity reasoning routing

Coordinatorは新規Taskを`implementation-tasks/runtime/inbox/`へ作成し、通常は次の内部CommandでDispatchする。

```sh
node dist/repository-agents/scripts/agents/risk-dispatch.js <task.json>
```

Task Templateでは通常、`risk.level=AUTO`、`reasoning.effort=AUTO`を使う。

### Complexityから基本effortを選ぶ

| Complexity | 基本reasoning effort |
| ---------- | -------------------- |
| `SIMPLE`   | `low`                |
| `STANDARD` | `medium`             |
| `COMPLEX`  | `high`               |
| `EXTREME`  | `max`                |

通常の局所実装・調査は`STANDARD / medium`を既定とする。明確な文書・文言・局所的な機械修正だけを`SIMPLE / low`へ落とす。複数依存、広いScope、多数のAC/Validation、Integration、Lifecycle、State Machine、Reconcile、Migration、Rollback等は`COMPLEX`以上へ引き上げる。

必要な場合は`reasoning.effort`へ`low` / `medium` / `high` / `max`を明示できる。ただしSafety Riskの下限を下回ることはできない。

### Riskは安全下限を決める

RiskはTaskの難しさではなく、安全境界・失敗時影響・外部副作用を表す。

代表的な判定:

- `MAX`: 認証/認可、Credential/Secret、Database Migration、Project/Tenant分離、Restore/Backup、Production/Release、不可逆な外部Write。
- `HIGH`: Concurrency、Idempotency、State Machine、Shared/API Contract、外部Side Effect、Coordination Protocol。
- `MEDIUM`: Risk factorはあるがHIGH/MAX境界ではない変更、または広い`write_scope`。
- `LOW`: 上記Safety Riskに該当しないTask。

| Risk     | reasoning effortの下限 |
| -------- | ---------------------- |
| `LOW`    | `low`                  |
| `MEDIUM` | `medium`               |
| `HIGH`   | `high`                 |
| `MAX`    | `high`                 |

このため、`LOW Risk + COMPLEX = high`、`MAX Risk + STANDARD = high`、`MAX Risk + EXTREME = max`になる。**MAX Riskだけを理由にmaxへ固定しない。**

新規Taskは`routing_version=2`として、Risk、Complexity、reasoning request、最終reasoning effort、Worker IDを`routing` metadataへ保存する。旧runtime Taskのversion 1 metadataは復旧互換として読み取る。

RoutingはTaskを分割しない。**1 Task = 1 Worker host上の1回の`codex exec`**を基本とし、自動的な`implement -> review -> verify`連鎖や子Worker/Sub-Agent生成は行わない。必要なReview/Verifyは通常の独立Taskとして定義し、そのTask自身を同じRoutingへ通す。

Dispatch時は現在IDLEなWorkerを選び、Task JSONへRouting metadataを記録する。Worker hostはRuntime stateを監視し、`ASSIGNED`を`IN_PROGRESS`へ遷移させた後、そのTask専用の`codex exec`を起動する。

## Report handoff

Worker hostはTask lifecycleだけでなくReport提出も所有する。Task内の`codex exec`へ`_report`を実行させず、`--output-schema`と`--output-last-message`を使ってstructured final resultを受け取る。

structured resultには`result`、`summary`、`changed_paths`、`validation`、`findings`、`followup_requests`、`summary_ref`を含める。Hostが正しい`task_id`と`worker_id`を付与してCoordination Reportを生成し、`_report`を実行する。

`codex exec`が正常終了してもstructured resultを返さない場合、無効JSONを返した場合、非0終了した場合、または生成されたReportがScope validationを通らない場合は、Hostが`blocked` Reportを生成して提出する。TaskをReport未提出の`IN_PROGRESS`や`CANCELED`へ暗黙移行させず、Coordinatorが実差分を確認できる状態へ戻す。

## 不変条件

1. WorkerはCoordinatorから割り当てられたTaskだけを実行する。
2. Worker同士はTaskを直接依頼、再割当、完了判定しない。
3. 一つのWorkerが同時に持てるActive Taskは一つだけとする。
4. 未完了Task同士で`write_scope`を重複させない。
5. `explore`、`review`、`verify`は読み取り専用とする。
6. `implement`は`write_scope`内だけを変更する。
7. 依存Taskは`ACCEPTED`になるまで後続TaskをDispatchできない。
8. Modelは常にLuna。Taskごとに切り替えるのはreasoning effortだけとする。
9. LOW Riskだけを理由に通常Taskをlow effortへ落とさない。
10. Routingのために子Worker/Sub-Agentを生成しない。
11. Worker paneはTask単位で再生成しない。TaskごとのCodex processだけを生成・終了する。
12. Worker hostがReport handoffを完了する。Task内CodexはCoordination commandを直接実行しない。
13. 完了判定はCoordinatorだけが行う。
14. `implementation-tasks/runtime/`は一時的な協調状態であり正本ではない。
15. 長期的な引き継ぎは既存の`implementation-tasks/summaries/`へ残す。

## 起動後の流れ

```text
User
  ↓
Coordinator (interactive Codex)
  ↓ Task分解 + Risk/Complexity判定
Reasoning Router
  ├─ Complexity → 基本 effort
  └─ Safety Risk → effort下限
  ↓ IDLE Workerを選択
Fixed Worker host pane
  ↓ ASSIGNED -> IN_PROGRESS
  ↓ codex exec --model gpt-5.6-luna -c model_reasoning_effort=...
  ↓ Task実行 + structured final result
Worker host
  ↓ ResultをCoordination Reportへ変換して_report
  ↓ REPORTED / BLOCKED + Worker IDLE
Fixed Worker host pane
  ↓ 次Taskを待機（paneは同じ）
Coordinator
  ↓ Report・差分・AC・Validation確認
Accept / Changes Requested / Follow-up Task
```

## Runtime / status

Runtimeは`.gitignore`対象の`implementation-tasks/runtime/`に作る。

```text
implementation-tasks/runtime/
├── state.json
├── session.json
├── inbox/
├── tasks/
├── reports/
├── worker-host/
└── archive/
```

`session.json`には固定4 paneのIDとWorker execution modeを保持する。Task JSONにはRouting metadataを保存する。`worker-host/`にはattemptごとのstructured-output schema、Codex final result、Host生成Reportを診断用に残す。`npm run agents -- status`では固定paneの状態とCoordination Task状態を確認できる。

`stop`はAgent用WezTerm paneだけを終了し、Task stateは残す。Worker hostが再起動され、Taskがすでに`IN_PROGRESS`なら、同じattemptをRepository状態から復旧して再度`codex exec`で継続できる。

## 内部Protocol

Task/Report形式は[`templates/task.json`](./templates/task.json)と[`templates/report.json`](./templates/report.json)を使う。通常の新規Taskは`risk-dispatch.js`を入口とし、既存`_dispatch`は復旧・明示的な低レベル操作に残す。

Coordinatorの詳細規約は[`coordinator.md`](./coordinator.md)、Workerは[`worker.md`](./worker.md)を参照する。

## Git / Worktree

3 Workerは同じRepositoryを利用するため、Coordinatorは`write_scope`が重複する実装Taskを同時Dispatchしない。WorkerはTaskに明示されない`git add`、Commit、Pushを行わない。
