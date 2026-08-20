# Development Agent Coordination

この仕組みは、このRepositoryを複数のCoding Agentで開発するためのローカル開発支援である。製品の`requirements/`、本番Task/Execution、Control Server、Local Runnerの仕様ではない。

## 普段使うコマンド

利用者が直接使うのは原則この3つだけとする。

```sh
npm run agents -- start
npm run agents -- status
npm run agents -- stop
```

`start`は次を自動で行う。

1. `.agents/runtime/`を初期化する。
2. 実行中Terminalを判定する。
3. WezTerm上ではWezTerm native pane、その他ではtmuxをフォールバックとして使う。
4. Coordinator 1体とWorker 3体を4 paneで起動する。
5. `AWOP_AGENT_ID`を各paneへ自動設定する。
6. Coordinator/Workerの役割Promptを自動投入する。
7. Coordinator paneを選択する。

起動後、利用者はCoordinatorへ通常の日本語で依頼するだけでよい。Task JSON作成、Dispatch、Worker開始、Report、Acceptなどの内部コマンドはCoordinatorとWorkerが自分で実行し、利用者へ要求しない。

## Terminal

### WezTerm

普段WezTermを使っている場合、tmuxの追加インストールは不要である。

```sh
npm run agents -- start
```

`WEZTERM_PANE`または`TERM_PROGRAM=WezTerm`を検出すると、WezTerm CLIの`spawn`、`split-pane`、`send-text`、`kill-pane`を使って4 Agentを起動・通知・終了する。

WezTerm CLIは次の順で探す。

1. `AWOP_WEZTERM_COMMAND`
2. `PATH`上の`wezterm`
3. macOS標準配置の`/Applications/WezTerm.app/Contents/MacOS/wezterm`

必要な場合だけ明示する。

```sh
AWOP_WEZTERM_COMMAND=/Applications/WezTerm.app/Contents/MacOS/wezterm \
  npm run agents -- start
```

### tmux fallback

WezTerm以外のTerminalではtmuxをフォールバックとして使う。tmuxが未導入なら一度だけインストールする。

```sh
brew install tmux
```

Terminal transportを明示したい場合は次を使う。

```sh
AWOP_AGENT_TERMINAL=wezterm npm run agents -- start
AWOP_AGENT_TERMINAL=tmux npm run agents -- start
```

既定値は`auto`である。

## Coding Agent CLI

Coding Agent CLIは`codex`を優先して自動検出し、無ければ`claude`を使う。明示したい場合だけ環境変数を設定する。

```sh
AWOP_AGENT_COMMAND=claude npm run agents -- start
```

任意の起動引数も含められる。

```sh
AWOP_AGENT_COMMAND="codex --model <model>" npm run agents -- start
```

各CLIの認証は事前に完了している必要がある。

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

## 起動後の流れ

```text
User
  ↓ 通常の依頼
Coordinator
  ├─ Worker 1: 調査/実装/レビュー/検証
  ├─ Worker 2: 調査/実装/レビュー/検証
  └─ Worker 3: 調査/実装/レビュー/検証
       ↓ Report通知
Coordinator
  ↓ 差分・AC・Validation確認
Accept / Changes Requested / Follow-up Task
```

CoordinatorがTaskをDispatchすると対象Worker paneへ自動通知する。WorkerがReportするとCoordinator paneへ自動通知する。利用者がpane間でTask内容をコピーする必要はない。

WezTerm native起動時も、既存のCoordinator/Worker状態管理は変更しない。内部通知だけをWezTermの`send-text`へ橋渡しするため、Task、Scope、依存関係、Acceptの不変条件はtmux利用時と同じである。

## Runtime

Runtimeは`.gitignore`対象の`.agents/runtime/`に作る。

```text
.agents/runtime/
├── state.json
├── session.json
├── bin/
├── inbox/
├── tasks/
├── reports/
└── archive/
```

状態更新はlock fileとatomic renameを使う。同時に3 WorkerがReportしても、`state.json`を直接共同編集しない。

`stop`はAgent pane/sessionだけを終了し、Task stateは残す。再度`start`した場合、CoordinatorとWorkerは残ったstateを確認して継続できる。

## status

別Terminalから次を実行すると、Terminal transport、sessionと3 Worker、Task状態を確認できる。

```sh
npm run agents -- status
```

## 再接続

既存の4 Agent pane/sessionを検出した場合、`start`は新しいAgentを追加せず既存Coordinatorを再利用する。

```sh
npm run agents -- start
```

WezTermではCoordinator paneをactivateする。tmuxでは既存sessionへattach/switchする。

## 内部Protocol

Task/Report形式は[`templates/task.json`](./templates/task.json)と[`templates/report.json`](./templates/report.json)を使う。内部状態遷移コマンドはCoordinator/WorkerのRole Promptから自動利用し、通常の利用者向け手順にはしない。

Coordinatorの詳細規約は[`coordinator.md`](./coordinator.md)、Workerは[`worker.md`](./worker.md)を参照する。

## Git / Worktree

3 Workerは同じRepositoryを利用するため、Coordinatorは`write_scope`が重複する実装Taskを同時Dispatchしない。WorkerはTaskに明示されない`git add`、Commit、Pushを行わない。

より強い隔離が必要なTaskでは既存のGit worktreeを利用できるが、通常起動でworktreeを自動生成・削除しない。Branchや統合方式は対象Taskに応じてCoordinatorが決める。
