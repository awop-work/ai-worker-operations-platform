# Development Agent Coordination

この仕組みは、このRepositoryを複数のCoding Agentで開発するためのローカル開発支援である。製品の`requirements/`、本番Task/Execution、Control Server、Local Runnerの仕様ではない。

AWOPのCoordination Control Planeは、Task、Risk/Complexity、依存関係、`write_scope`、Report、Acceptanceを管理する。Taskを実際に実行するExecution PlaneはClassicとNativeの2方式を持つ。

## 実行方式

### Classic mode（既定）

```sh
npm run agents -- start
npm run agents -- status
npm run agents -- stop
```

`start`はWezTermのnative pane機能を使い、Coordinator 1体と固定Worker host 3体を起動する。Coordinator paneは対話型Codex Sessionを保持し、各Worker hostはTaskを受信するたびに`codex exec`を1回だけ起動する。

Worker modelは`gpt-5.6-luna`に固定し、TaskごとにRisk + Complexity Routingで確定したreasoning effortを渡す。Worker pane自体はTask単位で再生成しない。

### Native Subagents mode（pilot）

```sh
npm run agents -- start-native
```

`start-native`は固定Worker paneを作らず、現在のTerminalでCoordinator用Codex Sessionを一つ起動する。CoordinatorはCodex Native SubagentsをExecution engineとして使用する。

Native modeでもAWOP上の論理Worker slotは`worker-1`、`worker-2`、`worker-3`の3つだけとする。Native Agent thread IDはAWOP Worker IDとして永続化しない。

Codexの同時Agent上限はroot Coordinatorを含むため、Native modeでは`features.multi_agent_v2.max_concurrent_threads_per_session=4`を起動時overrideとして渡し、最大3つの子Agentを並行実行できるようにする。

Native modeの詳細Protocolは[`native-subagents.md`](./native-subagents.md)を参照する。

Native modeは現時点ではClassic modeを置換しない。Native Agentは同じfilesystem/CWDを共有し、Codex側のNative spawn/model/message deliveryにもversion依存があるため、Task単位の`codex exec` fallbackを維持する。プロセス単位の環境分離や外部実行Targetのpreflightが必要なTaskは、利用中のNative runtimeで同等の強制境界を確認できない限りClassic executionを優先する。

## 利用者との境界

起動後、利用者はCoordinatorへ通常の日本語で依頼するだけでよい。Task JSON作成、Risk/Complexity判定、Worker選択、effort選択、Dispatch、Native spawn、Report、Acceptなどの内部操作を利用者へ要求しない。

## 前提

- Node.js / npmはRepositoryの固定Versionを使う。
- Codex CLIが認証済みであること。
- Classic modeではWezTermを使用する。
- Native modeでは使用中のCodex CLIがMulti-Agent V2、`spawn_agent`、`fork_turns`、model / reasoning overrideをサポートすること。

Classic modeでWezTerm CLIがPATHに無い場合、macOSでは`/Applications/WezTerm.app/Contents/MacOS/wezterm`も自動検出する。特殊な配置の場合だけ`AWOP_WEZTERM_COMMAND`を指定する。

Task単位のClassic executionに使うCodex executableは既定で`codex`である。Codex互換Executableを明示する必要がある場合だけ、引数を含まないExecutable path/nameを`AWOP_BASE_AGENT_COMMAND`へ指定する。

## 論理構成

SchedulableなAgent IDは次の4つだけを使う。

- `coordinator`: Task分解、Risk/Complexity判定、割当、依存関係、競合、成果確認、完了判定を担当する。
- `worker-1`: 論理Worker slot。
- `worker-2`: 論理Worker slot。
- `worker-3`: 論理Worker slot。

Worker番号にRiskや専門Roleを固定しない。空いているWorkerへTaskを割り当て、そのTask executionだけに必要なreasoning effortを渡す。一つのWorkerはActive Taskを一つだけ持つ。

Classic modeでは各論理Worker slotに固定Worker host paneが対応する。Native modeではTaskごとに一時Native Subagentを生成し、そのexecutionを論理Worker slotへ対応付ける。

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

RoutingはTaskを分割しない。**1 Task attempt = 1論理Worker上の1 execution**を基本とする。必要なReview/Verifyは通常の独立Taskとして定義し、そのTask自身を同じRoutingへ通す。

## Classic execution

