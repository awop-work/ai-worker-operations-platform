# Development Agent Coordination

この仕組みは、このRepositoryをCoordinator 1体とWorker 3体で並列開発するためのローカル開発支援である。製品の本番Task/Execution仕様ではない。

## 利用者が使うコマンド

```sh
npm run agents -- start
npm run agents -- status
npm run agents -- stop
```

起動後、利用者はCoordinatorへ自然言語で依頼する。Ticket状態変更、Worker選択、reasoning effort、Dispatch、Report回収などの内部操作を利用者へ要求しない。

## 固定構成

- `coordinator`: Ticketの開始可否、並列化、Worker割当、成果確認、Ticket状態を管理する
- `worker-1` / `worker-2` / `worker-3`: 固定Worker host。割り当てられたTicket attemptごとに`gpt-5.6-luna`の`codex exec`を1回起動する

Worker番号へ専門RoleやRiskを固定しない。Worker同士でTaskを直接依頼しない。

## 正式Ticketが実行単位

実装作業では`implementation-tasks/**/tickets/*.md`の正式Ticketをそのまま実行単位にする。Ticketと同じGoal、Acceptance Criteria、依存、Write Scopeを持つ別のTask JSONは作らない。

実行可能なTicketには最低限、次を持たせる。

- `状態`
- `依存`
- `目的`
- `Write Scope`
- `受け入れ条件`
- `検証`

5人日を超える親Ticketは、従来どおり1〜5人日の子Ticketへ分割し、子Ticketを実行単位にする。

## Ticket status

正式Ticketは進捗の唯一の正本で、状態は次の6つだけを使う。

| 状態 | 意味 |
| --- | --- |
| `BACKLOG` | 実施対象だが開始可能とはまだ判定していない |
| `READY` | 依存・Gate・Scopeを確認済みで、新規Dispatch可能 |
| `IN_PROGRESS` | 実装・検証・レビュー・修正のいずれかが進行中 |
| `BLOCKED` | 開発者だけでは解消できない明示的な外部/先行条件待ち |
| `DONE` | ACと必要EvidenceをCoordinatorが確認済み |
| `CANCELED` | 実施しないことが確定した |

既存`TODO`は移行中`BACKLOG`として読み取り、次の状態変更で正規化する。

`BLOCKED`にはDecision待ち、外部承認待ち、必要環境/権限/Credentialの未提供、解消不能な先行仕様矛盾などだけを置く。作業途中、Test失敗、Review指摘、Codex終了、structured output失敗は`BLOCKED`ではない。

## Attempt outcome

Worker実行結果はTicket状態と分離する。

| outcome | 意味 | Ticketへの自動反映 |
| --- | --- | --- |
| `completed` | Worker担当範囲を完了 | なし。Coordinator確認後に`DONE` |
| `partial` | 有効な成果があり継続可能 | `IN_PROGRESS`のまま |
| `blocked` | Workerが前提不足を検出 | `IN_PROGRESS`のまま。Coordinatorが真のBlockerか判断 |
| `exec_error` | Codex/Host/structured outputの実行事故 | `IN_PROGRESS`のまま |

Runtimeのattempt phaseは`ASSIGNED / RUNNING / REVIEW / CLOSED`だけであり、Project進捗を表さない。

## 基本フロー

```text
User
  ↓
Coordinator
  ↓ 要件 / Ticket / EXECUTION_ORDER / ADRを確認
Ticket BACKLOG
  ↓ 依存・Gate・Scope確認
Ticket READY
  ↓ _dispatch <ticket.md>
Ticket IN_PROGRESS
  ↓
Worker host
  ↓ codex exec + scoped validation
Worker host writes Report artifact
  ↓ report ready notification
Coordinator inspects artifact
  ↓ _collect <ticket-id>
Attempt REVIEW / Worker IDLE
  ↓
Coordinatorが実diff / AC / scoped validationを確認
  ├─ accepted            → Ticket DONE
  ├─ retry / changes     → Ticket IN_PROGRESS
  ├─ genuine prerequisite blocker → Ticket BLOCKED
  └─ canceled            → Ticket CANCELED

全子Ticket統合Snapshot
  ↓
Integration Gate / PR CI
  ↓ repository-wide regression validation
PR merge判断
```

## Validation ownership

Workerと統合GateでValidation責務を分ける。

- Workerは自分のTicketに直接対応する対象Test、対象Typecheck、対象Lint、必要なDB／Migration確認、`git diff --check`を実行する。
- 通常の子Ticketでは`npm run check`、Repository全体`npm test`、全体Buildを毎回実行しない。
- D3という名前だけを理由にFull Checkを実行しない。D3 WorkerはそのTicket固有のDB/API/Integration境界を検証する。
- Repository全体回帰はGroup統合後の最終Snapshotで一度だけ確認する。PR CIがLint／Typecheck／Test／Buildを網羅する場合は通常そのCIを正本にする。
- Full Check失敗時は原因を所有するTicketまたはIntegration Follow-upへ戻し、全Workerへ同じFull Checkを再実行させない。
- Retryでは関連Pathが変わっていない成功済みの重いValidationを無条件に繰り返さない。

詳細は`.agents/skills/awop-ticket-delivery/references/validation-ownership.md`を参照する。

## 内部コマンド

Coordinatorが内部で使う。

