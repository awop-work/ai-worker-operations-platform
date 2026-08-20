# Development Agent Coordination

この仕組みは、このRepositoryを複数のCoding Agentで開発するためのローカル開発支援である。製品の`requirements/`、本番Task/Execution、Control Server、Local Runnerの仕様ではない。

## 固定構成

Agentは次の4つだけを使う。

- `coordinator`: 司令塔。Task分解、割当、依存関係、競合、成果確認、再割当、完了判定を担当する。
- `worker-1`: Task実行者。
- `worker-2`: Task実行者。
- `worker-3`: Task実行者。

Workerの役割は固定しない。Taskごとに`explore`、`implement`、`review`、`verify`のいずれかをCoordinatorが指定する。

## 不変条件

1. WorkerはCoordinatorから割り当てられたTaskだけを実行する。
2. Worker同士はTaskを直接依頼、再割当、完了判定しない。追加作業はReportの`followup_requests`でCoordinatorへ返す。
3. 一つのWorkerが同時に持てるActive Taskは一つだけとする。
4. 未完了Task同士で`write_scope`を重複させない。`REPORTED`、`CHANGES_REQUESTED`、`BLOCKED`も、Coordinatorが`ACCEPTED`または`CANCELED`にするまでScopeを保持する。
5. `explore`、`review`、`verify`は読み取り専用とし、Repository変更を報告できない。
6. `implement`は`write_scope`内だけを変更する。Scope外変更が必要なら作業を広げずCoordinatorへ返す。
7. 依存Taskは`ACCEPTED`になるまで後続TaskをDispatchできない。
8. 完了判定はCoordinatorだけが行い、Reportだけでなく実際の差分、Acceptance Criteria、Validationを確認する。
9. `.agents/runtime/`は一時的な協調状態であり正本ではない。要件、チケット、ADR、決定記録を上書きしない。
10. 長期的な引き継ぎは既存の`implementation-tasks/summaries/`へ残し、runtime Reportを恒久記録の代用にしない。

## Runtime

Runtimeは`.gitignore`対象の`.agents/runtime/`に作る。

```text
.agents/runtime/
├── state.json
├── inbox/
├── tasks/
├── reports/
└── archive/
```

状態更新はlock fileとatomic renameを使う。同時に3 WorkerがReportしても、`state.json`を直接共同編集しない。

## 最初の起動

Coordinator用Terminal:

```sh
export AWOP_AGENT_ID=coordinator
npm run agents -- init
npm run agents -- status
```

Worker用TerminalはそれぞれIdentityを固定する。

```sh
export AWOP_AGENT_ID=worker-1
```

```sh
export AWOP_AGENT_ID=worker-2
```

```sh
export AWOP_AGENT_ID=worker-3
```

実際のCoding Agentにも起動時に同じIdentityを明示し、Coordinatorは[`coordinator.md`](./coordinator.md)、Workerは[`worker.md`](./worker.md)を読む。

## Taskを割り当てる

Coordinatorは[`templates/task.json`](./templates/task.json)をコピーしてTask定義を作る。Runtime内へ置く場合の例:

```sh
cp .agents/coordination/templates/task.json .agents/runtime/inbox/dev-task-001.json
```

`write_scope`はRepository相対Pathの具体的なrootを指定する。任意globは使わず、`src/shared`や`tests/unit`のようなPath prefixを使う。末尾の`/**`だけは同じprefixとして扱う。

割当:

```sh
AWOP_AGENT_ID=coordinator npm run agents -- dispatch worker-1 .agents/runtime/inbox/dev-task-001.json
```

Workerは自分に割り当てられたTaskを確認し、開始を記録する。

```sh
AWOP_AGENT_ID=worker-1 npm run agents -- start worker-1
```

## ReportとHandoff

Workerは[`templates/report.json`](./templates/report.json)を元にReportを作る。

```sh
AWOP_AGENT_ID=worker-1 npm run agents -- report worker-1 .agents/runtime/inbox/dev-task-001-report.json
```

- `completed`: `REPORTED`になり、Coordinatorの確認待ちになる。
- `partial` / `blocked`: `BLOCKED`になる。得られた事実と次ActionをReportへ残す。
- Report後、Workerは`IDLE`へ戻る。ただしTaskの`write_scope`はCoordinatorが最終判断するまで予約されたままになる。

追加Taskが必要な場合はWorkerが直接別Workerへ依頼せず、`followup_requests`へ理由、推奨Task、必要Scopeを記録する。

## Coordinatorの判定

受理:

```sh
AWOP_AGENT_ID=coordinator npm run agents -- accept dev-task-001
```

修正要求:

```sh
AWOP_AGENT_ID=coordinator npm run agents -- request-changes dev-task-001 "回帰Testを追加する"
```

修正Taskは同じIDで再Dispatchでき、`attempt`が増える。

取消し:

```sh
AWOP_AGENT_ID=coordinator npm run agents -- cancel dev-task-001 "方針変更のため不要"
```

## 検査とHousekeeping

```sh
npm run agents -- status
npm run agents -- validate
```

`ACCEPTED`または`CANCELED`のRuntimeファイルはArchiveできる。

```sh
AWOP_AGENT_ID=coordinator npm run agents -- archive
```

StateにはTaskの最終状態を残すため、Archive後も依存関係の`ACCEPTED`判定は失われない。

## Git / Worktree

3 Workerを並列実行する場合は、原則としてWorkerごとに別Git worktreeを使う。Worktreeの作成・削除はRepositoryやローカル環境に影響するため、このScriptは自動実行しない。Coordinatorが対象Branch、Worktree、統合順を確認してから用意する。

同一ファイルを触る可能性があるTaskは並列化せず、前のTaskを`ACCEPTED`または`CANCELED`にしてから次をDispatchする。