Dispatch時は現在IDLEなWorkerを選び、Task JSONへRouting metadataを記録する。Worker hostはRuntime stateを監視し、`ASSIGNED`を`IN_PROGRESS`へ遷移させた後、そのTask専用の`codex exec`を起動する。

```text
User
  ↓
Coordinator
  ↓ Task分解 + Risk/Complexity判定
Reasoning Router
  ↓ IDLE Workerを選択
Fixed Worker host
  ↓ ASSIGNED -> IN_PROGRESS
  ↓ codex exec --model gpt-5.6-luna -c model_reasoning_effort=...
  ↓ structured final result
Worker host
  ↓ Coordination Reportへ変換して_report
Coordinator
  ↓ Report・差分・AC・Validation確認
Accept / Changes Requested / Follow-up Task
```

Worker hostは`--output-schema`と`--output-last-message`を使ってstructured resultを受け取る。正常なresultを返さない場合や非0終了時も、Hostが`blocked` Reportを生成してCoordinatorへ戻す。

## Native execution

Native modeでもRisk Routerと既存`_dispatch`までの処理は同じである。その後、Coordinatorが割当済みWorkerについて`_native-prepare`を実行する。

```sh
npm run agents -- _native-prepare worker-1
```

AdapterはTaskを`IN_PROGRESS`へ進め、`fork_turns="none"`、model、reasoning effort、Task message、result schema/pathをJSONで返す。Coordinatorはその値でNative `spawn_agent`を直接呼ぶ。

Subagentはresult JSONを指定Pathへ書き、Coordinatorは終了後に次を実行する。

```sh
npm run agents -- _native-submit worker-1
```

Native executionが成立しない場合、Repository差分を確認して安全に継続できるときだけ次を使う。

```sh
npm run agents -- _native-fallback worker-1
```

fallbackは再Dispatchせず、同じTask attempt・routing metadata・現在のRepository状態から1回のClassic `codex exec`へ継続する。

## Report handoff

Execution engineに関係なく、Coordination Reportには`result`、`summary`、`changed_paths`、`validation`、`findings`、`followup_requests`、`summary_ref`を含める。

Task executionが終了しても、Coordinatorが実差分、Acceptance Criteria、Validationを確認するまでTaskを`ACCEPTED`にしない。

## 不変条件

1. SchedulableなAgent IDは`coordinator`、`worker-1`、`worker-2`、`worker-3`だけとする。
2. Worker同士はTaskを直接依頼、再割当、完了判定しない。
3. 一つのWorkerが同時に持てるActive Taskは一つだけとする。
4. 未完了Task同士で`write_scope`を重複させない。
5. `explore`、`review`、`verify`は読み取り専用とする。
6. `implement`は`write_scope`内だけを変更する。
7. 依存Taskは`ACCEPTED`になるまで後続TaskをDispatchできない。
8. Modelは常に`gpt-5.6-luna`。Taskごとに切り替えるのはreasoning effortだけとする。
9. LOW Riskだけを理由に通常Taskをlow effortへ落とさない。
10. 一つのTask executionからさらにWorker/Sub-Agentを生成しない。
11. 完了判定はCoordinatorだけが行う。
12. `implementation-tasks/runtime/`は一時的な協調状態であり正本ではない。
13. 長期的な引き継ぎは既存の`implementation-tasks/summaries/`へ残す。
14. Native modeでは`fork_turns="none"`を必須とする。
15. Native Agentのfinal statusだけでAWOP Taskを完了扱いしない。

## Runtime

Runtimeは`.gitignore`対象の`implementation-tasks/runtime/`に作る。

```text
implementation-tasks/runtime/
├── state.json
├── session.json
├── inbox/
├── tasks/
├── reports/
├── worker-host/
├── native-subagents/
└── archive/
```

Classic modeの`worker-host/`にはattemptごとのstructured-output schema、Codex final result、Host生成Reportを診断用に残す。Native modeの`native-subagents/`にはattemptごとのresult schema、result JSON、Native metadata、Adapter生成Reportを残す。

`implementation-tasks/runtime/`は一時状態でありCommitしない。

## Git / Worktree

3 Workerは同じRepositoryを利用するため、Coordinatorは`write_scope`が重複する実装Taskを同時Dispatchしない。WorkerはTaskに明示されない`git add`、Commit、Pushを行わない。

Native Subagentsも同じworking directoryを共有するため、この制約はNative modeでも変わらない。
