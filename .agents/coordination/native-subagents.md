# Native Subagents Execution Mode

この文書は、既存のAWOP Coordination Control Planeを維持したまま、Task実行だけをCodex Native Subagentsへ置き換える実験モードを定義する。

Classic modeの`fixed Worker host -> codex exec`は削除しない。Native Subagentsのspawn、message delivery、model routing、またはresult handoffが利用中のCodex CLIで成立しない場合は、同じTask attemptを現在のRepository状態からClassicの`codex exec`へfallbackする。

## 起動

利用者はRepository Rootで次を実行する。

```sh
npm run agents -- start-native
```

このCommandは固定Worker paneを作らず、現在のTerminalでCoordinator用Codex sessionを一つ起動する。起動時のCLI overrideだけでMulti-Agent V2を有効にし、利用者の`~/.codex/config.toml`は変更しない。

Native modeでは論理Worker slotを`worker-1`、`worker-2`、`worker-3`の3つに固定する。Codex Multi-Agent V2の`features.multi_agent_v2.max_concurrent_threads_per_session`はroot Coordinatorを含むため4に設定し、同時に最大3つのNative Subagentを実行できるようにする。

## Control PlaneとExecution Plane

Native modeでも次はAWOP側を正本とする。

- Task JSONとTask lifecycle。
- Dependency Gate。
- `write_scope` reservationと競合拒否。
- Risk + Complexity reasoning routing。
- 論理Worker slotの`IDLE` / `BUSY`状態。
- structured resultの検証とCoordination Report。
- Coordinatorによる`ACCEPTED` / `CHANGES_REQUESTED` / `CANCELED`判定。
- Task Summaryと正式Ticketへの反映。

Native SubagentはExecution Planeだけを担当する。Native Agent threadの`completed`はAWOP Taskの`ACCEPTED`を意味しない。

## Context isolation

全Taskで`fork_turns="none"`を必須とする。

Native Subagentへ親Coordinatorの会話履歴をforkしない。Subagentが使用するContextは、`_native-prepare`が生成する明示Task message、Task JSON、Repository内の`AGENTS.md`、Worker規約、要件、Ticket、Summaryなどに限定する。

Codex Native Subagentsは同じworking directoryとfilesystemを共有するため、他Agentの変更は即座に見える。したがってNative modeでも`write_scope`排他は必須であり、同じPathを変更するTaskを同時実行しない。

## Task実行手順

### 1. Dispatch

通常どおりCoordinatorがTask JSONを作成し、Risk Routerへ渡す。

```sh
node dist/repository-agents/scripts/agents/risk-dispatch.js <task.json>
```

RouterはSafety Risk、Task Complexity、reasoning requestから最終reasoning effortを決め、空いている論理Worker slotへTaskを`ASSIGNED`する。

### 2. Native spawn情報を準備

割り当てられたWorkerについて、Coordinatorが次を実行する。

```sh
npm run agents -- _native-prepare worker-1
```

出力JSONには最低限、次が含まれる。

- `worker_id`
- `task_id`
- `task_name`
- `model`
- `reasoning_effort`
- `fork_turns`
- `task_path`
- `result_schema_path`
- `result_path`
- `message`

`_native-prepare`はTaskを`ASSIGNED -> IN_PROGRESS`へ遷移させる。`fork_turns`は常に`none`、`model`はAWOPの固定Worker model、`reasoning_effort`はRisk Routerが確定した値とする。

### 3. spawn_agent

Coordinatorはshellから別の`codex` processを起動せず、CodexのNative `spawn_agent`を直接呼ぶ。

概念的な引数は次のとおり。

```text
spawn_agent(
  task_name = preparation.task_name,
  message = preparation.message,
  fork_turns = "none",
  model = preparation.model,
  reasoning_effort = preparation.reasoning_effort
)
```

`_native-prepare`の値を変更して低いreasoning effortへ落とさない。`agent_type`は指定しない。

Native Subagentは子Subagentを生成しない。1 AWOP Task attempt = 1 Native Subagentを基本とする。

### 4. Result handoff

Native Subagentのfinal messageだけを機械的な完了Evidenceとして扱わない。Subagentは`result_schema_path`のSchemaに一致するJSONを`result_path`へ書き込む。

必須項目はClassic Workerと同じである。

- `result`: `completed` / `partial` / `blocked`
- `summary`
- `changed_paths`
- `validation`
- `findings`
- `followup_requests`
- `summary_ref`

CoordinatorはSubagent終了後に次を実行する。

```sh
npm run agents -- _native-submit worker-1
```

Adapterがresult JSONを検証し、既存の`_report`経路へ変換してTaskを`REPORTED`または`BLOCKED`へ進め、論理Worker slotを`IDLE`へ戻す。

### 5. Coordinator review

Classic modeと同じく、CoordinatorはReportだけで受入しない。実差分、Acceptance Criteria、Validation、未確認事項、routing metadataを確認した後だけ`_accept`する。

## Native failure時のfallback

次のいずれかが発生した場合、Native Taskを新しいattemptとして再Dispatchせず、まず同じattemptの現在状態を確認する。

- `spawn_agent`が利用できない、または引数を拒否した。
- model / reasoning overrideが利用できない。
- SubagentへのTask message deliveryに失敗した疑いがある。
- Subagentが異常終了した。
- `result_path`が生成されない。
- result JSONが壊れている、またはSchemaに一致しない。

Repository差分を確認し、同じTaskを安全に継続できる場合は次を実行する。

```sh
npm run agents -- _native-fallback worker-1
```

これはTaskを再Dispatchせず、同じ論理Worker、同じattempt、同じrouting metadataを使い、現在のRepository状態からClassicの1回の`codex exec`へ継続する。`codex exec`側の既存structured output / Report handoffをそのまま使う。

Native側で未報告変更が残っており安全に継続できない場合はfallbackを実行せず、Coordinatorが差分を確認して`CHANGES_REQUESTED`、`CANCELED`、または明示的な復旧Taskを選ぶ。

## 不変条件

1. SchedulableなWorker IDは`worker-1`、`worker-2`、`worker-3`だけとする。Native Agent thread IDをAWOP Worker IDとして永続化しない。
2. 一つの論理Worker slotが同時に持てるActive Taskは一つだけとする。
3. 未完了Task同士で`write_scope`を重複させない。
4. `explore`、`review`、`verify`は読み取り専用とする。
5. `implement`は`write_scope`内だけを変更する。
6. 依存Taskは`ACCEPTED`になるまで後続TaskをDispatchしない。
7. Native Subagentでは`fork_turns="none"`を使う。
8. Native Subagentのmodel / reasoning effortは`_native-prepare`の値を使う。
9. Native Subagentは子Subagentを生成しない。
10. Native Subagentは`_begin`、`_report`、`_accept`等のAWOP lifecycle commandを直接実行しない。
11. Native Subagentのfinal messageだけでTaskを完了扱いしない。
12. 完了判定はCoordinatorだけが行う。
13. Native failure時はTask stateと実差分を確認してからfallbackする。
14. `implementation-tasks/runtime/`は一時状態であり、長期引き継ぎは既存Summaryへ残す。

## Classic modeとの関係

通常のClassic modeは引き続き次で起動する。

```sh
npm run agents -- start
```

Classic modeは固定WezTerm Worker hostとTask単位の`codex exec`を使用する。Native modeの安定性が十分に確認されるまでは、Classic modeを削除せずfallback execution engineとして維持する。
