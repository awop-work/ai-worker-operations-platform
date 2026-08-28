# Development Agent Coordination

この仕組みは、このRepositoryを複数のCoding Agentで開発するためのローカル開発支援である。製品の`requirements/`、本番Task/Execution、Control Server、Local Runnerの仕様ではない。

## 普段使うコマンド

利用者が直接使うのは原則この3つだけとする。

```sh
npm run agents -- start
npm run agents -- status
npm run agents -- stop
```

`start`はWezTermのnative pane機能を使い、Coordinator 1体とWorker 3体を起動する。Coordinator paneは対話型Codex Sessionを保持し、3つのWorker paneは固定Worker hostとして常駐する。Worker hostはTaskを受信するたびに`codex exec`を1回だけ起動し、TaskのRiskに応じて`gpt-5.6-luna`のreasoning effortを`low` / `medium` / `high` / `max`から選ぶ。effort変更のためにWorker paneをkill／再作成しない。

起動後、利用者はCoordinatorへ通常の日本語で依頼するだけでよい。Task JSON作成、Risk判定、Worker選択、effort選択、Dispatch、Report、Acceptなどの内部操作を利用者へ要求しない。

## 前提

WezTermとCodex CLIを使用する。

```sh
npm run agents -- start
```

WezTerm CLIがPATHに無い場合、macOSでは`/Applications/WezTerm.app/Contents/MacOS/wezterm`も自動検出する。特殊な配置の場合だけ`AWOP_WEZTERM_COMMAND`を指定する。

WorkerがTaskごとに起動するCodex executableは既定で`codex`である。Codex互換Executableを明示する必要がある場合だけ、引数を含まないExecutable path/nameを`AWOP_BASE_AGENT_COMMAND`へ指定する。

## 固定構成

Agentは次の4つだけを使う。Risk Routingのために子Worker/Sub-Agentを増やさない。

- `coordinator`: 対話型Codex。Task分解、Risk判定、割当、依存関係、競合、成果確認、完了判定を担当する。
- `worker-1`: 固定Worker host。TaskごとにLunaの`codex exec`を起動する。
- `worker-2`: 固定Worker host。TaskごとにLunaの`codex exec`を起動する。
- `worker-3`: 固定Worker host。TaskごとにLunaの`codex exec`を起動する。

Worker番号にRiskや専門Roleを固定しない。空いているWorkerへTaskを割り当て、そのTask executionだけに必要なreasoning effortを渡す。pane IDとpane配置は`start`から`stop`まで維持する。

## Risk-based reasoning routing

Coordinatorは新規Taskを`.agents/runtime/inbox/`へ作成し、通常は次の内部CommandでDispatchする。

```sh
node dist/repository-agents/scripts/agents/risk-dispatch.js <task.json>
```

Task Templateの`risk.level`は通常`AUTO`とする。RoutingはTaskのGoal、Acceptance Criteria、Context、Constraints、read/write scopeと明示`risk.factors`からRiskを判定する。

| Risk | Model | Reasoning effort |
| --- | --- | --- |
| `LOW` | `gpt-5.6-luna` | `low` |
| `MEDIUM` | `gpt-5.6-luna` | `medium` |
| `HIGH` | `gpt-5.6-luna` | `high` |
| `MAX` | `gpt-5.6-luna` | `max` |

代表的な判定:

- `MAX`: 認証/認可、Credential/Secret、Database Migration、Project/Tenant分離、Restore/Backup、Production/Release、不可逆な外部Write。
- `HIGH`: Concurrency、Idempotency、State Machine、Shared/API Contract、外部Side Effect、Coordination Protocol。
- `MEDIUM`: Risk factorはあるがHIGH/MAX境界ではない変更、または広い`write_scope`。
- `LOW`: 局所的な変更、文書、狭いTest修正など。

明示Riskは自動判定より上げるために使えるが、自動推定された安全境界を下げない。

Risk RoutingはTaskを分割しない。**1 Task = 1 Worker host上の1回の`codex exec`**を基本とし、自動的な`implement -> review -> verify`連鎖や子Worker/Sub-Agent生成は行わない。必要なReview/Verifyは通常の独立Taskとして定義し、そのTask自身を再びRisk Routingへ通す。

Dispatch時は現在IDLEなWorkerを選び、Task JSONへ`routing.strategy=risk-effort`、Risk、Luna、reasoning effort、Worker IDを記録する。Worker hostはRuntime stateを監視し、`ASSIGNED`を`IN_PROGRESS`へ遷移させた後、そのTask専用の`codex exec`を起動する。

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
8. Modelは常にLuna。Task Riskで切り替えるのはreasoning effortだけとする。
9. Risk Routingのために子Worker/Sub-Agentを生成しない。
10. Worker paneはTask単位で再生成しない。TaskごとのCodex processだけを生成・終了する。
11. Worker hostがReport handoffを完了する。Task内CodexはCoordination commandを直接実行しない。
12. 完了判定はCoordinatorだけが行う。
13. `.agents/runtime/`は一時的な協調状態であり正本ではない。
14. 長期的な引き継ぎは既存の`implementation-tasks/summaries/`へ残す。

## 起動後の流れ

```text
User
  ↓
Coordinator (interactive Codex)
  ↓ Task分解 + Risk判定
Risk Router
  ├─ LOW    → Luna / low
  ├─ MEDIUM → Luna / medium
  ├─ HIGH   → Luna / high
  └─ MAX    → Luna / max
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

Runtimeは`.gitignore`対象の`.agents/runtime/`に作る。

```text
.agents/runtime/
├── state.json
├── session.json
├── inbox/
├── tasks/
├── reports/
├── worker-host/
└── archive/
```

`session.json`には固定4 paneのIDとWorker execution modeを保持する。Task JSONには`routing.strategy=risk-effort`、Risk、Luna、reasoning effort、選択Worker IDを保存する。`worker-host/`にはattemptごとのstructured-output schema、Codex final result、Host生成Reportを診断用に残す。`npm run agents -- status`では固定paneの状態とCoordination Task状態を確認できる。

`stop`はAgent用WezTerm paneだけを終了し、Task stateは残す。Worker hostが再起動され、Taskがすでに`IN_PROGRESS`なら、同じattemptをRepository状態から復旧して再度`codex exec`で継続できる。

## 内部Protocol

Task/Report形式は[`templates/task.json`](./templates/task.json)と[`templates/report.json`](./templates/report.json)を使う。通常の新規Taskは`risk-dispatch.js`を入口とし、既存`_dispatch`は復旧・明示的な低レベル操作に残す。

Coordinatorの詳細規約は[`coordinator.md`](./coordinator.md)、Workerは[`worker.md`](./worker.md)を参照する。

## Git / Worktree

3 Workerは同じRepositoryを利用するため、Coordinatorは`write_scope`が重複する実装Taskを同時Dispatchしない。WorkerはTaskに明示されない`git add`、Commit、Pushを行わない。
