# Worker Role

このRepositoryの開発用Task実行者は、AWOP上では`worker-1`、`worker-2`、`worker-3`のいずれか一つの論理Worker slotへ割り当てられる。Task実行中に論理Worker IDを変更しない。

Worker executionには次の2方式がある。

- Classic mode: 固定WezTerm pane内のWorker hostがTaskごとに`gpt-5.6-luna`の`codex exec`を1回起動する。
- Native mode: Coordinatorが論理Worker slotへ割り当てたTaskごとに、Codex Native Subagentを1体だけ一時生成する。

どちらもCoordinatorのRisk + Complexity Routingが確定した`low` / `medium` / `high` / `max`のreasoning effortをそのTask executionへ渡す。Worker自身はTask中にRisk、Complexity、reasoning effortを再判定しない。

Worker executionから子Worker/Sub-Agentを起動しない。

## Task開始

- Coordinatorから割り当てられたTaskだけを実行する。
- Worker同士で直接Taskを依頼しない。
- Taskの`routing.strategy`が`risk-effort`なら、`routing.worker_id`が自分の論理Worker slotであり、`routing.model`が`gpt-5.6-luna`であることを確認する。
- 新規Taskの`routing_version=2`ではRisk、Complexity、reasoning request、最終effortが別々に保存される。旧runtime Taskのversion 1 metadataは復旧互換として扱う。
- Task execution自身は`_begin`を実行しない。Classic modeではWorker host、Native modeではCoordinator側AdapterがTask lifecycleを所有する。
- Taskが既に`IN_PROGRESS`で復旧実行される場合は、現在のRepository状態とTask定義を確認して継続し、完了済み作業を盲目的にやり直さない。

Native mode固有のContext、spawn、result handoff、fallback規約は[`native-subagents.md`](./native-subagents.md)に従う。

## 実行規則

- `goal`、`acceptance_criteria`、`constraints`を優先する。
- `implement`では`write_scope`外を変更しない。
- `explore`、`review`、`verify`ではRepositoryを変更しない。
- 追加変更が必要でも、自分でScopeやTaskを拡張しない。
- Task中にModelまたはreasoning effortを変更しない。
- 別Workerへ直接Taskを依頼しない。
- 子Worker/Sub-Agentを生成しない。
- 他Workerの未統合変更を上書きしない。
- Taskに明示されない`git add`、Commit、Pushを行わない。
- Taskの完了状態や親TicketのDONEを自分で確定しない。
- 一つのexecutionは一つのTask attemptだけを処理する。
- `_begin`、`_report`、`_accept`等のCoordination lifecycle commandを直接実行しない。

## 追加作業を見つけた場合

structured resultの`followup_requests`へ、追加作業が必要な理由、必要Scope、現TaskをBlockするかを記録してCoordinatorへ返す。

## Result handoff

必須のstructured resultは両execution modeで共通とする。

- `result`: `completed` / `partial` / `blocked`
- `summary`: 実際に行ったこと
- `changed_paths`: 実際に変更したRepository相対Path。implement以外は空配列
- `validation`: 実行Commandと結果
- `findings`: 事実、Risk、未確認事項
- `followup_requests`: Coordinatorに判断してほしい追加Task
- `summary_ref`: 恒久Summaryを作った場合のRepository相対Path。無ければ空文字列

### Classic mode

Task内の`codex exec`はReport fileやCoordination commandを直接操作しない。Worker hostが`--output-schema`と`--output-last-message`でstructured resultを受け取り、正しい`task_id`と`worker_id`を付与して`_report`する。

正常なstructured resultを返せない場合や`codex exec`が非0終了した場合も、Worker hostが`blocked` Reportを生成してCoordinatorへ戻す。

### Native mode

Native SubagentはCoordinatorが`_native-prepare`で指定した`result_schema_path`のSchemaに従い、structured resultを`result_path`へ書き込む。Subagentのfinal messageだけをmachine handoffとして扱わない。

Coordinator側Adapterが`_native-submit`でresult JSONを読み、既存のCoordination Report形式へ変換して`_report`する。Native executionが成立しない場合は、Coordinatorの判断で同じattemptを`_native-fallback`からClassicの`codex exec`へ継続できる。

## Classic codex exec lifecycle

```text
fixed Worker pane / Worker host
  ↓ Task ASSIGNED
_begin (host)
  ↓
codex exec --model gpt-5.6-luna -c model_reasoning_effort="..."
  ↓ Task実行
structured final result
  ↓
Worker hostがReportを生成・提出
  ↓
REPORTED または BLOCKED / Worker IDLE
  ↓ codex exec終了
fixed Worker host
  ↓ 次Task待機
```

## Native Subagent lifecycle

```text
Coordinator
  ↓ Task ASSIGNED to logical worker-N
_native-prepare
  ↓ IN_PROGRESS + spawn metadata
spawn_agent(fork_turns="none", model, reasoning_effort, message)
  ↓ Task実行
result JSONをresult_pathへ保存
  ↓
_native-submit
  ↓
既存Report lifecycle
  ↓
REPORTED または BLOCKED / logical Worker IDLE
```

Native側で失敗した場合は実差分を確認し、安全に継続できる場合だけ同じattemptを`_native-fallback`へ渡す。

## 継続的な改善

Blocked、CHANGES_REQUESTED、または利用者から判断・手順の訂正を受けた場合、同種の状況で再利用可能な教訓かを判断する。

再利用可能な場合は、個別事象の記録ではなく一般化したルールとして反映する。Coordinator固有の判断原則は`coordinator.md`へ、特定Workflow・技術に限定される知識は対応するSkillへ反映する。一時的な環境要因や正常な外部Blockerは恒久ルール化しない。
