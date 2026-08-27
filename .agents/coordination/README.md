# Development Agent Coordination

この仕組みは、このRepositoryを複数のCoding Agentで開発するためのローカル開発支援である。製品の`requirements/`、本番Task/Execution、Control Server、Local Runnerの仕様ではない。

## 普段使うコマンド

利用者が直接使うのは原則この3つだけとする。

```sh
npm run agents -- start
npm run agents -- status
npm run agents -- stop
```

`start`はWezTermのnative pane機能を使い、Coordinator 1体とWorker 3体を起動する。起動後、利用者はCoordinatorへ通常の日本語で依頼するだけでよい。Task JSON作成、Risk判定、Route、Worker開始、Report、Acceptなどの内部操作はCoordinatorとWorkerが実行する。

## 固定構成

Agentは次の4つだけを使う。

- `coordinator`: Task分解、Risk判定、割当、依存関係、競合、成果確認、完了判定を担当する。
- `worker-1`: LOW model profile。
- `worker-2`: MEDIUM model profile。
- `worker-3`: HIGH model profile。

Worker内で子Workerを起動しない。1つのTaskはRiskに対応する1つのWorkerで1回だけ実行する。

## Risk-based model routing

新しいTaskはCoordinatorが内部的に`_route <task.json>`へ渡す。Taskの`risk.level`は通常`AUTO`でよく、Goal、Scope、制約と明示`risk.factors`からRiskを評価する。

| Risk | Model profile | Worker | Codex既定モデル |
| --- | --- | --- | --- |
| `LOW` | LOW | `worker-1` | `gpt-5.6-luna` |
| `MEDIUM` | MEDIUM | `worker-2` | `gpt-5.6-terra` |
| `HIGH` | HIGH | `worker-3` | `gpt-5.6-sol` |
| `CRITICAL` | HIGH | `worker-3` | `gpt-5.6-sol` |

RiskによってReview/Verify Taskを自動追加しない。Riskが上がるほど、同じTaskをより強いモデルへRouteするだけである。

認証/認可、Credential/Secret、Database Migration、Project分離、Restore/Backup、本番ReleaseはHard RiskとしてLOWへ落とさない。複数Hard Riskが重なる場合はCRITICALへ引き上げる。

## Model設定

Codexを自動検出した場合は上表のモデルを既定値にする。必要なら環境変数で上書きできる。

```sh
AWOP_AGENT_MODEL_LOW=gpt-5.6-luna \
AWOP_AGENT_MODEL_MEDIUM=gpt-5.6-terra \
AWOP_AGENT_MODEL_HIGH=gpt-5.6-sol \
npm run agents -- start
```

`AWOP_AGENT_COMMAND`に`--model`/`-m`を直接固定しない。Risk routing側でWorkerごとにモデルを付与する。

```sh
AWOP_AGENT_COMMAND=codex npm run agents -- start
```

Custom commandを使う場合は`{model}` placeholderを利用できる。

```sh
AWOP_AGENT_COMMAND='my-agent --model {model}' \
AWOP_AGENT_MODEL_LOW=cheap-model \
AWOP_AGENT_MODEL_MEDIUM=balanced-model \
AWOP_AGENT_MODEL_HIGH=strong-model \
npm run agents -- start
```

Claude Codeを使う場合は既定でLOW/MEDIUM=`sonnet`、HIGH=`opus`を使用する。必要に応じて上記環境変数で明示的に上書きする。

## 不変条件

1. WorkerはCoordinatorから割り当てられたTaskだけを実行する。
2. Worker内で子Workerを起動しない。
3. 1 TaskをRiskを理由にimplement→review→verifyへ自動分割しない。
4. 一つのWorkerが同時に持てるActive Taskは一つだけとする。
5. 未完了Task同士で`write_scope`を重複させない。
6. `explore`、`review`、`verify`は読み取り専用とする。これらのmodeは元Taskが明示的にそのmodeの場合だけ利用する。
7. `implement`は`write_scope`内だけを変更する。
8. 依存Taskは`ACCEPTED`になるまで後続TaskをDispatchできない。
9. 完了判定はCoordinatorだけが行い、Reportだけでなく実際の差分、Acceptance Criteria、Validationを確認する。
10. `.agents/runtime/`は一時的な協調状態であり正本ではない。

## 起動後の流れ

```text
User
  ↓
Coordinator
  ↓ Task分解 + Risk判定
Risk Model Router
  ├─ LOW       → worker-1 / Luna
  ├─ MEDIUM    → worker-2 / Terra
  └─ HIGH/CRIT → worker-3 / Sol
       ↓ 1回だけTask実行
Coordinator
  ↓ 差分・AC・Validation確認
Accept / Changes Requested / Follow-up Task
```

対象Model profileのWorkerがBUSYの場合、そのTaskはそのWorkerが空くまで待つ。別ProfileのWorkerへ能力を下げてFallbackしない。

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

状態更新はlock fileとatomic renameを使う。`stop`はAgent用WezTerm paneだけを終了し、Task stateは残す。

## status

```sh
npm run agents -- status
```

Agent pane、Worker状態、Workerごとの起動モデル、TaskのRisk/Model profileを確認できる。

## 内部Protocol

Task/Report形式は[`templates/task.json`](./templates/task.json)と[`templates/report.json`](./templates/report.json)を使う。通常の新規Taskは`_route`を入口とし、`_dispatch`は復旧・明示低レベル操作向けに残す。

Coordinatorの詳細規約は[`coordinator.md`](./coordinator.md)、Workerは[`worker.md`](./worker.md)を参照する。

## Git / Worktree

3 Workerは同じRepositoryを利用するため、Coordinatorは`write_scope`が重複する実装Taskを同時Dispatchしない。WorkerはTaskに明示されない`git add`、Commit、Pushを行わない。
