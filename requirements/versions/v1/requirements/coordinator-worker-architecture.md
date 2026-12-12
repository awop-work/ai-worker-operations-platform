# AWOP製品 Coordinator／Worker構成

本資料は、AWOP製品がRequestから実装、検証、Remote統合、DONE判定までを進めるためのCoordinator／Worker構成を示す補足資料である。

正式な責務境界は、[01 サービス概要とシステム境界](./01-overview.md)、[04 開発Workflow](./04-workflow.md)、[05 Local Runner](./05-local-runner.md)を正とする。本図では、製品上のCoordinator相当を`Control Server / Run Controller`として表す。

## Coordinator／Worker構成

```text
User / Request / Approval / Review Comment / CI Event
                           │
                           ▼
  ┌──────────────────────────────────────────────┐
  │ Control Server                               │
  │ Coordinator / Run Controller                 │
  │                                              │
  │ Workflow Graph                               │
  │ 状態: READY / WORK / VERIFY / REVIEW / CI    │
  │                                              │
  │ ・許可された状態遷移                          │
  │ ・Task Group / 依存関係 / Queue               │
  │ ・Claim / Lease / Change Reservation          │
  │ ・Runner / Worker選択                         │
  │ ・Worker同時実行上限                          │
  │ ・Retry上限 / Timeout / Heartbeat             │
  │ ・Conflict Review / Human Gate                │
  │ ・Artifact / Evidence / Map / Audit           │
  │ ・Remote統合確認 / DONE判定                  │
  └──────────────────┬───────────────────────────┘
                     │ HTTPS / WSS
                     │ @awop/protocol
                     ▼
  ┌──────────────────────────────────────────────┐
  │ Task Assignee's Local Runner                 │
  │                                              │
  │ ┌──────────────────────────────────────────┐ │
  │ │ Supervisor LLM                           │ │
  │ │                                          │ │
  │ │ ・Request / Task Contractを理解          │ │
  │ │ ・Task Planを作成                         │ │
  │ │ ・Task Group / 子Taskへ分割              │ │
  │ │ ・Explore要否を判断                      │ │
  │ │ ・Worker選択・結果統合                   │ │
  │ │ ・失敗後の再計画                          │ │
  │ └───────────────┬──────────────────────────┘ │
  │                 │                            │
  │        ┌────────┴─────────┐                  │
  │        ▼                  ▼                  │
  │ ┌───────────────┐ ┌──────────────────────┐  │
  │ │ Explore        │ │ Implementation       │  │
  │ │ Workers 0〜N   │ │ Worker 原則1 Task 1体│  │
  │ │                │ │                      │  │
  │ │ ・コード調査   │ │ ・Worktree内で変更   │  │
  │ │ ・テスト調査   │ │ ・回帰テスト          │  │
  │ │ ・履歴・仕様   │ │ ・局所Validation     │  │
  │ └───────┬───────┘ └──────────┬───────────┘  │
  │         └──────────┬─────────┘              │
  │                    ▼                        │
  │ ┌──────────────────────────────────────────┐ │
  │ │ Verifier / Evaluator                     │ │
  │ │                                          │ │
  │ │ Verifier: lint / typecheck / test / build│ │
  │ │ Evaluator: 要求適合・不要変更・根本原因 │ │
  │ └───────────────┬──────────────────────────┘ │
  │                 │                            │
  │          ┌──────┴──────┐                     │
  │          │             │                     │
  │        合格          不合格                   │
  │          ▼             └──→ Supervisor       │
  │ ┌──────────────────────────────────────────┐ │
  │ │ Finalizer                               │ │
  │ │ Commit → Push → Draft PR → CI           │ │
  │ │ Remote / 検証Snapshot / Map照合         │ │
  │ └──────────────────────────────────────────┘ │
  │                                              │
  │ Safety / Execution Layer                    │
  │ ・Git / Worktree / Test                    │
  │ ・Operation Journal / Checkpoint            │
  │ ・Repository / Path / Environment Allowlist │
  │ ・Process Group / Timeout / Resource制限    │
  │ ・Provider / Repository通信分離             │
  │ ・Secret Scanner専用Queue                   │
  └──────────────────────────────────────────────┘
                     │
                     ▼
  ┌──────────────────────────────────────────────┐
  │ Control ServerのArtifact / State Store       │
  │ ・Task状態・試行回数                         │
  │ ・調査結果・変更差分・Test結果               │
  └──────────────────┬───────────────────────────┘
                     │
            ┌────────┴────────┐
            ▼                 ▼
         DONE            WAITING / 再計画
```

## レイヤーの責務

### Control Plane

`Control Server / Run Controller`は、AI Workerの判断そのものではなく、状態遷移、実行条件、Queue、Claim、Lease、Concurrency、Retry、Timeout、Human Gate、統合確認、DONE判定を管理する。Task、Artifact、Evidence、Map、Auditなどの共有状態もここで保持する。

### Supervisor

`Supervisor`は選択されたTask AssigneeのLocal Runnerで動く。Requestの不足情報を整理し、Task Contract、Task Plan、Task Group、子Task、Exploreの要否、Planned Impactを作成する。Workerの結果を統合し、追加調査、再実装、方針変更、Human Gateのいずれが必要かを再判断する。

### Explore／Implementation Worker

- `Explore Worker`はコード、テスト、履歴、仕様を調査し、事実、仮説、未確認事項、Evidenceを提出する。
- `Implementation Worker`は指定されたTask用Worktreeの許可範囲だけを変更し、回帰テストと局所Validationを実行する。
- Task Groupでは子TaskごとにWorkerと実行条件を分ける。Workerが別のWorkerを直接起動することはない。

### Verifier／Evaluator／Finalizer

`Verifier`はLint、Typecheck、Test、Buildなどの機械的な検証を行う。`Evaluator`は要求適合性、不要変更、変更理由、根本原因への対応を確認する。両方が合格した後、`Finalizer`が検証Snapshotと実状態を照合して、Commit、Push、Draft PR、CI連携を行う。

### Local Execution StateとSafety

共有状態と、Runner端末だけが持つ実行状態を分離する。Branch、Worktree、Diff、Operation Journal、CheckpointはLocal Runner側で保持し、Task、Artifact、Evidence、Map、AuditはControl Server側で管理する。

Local Runnerは、Repository／Path／Environment Allowlist、Process Group、Timeout、Resource制限、Provider／Repository通信分離、Secret Scanner専用Queueを適用する。Git認証を使うCommit、Push、PR操作はAI CLIから分離したRunner機能として実行する。

## 主要な遷移

```text
CoordinatorがTask条件を確認
  ↓
Supervisorが計画・分割
  ├─ 技術範囲不明 → Explore Worker → Evidence → Supervisor
  └─ 実装範囲確定 → Implementation Worker
                         ↓
                  Verifier / Evaluator
                    ├─ 不合格 → Supervisorへ戻る
                    └─ 合格 → Finalizer
                                  ↓
                         Remote統合・CI・Map更新
                                  ↓
                                 DONE
```

人の判断、依存、競合、Runner再接続などが必要な場合は、CoordinatorがTaskを`WAITING`へ移し、解除後に最新状態を再確認して再開する。
