# サービス概要とシステム境界

[要件定義目次](README.md)

## 構成図

```mermaid
flowchart TB
    Browser["Browser<br/>Dashboard / Chat / Approval / Map"]
    Server["Control Server<br/>Workflow / Queue / Conflict / Artifact"]
    Runner["Local Runner（Mac / devコンテナ）<br/>Supervisor / Worker / Git / Test"]
    GitHub["GitHub Repository"]
    Provider["AI Provider"]

    Browser -->|HTTPS| Server
    Server -->|GitHub Appで本人と連携権限を確認| GitHub
    Server <-->|Task / Result / Heartbeat| Runner
    Runner <-->|Git / GitHub CLI| GitHub
    Runner -->|許可済みContext| Provider
```

## 1. 文書の位置付け <!-- awop-requirement-id: REQ-01-01 -->

本書はAWOPの第2リリースで利用者と運営に提供する機能、実行権限、保存する情報、受け入れ条件を定める。利用者が操作する画面と、Control Serverが確定する状態、Local Runnerが実行する処理を区別する。

| 目的 | 参照先 |
| --- | --- |
| 利用者、Project、担当者の権限を確認する | [認証と権限](./02-project-access.md) |
| 依頼から受領、修正、統合までを追う | [依頼と契約](./03-request-contract.md)・[受領](./06-task-assignment.md)・[開発](./04-workflow.md)・[競合と承認](./07-conflict-and-gates.md) |
| 実行環境や構成マップを管理する | [Local Runner](./05-local-runner.md)・[構成マップ](./08-maps.md)・[画面と連携](./09-interface-and-artifacts.md) |
| 作業のやり直しを減らす | [顧客Projectの改善提案](./15-improvement-proposals.md)・[AWOPへの報告](./16-awop-feedback.md) |
| 運用と公開の可否を確認する | [非機能要件](./10-deployment-and-quality.md)・[公開条件](./11-release-plan.md)・[受け入れシナリオ](./12-acceptance-scenarios.md) |

[決定事項](./13-decisions.md)では確定した動作と詳細が未決の項目を分ける。[将来要件](./14-post-first-release.md)は提供時期が未定の候補として扱う。

## 2. サービスの目的 <!-- awop-requirement-id: REQ-01-02 -->

### 2.1 解決する問題

開発チームの各ユーザーは、自分のPCにAI CLI、Git認証、リポジトリ、実行能力を持っている。

各環境が独立したままでは、誰がどのTaskを進めているか、どの変更が競合するか、どの判断とEvidenceを後続工程へ渡すかをチーム全体で管理しにくい。

本サービスは、Request、Task、Workflow、承認、競合、Artifact、監査をWebアプリケーションへ集約する。

SupervisorとWorkerの実行は各ユーザーのLocal Runnerが担う。

### 2.2 目的

- 複数の開発チームが独立したProjectとして同じサービスを利用できること
- Requestから実装、検証、統合までの状態をProject単位で共有できること
- ファイル競合に加えて、機能、仕様、API契約の意味上の競合を実行前に検出しやすくすること
- Taskを受領したユーザーのPCでAI CLIとGit操作を安全に実行すること
- 実行結果、判断根拠、差分、検証結果を後続工程へ引き継げること
- 検証結果を同じTaskの再計画に引き継ぎ、承認範囲内で修正を続けられること
- 改善提案の根拠を元のTaskまでたどり、採用した改善の効果を確認できること
- MacアプリとLinux devコンテナのどちらでも、本人が許可したリポジトリで作業できること
- Runner、Worker、Task数を将来増やせること

### 2.3 対象外の操作

- Control Server上でのリポジトリClone、Pull、Push
- Control ServerによるRunner用のGit認証情報の保管や、利用者に代わるPush・PR作成
- 外部プログラム向けAPI TokenによるRequest作成
- 複数ユーザーのRunnerを一つの共有Worker Poolとして扱う自動分配
- Windows版およびLinuxホストへ直接導入するデスクトップ版Runner
- GitHub Appを使ったサーバー側のRepository Picker、Webhook、PR操作
- Runner Ownerが信頼済みとして登録していない第三者の未知のRepositoryでのAI CLI、Test、Build、Install Scriptの実行
- 悪意あるRepositoryを安全に実行するためのVMまたは同等の強固な隔離

Workerによる子Workerの直接起動は、許可しない。

追加Workerが必要な場合、WorkerがRun ControllerへTaskを提案し、Control Serverが起動条件を検査する。

## 3. システム境界 <!-- awop-requirement-id: REQ-01-03 -->

### 3.1 管理と実行の分離

Control ServerはSupervisorとWorkerを一元管理する。

AI CLI、Git、Worktree、Test CommandはLocal Runnerがローカルで実行する。

Codex CLIとClaude Codeは、Local Runner上で本人が指示を出す対話や、Runnerが管理する調査・実装・評価に使う。対話からの受領指示はRunnerが取り次ぎ、Control Serverが本人と最新の受領条件を照合して確定する。

```text
Browser
  └─ Dashboard、Chat、Approval、Map
                 │
                 ▼
Control Server
  ├─ Request／Task／Workflow
  ├─ Queue／Claim／Lease
  ├─ Conflict／Human Gate
  ├─ Artifact／Audit
  └─ Repository Map／Impact Map
                 │
                 ▼
Local Runner
  ├─ Supervisor
  ├─ Explore Worker
  ├─ Implementation Worker
  ├─ Verifier／Evaluator
  ├─ Finalizer
  ├─ Secret Scanner
  ├─ Codex CLI／Claude Code
  └─ Git／Worktree／Test
```

Supervisorは中央サーバー上の共通プロセスではなく、各ユーザーのLocal Runnerに含める。Control Serverは実行先と状態を管理し、Supervisorそのものは選択されたLocal Runnerで動かす。

ブラウザを閉じても、Local Runner上で開始済みのExecutionは継続する。

スリープやコンテナの停止などでRunnerがオフラインになった場合、Control ServerはHeartbeatの途絶を検知する。

### 3.2 Control Serverの責務

- Project、ユーザー、Membership、固定Roleの割当と権限検査
- Request、Task Contract、Task Group、Task、Executionの管理
- Workflowの状態遷移
- Queue、Claim、Lease、FIFOの管理
- 競合候補の抽出とConflict Reviewの制御
- Human Gateと承認履歴の管理
- Runnerの接続状態、利用可否、実行枠の管理
- Artifact、Evidence、監査ログの保存
- Repository Map／Code GraphとImpact Mapの保存
- GitHub Appによる本人確認とリポジトリ連携時の権限確認
- 改善提案、報告、受付、通知、削除保留の状態管理
- ブラウザおよびLocal Runner向け内部APIの提供

### 3.3 Local Runnerの責務

- AI CLIの起動、停止、再開用Artifactの作成
- ローカルリポジトリの読み取り
- 許可されたリポジトリの解析、検証結果を使った再計画と改善提案
- WorktreeおよびTask用Branchの作成
- 許可された範囲内でのコード変更
- Lint、Typecheck、Test、Buildの実行
- Git差分、Commit SHA、検証結果の報告
- Heartbeatの送信
- 認証情報とローカルパスの保持
- Control Serverとの切断、再接続、重複指示への安全な対応
- AI CLIおよびRepository由来Commandの実行制限