```sh
npm run agents -- _ready <ticket.md>
npm run agents -- _dispatch <ticket.md> [none|local-test-db]
npm run agents -- _collect <ticket-id>
npm run agents -- _accept <ticket-id>
npm run agents -- _request-changes <ticket-id> <note>
npm run agents -- _block <ticket-id> <reason>
npm run agents -- _cancel <ticket-id> <note>
```

`_dispatch`はIDLE Workerを選び、Ticket内容からreasoning effortを一度だけ判定する。Runtimeへ保存するrouting情報は`model`、最終`reasoning_effort`、短い`reason`、`worker_id`だけである。

Worker hostだけが`_begin`を使う。Worker hostはReport artifactを保存してCoordinatorへ完了通知だけを送り、`_report`送信は行わない。Coordinatorが`_collect`でReportを取り込み、`REVIEW`遷移とWorker解放を行う。

## Runtime

Runtimeは`.gitignore`対象の`implementation-tasks/runtime/`に置く。これは進捗の正本ではない。

```text
implementation-tasks/runtime/
├── state.json       # Worker割当 + Ticket attemptだけ
├── session.json     # WezTerm pane
├── reports/         # Coordinatorが収集したattempt outcome
└── worker-host/     # Codex structured output + ready Report artifact
```

`state.json`へTicketのGoal、AC、依存、Write Scopeを複製しない。Workerは毎attempt、正式Ticketを直接読み直す。

Runtime schema変更前の旧`state.json`は引き継がない。Agentを停止してから更新し、旧Runtime stateを削除して再起動する。Runtimeは一時状態であり、正式進捗はTicketに残る。

## 並列化

- 新規Dispatchは`READY` Ticketだけ
- retryは`IN_PROGRESS` Ticketを同じTicket IDで再Dispatchする
- `IN_PROGRESS`または`BLOCKED` TicketのWrite Scopeと重なる別Ticketを同時Dispatchしない
- WorkerはTicketの`Write Scope`外を変更しない
- WorkerはTicket状態を変更しない
- 完了判定とTicket状態変更はCoordinatorだけが行う

## Reasoning classifier

Modelは全Workerで`gpt-5.6-luna`固定。Ticketの内容から直接`low / medium / high / max`を選ぶ。

- 明確な文言・文書・機械修正でScopeが狭い: `low`
- 通常の局所実装・調査: `medium`
- Security Boundary、Migration、Concurrency、Integration、複数依存、広いScopeなど: `high`
- 複数の複雑性要因が重なる横断作業: `max`

`Risk Level`、`Complexity Level`、factor一覧、`routing_version`は管理しない。安全上の制約は正式Ticketの要件・AC・Scope・Reviewで守る。

## Report / Summary

Worker hostはstructured resultをCoordination Report artifactへ変換して`worker-host/`配下へ保存する。Coordinatorが`_collect`した後だけ`reports/`配下へ正式なattempt outcomeとして取り込む。Reportはattemptの診断情報で、Ticket状態の正本ではない。

長期的な引き継ぎが必要な場合は従来の`implementation-tasks/summaries/`を使う。Summaryだけを根拠にTicketを`DONE`へ変更しない。

## 物理Repository分離後の実行先

`ai-worker-operations-platform` は引き続きCoordinator、正式Ticket、状態、Summaryの正本を持つ。Application Runtimeの実装先は次の所有RepositoryへRouteする。

| key | 所有Repository | 既定のローカル配置 | Override |
| --- | --- | --- | --- |
| `control-plane` | `awop-control-plane` | `../awop-control-plane` | `AWOP_CONTROL_PLANE_REPO` |
| `web` | `awop-web` | `../awop-web` | `AWOP_WEB_REPO` |
| `runner` | `awop-runner` | `../awop-runner` | `AWOP_RUNNER_REPO` |
| `protocol` | `awop-protocol` | `../awop-protocol` | `AWOP_PROTOCOL_REPO` |
| `spec` | この仕様Repository | 現在のWorktree | なし |

`_dispatch` はWrite Scopeから所有Repositoryを一意に判定できる場合だけ自動Routeする。複数境界にまたがる、または判定不能なTicketはfail-closedとし、Coordinatorが実装単位を分割するか第3引数で所有Repositoryを明示する。Application Runtime Sourceを仕様Repositoryへ戻すことで曖昧さを解消してはならない。

```sh
npm run agents -- _dispatch <ticket.md> [none|local-test-db] [spec|control-plane|web|runner|protocol]
```

Runtime Repositoryは仕様Repositoryと同じ親Directoryにcloneしておくか、上記環境変数で場所を指定する。Runtime TaskをDispatchするとき、仕様Repositoryは`main`ではなく作業用Branchにいる必要がある。Agent Toolingは`implementation-tasks/runtime/repositories/<key>`へ同名BranchのGit Worktreeを作成または再利用し、ユーザーの通常Checkoutを直接切り替えない。同じRepositoryの並行TicketはこのSession Worktreeを共有し、Write Scope競合をCoordinatorが拒否する。

WorkerのCodex実行CWDは所有RepositoryのSession Worktreeであり、仕様Repositoryの正式Ticketと`requirements/`は読み取り専用の判断根拠として扱う。Workerは仕様Repositoryを変更しない。Report回収時にCoordinatorが`implementation-tasks/summaries/<AWOP-ID>/`へ永続Summaryを作成し、Application側のLint / Typecheck / Test / Buildは所有Repositoryで実行する。
