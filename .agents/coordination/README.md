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
4. Coordinator/Workerの役割Promptを自動投入する。
5. Coordinator paneをactiveにする。

起動後、利用者はCoordinatorへ通常の日本語で依頼するだけでよい。Task JSON作成、Risk判定、Route、Worker開始、Report、Acceptなどの内部コマンドはCoordinatorとWorkerが自分で実行し、利用者へ要求しない。

## 前提

WezTermを使用する。

通常はWezTerm内で次を実行するだけでよい。

```sh
npm run agents -- start
```

WezTerm CLIがPATHに無い場合、macOSでは`/Applications/WezTerm.app/Contents/MacOS/wezterm`も自動検出する。特殊な配置の場合だけ明示する。

```sh
AWOP_WEZTERM_COMMAND=/path/to/wezterm npm run agents -- start
```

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

- `coordinator`: 司令塔。Task分解、Risk判定、割当、依存関係、競合、成果確認、再割当、完了判定を担当する。
- `worker-1`: Task実行者。
- `worker-2`: Task実行者。
- `worker-3`: Task実行者。

Workerの役割は固定しない。Taskごとに`explore`、`implement`、`review`、`verify`のいずれかをrisk-based routingが割り当てる。

## Risk-based routing

新しい実装TaskはCoordinatorが内部的に`_route <task.json>`へ渡す。Taskの`risk.level`は通常`AUTO`でよく、Goal、Scope、制約と明示`risk.factors`からRiskを評価する。

| Risk | 実行stage |
| --- | --- |
| `LOW` | implement |
| `MEDIUM` | implement → 別Worker verify |
| `HIGH` | implement → 別Worker review → さらに別Worker verify |
| `CRITICAL` | HIGHと同じ3段分離 + Coordinatorの厳格Gate |

認証/認可、Credential/Secret、Database Migration、Project分離、Restore/Backup、本番ReleaseはHard RiskとしてLOWへ落とさない。複数Hard Riskが重なる場合はCRITICALへ引き上げる。

MEDIUM以上では、元Task IDを最終verify stageに使う。たとえば`AWOP-X`がHIGHなら内部stageは次のようになる。

```text
AWOP-X.implement  worker-1
      ↓ ACCEPTED
AWOP-X.review     worker-2
      ↓ ACCEPTED
AWOP-X            worker-3 (verify)
      ↓ ACCEPTED
後続Taskの dependency=AWOP-X が成立
```

後続stageは前stageと同じWorkerへフォールバックしない。必要な別WorkerがBUSYなら`READY`のまま待つため、Riskを理由に自己Review/自己Verifyへ劣化しない。

## 不変条件

1. WorkerはCoordinatorから割り当てられたTaskだけを実行する。
2. Worker同士はTaskを直接依頼、再割当、完了判定しない。追加作業はReportの`followup_requests`でCoordinatorへ返す。
3. 一つのWorkerが同時に持てるActive Taskは一つだけとする。
4. 未完了Task同士で`write_scope`を重複させない。`REPORTED`、`CHANGES_REQUESTED`、`BLOCKED`も、Coordinatorが`ACCEPTED`または`CANCELED`にするまでScopeを保持する。
5. `explore`、`review`、`verify`は読み取り専用とし、Repository変更を報告できない。
6. `implement`は`write_scope`内だけを変更する。Scope外変更が必要なら作業を広げずCoordinatorへ返す。
7. 依存Taskは`ACCEPTED`になるまで後続TaskをDispatchできない。
8. MEDIUM以上の後続stageは可能な限りではなく**必ず別Worker**へ割り当て、別Workerが空くまで待機する。
9. 完了判定はCoordinatorだけが行い、Reportだけでなく実際の差分、Acceptance Criteria、Validationを確認する。
10. `.agents/runtime/`は一時的な協調状態であり正本ではない。要件、チケット、ADR、決定記録を上書きしない。
11. 長期的な引き継ぎは既存の`implementation-tasks/summaries/`へ残し、runtime Reportを恒久記録の代用にしない。

## 起動後の流れ

```text
User
  ↓ 通常の依頼
Coordinator
  ↓ Task分解 + Risk判定
Risk Router
  ├─ LOW       implement
  ├─ MEDIUM    implement → verify
  └─ HIGH/CRIT implement → review → verify
       ↓ 各stage Report
Coordinator
  ↓ 差分・AC・Validation確認
Accept / Changes Requested / Follow-up Task
```

CoordinatorがTaskをRoute/Dispatchすると、`wezterm cli send-text`で対象Worker paneへ自動通知する。WorkerがReportするとCoordinator paneへ自動通知する。利用者がpane間でTask内容をコピーする必要はない。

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

Risk routeの後続stageは`READY`としてruntimeへ先に登録され、前stageをCoordinatorが`ACCEPTED`にすると、依存を満たした次stageが別のIDLE Workerへ自動割当される。

`stop`はAgent用WezTerm paneだけを終了し、Task stateは残す。再度`start`した場合、CoordinatorとWorkerは残ったstateを確認して継続できる。

## status

別paneから次を実行すると、Agent paneと3 Worker、Task状態、risk level、route stageを確認できる。

```sh
npm run agents -- status
```

## WezTermでの操作

`start`はCoordinator paneをactiveにする。

pane間の移動やtab操作は、普段使っているWezTermのkey bindingをそのまま利用できる。

既存の4 Agent paneが残っている場合、`start`は新しいAgentを増やさずCoordinator paneをactiveにする。paneの一部だけが残る場合は残存paneを終了して4 paneを作り直す。

## 内部Protocol

Task/Report形式は[`templates/task.json`](./templates/task.json)と[`templates/report.json`](./templates/report.json)を使う。通常の新規実装Taskは`_route`を入口とし、`_dispatch`は復旧・明示低レベル操作向けに残す。内部状態遷移コマンドはCoordinator/WorkerのRole Promptから自動利用し、通常の利用者向け手順にはしない。

Coordinatorの詳細規約は[`coordinator.md`](./coordinator.md)、Workerは[`worker.md`](./worker.md)を参照する。

## Git / Worktree

3 Workerは同じRepositoryを利用するため、Coordinatorは`write_scope`が重複する実装Taskを同時Dispatchしない。WorkerはTaskに明示されない`git add`、Commit、Pushを行わない。

より強い隔離が必要なTaskでは既存のGit worktreeを利用できるが、通常起動でworktreeを自動生成・削除しない。Branchや統合方式は対象Taskに応じてCoordinatorが決める。
