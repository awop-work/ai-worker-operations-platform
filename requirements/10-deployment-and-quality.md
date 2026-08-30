# デプロイ構成と非機能要件

[要件定義目次](../requirements-draft.md)

## デプロイ構成

```mermaid
flowchart TB
    Internet["Internet"]
    Caddy["Caddy<br/>TLS / Reverse Proxy"]

    subgraph VPS["Small VPS"]
        Web["Next.js Web / Internal API"]
        Controller["Workflow Controller<br/>Active 1台"]
        DB["PostgreSQL"]
        Artifact["Artifact Volume"]
    end

    Backup["VPS外Backup"]

    Internet --> Caddy
    Caddy --> Web
    Web --> Controller
    Web --> DB
    Controller --> DB
    Web --> Artifact
    DB --> Backup
    Artifact --> Backup
```

## 17. デプロイ構成 <!-- awop-requirement-id: REQ-10-17 -->

### 17.1 初期構成

初期リリースでは、インターネットから接続できる小規模VPSへControl Serverを配置する。

一台のVPSで複数Projectを扱う。

初期リリースでは状態を変更するWorkflow Controllerを一台だけActiveにする。

初期候補はKAGOYA CLOUD VPSの2GB構成とする。

OSはUbuntu LTSを想定する。

```text
Internet
   │
   ▼
Caddy
   ├─ TLS
   └─ Reverse Proxy
        │
        ├─ Next.js Web／Internal API
        ├─ Workflow Controller
        ├─ PostgreSQL
        └─ Artifact Volume
```

Production originは`https://awop.app`とする。
Landing、Login、認証後の画面は同一Origin配下のRouteで提供し、初期リリースに別Application subdomainを設けない。
招待URLは`https://awop.app`配下、TLSのDomainは`awop.app`とする。

TLS証明書はCaddyを使って取得、更新する。

DBとArtifactはVPS外へバックアップする。

DBとArtifactは同じ整合点で1日1回Backupする。直近3回の成功世代を保持し、4世代目の成功後に最古の成功世代を削除する。Backupが失敗した場合は既存の最終成功世代を削除せず、異常を通知する。

BackupはVPS外へ送信する前に別鍵で暗号化する。古いBackupを部分書換えせず、削除済みArtifactを新世代へ含めない。削除記録はBackupへ含め、復元時はArtifactを提供する前に削除記録を再適用する。

VPS事業者、Registrar、契約先、料金、Data地域、バックアップ先、実際に使うStorage／Backup製品はB-07で未承認であり、契約前に最新情報を確認する。B-04で承認した暗号化、Backup頻度、成功世代、削除記録の扱いは、外部Resourceの選定とは分離する。
`awop.app`の取得可否と価格は契約時にRegistrarで再確認する。

### 17.2 実装上の前提

初期実装にはTypeScript、Next.js、PostgreSQL、Prisma、macOS Local Runnerを使う。Caddyは17.1の公開構成に使う。

Repository構成、Process分割、排他方式、Docker Composeの使用範囲は、前節までの要件を満たすよう設計段階で決める。

## 18. 非機能要件 <!-- awop-requirement-id: REQ-10-18 -->

### 18.1 Security

- Web、Runner、Queue、Artifactの全操作でProject間を分離し、参加していないProjectの存在も推測させない
- Runner CredentialはKeychainへ保存してLifecycleを管理し、GitとAI CLIの認証情報はControl Serverへ送らない
- Project Adminが登録し、Runner Ownerが許可した信頼済みRepositoryだけをTask用Worktreeで実行する
- AI CLIとTest CommandへTaskに不要な認証情報を渡さない
- BrowserとRunnerの通信をTLSで保護し、権限、承認、外部Git操作、Runner失効、Cancelを監査する
- DBとArtifact Volumeは暗号化Storageを使い、添付本体はArtifactごとのrandom IVと認証Tagを持つAES-256-GCMで暗号化する。鍵はVersionを持ち、Repository、DB、Artifact、Backupへ保存しない。初期リリースでは運用者のmacOS KeychainとOffline recovery copyで管理する
- Secret、鍵、IV、認証Tagその他の暗号化内部値を画面・Log・Auditへ出さない

### 18.2 整合性

- 一つのTaskに複数の有効なClaimを作らず、重なるChange Reservationを同時に取得させない
- 受領時にQueue順、競合、Runnerの空き枠を再確認し、失効したExecutionと古いMap Versionからの更新を拒否する
- Task Contract、Task、Execution、Artifact、Map変更を追跡できるようにする
- 検証対象、Commit、Remote統合内容、Baseline Map更新対象の一致を確認する
- 再送による状態変更やGit操作の重複を防ぎ、同じ入力に対する機械判定は同じ結果にする

### 18.3 復旧性

- 状態を変更するWorkflow Controllerは一台だけActiveにする
- 再起動、Runner切断、Backup復元後は、Checkpoint、Worktree、Local Git、Remoteを照合するまで新しい実行と外部書き込みを止める
- Runner切断時もWorktreeと差分を保持し、別Runnerへ自動移行せず、新しいExecutionとして再開する
- DBとArtifactをBackupから復旧でき、WAITINGの解除条件、再開工程、照合結果を保存する
- 復元は障害復旧時に運用者が手動実行する。本番公開前に復元Testを一度行う。個別Artifact復元、User向け復元、自動復元、復元UIは初期リリースに含めない

Control ServerをBackupから復元するたびに新しい復元世代を発行する。Command、Result、Event、Artifactには復元世代を対応付け、現在と異なる世代の更新を拒否する。

Backup復元時は、復元前のExecution、Lease、Browser Session、Runner Session、未完了Command、Runner Device Credentialを失効させ、実行中だったTaskをWAITINGにする。

Browser利用者は再ログインする。Runner OwnerはWebから既存Runnerを再認証し、新しいRunner Device Credentialを発行する。Runner IDは維持する。

### 18.4 拡張性

- 一人のユーザーが複数Runnerを登録できる設計にする
- Runner OwnerがWorker種別ごとの上限を将来設定できるようにする
- Codex CLI以外のAgent Adapterを追加できるようにする
- ProjectとRepositoryを一対多で管理する
- Generic Analyzerへ言語やFramework別のAnalyzerを追加できるようにする

### 18.5 PC負荷とAI利用量

- Runner起動だけでは重い解析を開始しない
- Task受領状態はログイン時にPAUSEDへ戻す
- MapはGit差分から増分更新する
- Code Graphで対象範囲を絞ってからAI CLIを使う
- 待機中Taskは実行枠を消費しない
- AIを使う解析の開始前に、実行ユーザーへ用途を表示する
