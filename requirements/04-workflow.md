# 開発Workflow

[要件定義目次](../requirements-draft.md)

## 開発フロー

```mermaid
flowchart TB
    SUP["SUPERVISING"]
    EXP["EXPLORING"]
    IMP["IMPLEMENTING"]
    VER["VERIFYING"]
    REV["REVIEWING"]
    INT["INTEGRATING"]
    DONE["DONE"]
    GATE["Human Gate / WAITING"]

    SUP -->|調査が必要| EXP
    EXP -->|Evidence| SUP
    SUP -->|方針確定| IMP
    IMP --> VER
    VER -->|合格| REV
    VER -->|不合格| SUP
    REV -->|合格| INT
    REV -->|不合格| SUP
    INT -->|Remote統合とMap更新を確認| DONE
    SUP -->|人の判断が必要| GATE
    GATE -->|解決後に再計画| SUP
```

## 7. 開発Workflow <!-- awop-requirement-id: REQ-04-07 -->

### 7.1 基本フロー

```text
SUPERVISING
    │
    ├─ 調査不要
    │      ↓
    │  IMPLEMENTING
    │
    └─ 調査必要
           ↓
       EXPLORING
           ↓
       SUPERVISING
           ↓
       IMPLEMENTING
           ↓
       VERIFYING
           ↓
       REVIEWING
           ↓
       INTEGRATING
           ↓
          DONE
```

VerifierまたはEvaluatorが不合格と判定した場合、Supervisorへ戻す。

Supervisorは追加調査、実装修正、方針変更、Human Gateのどれが必要かを判断する。

SUPERVISING、EXPLORING、IMPLEMENTING、VERIFYING、REVIEWING、INTEGRATINGは内部工程とする。この図はRequestから生じるTask Plan全体の流れを表し、一つのTaskがすべての工程を通ることを意味しない。

内部工程は、Run Controller、Worker、Verifier、Evaluator、Finalizerが制御・監査するための情報であり、利用者向けTask状態とは別に扱う。すべての利用者向け画面で、内部工程名や工程ごとの状態を表示しない。Workflow Graphを提供する場合も、利用者向けTask状態、依存関係、着手可能性、解除条件などの関係だけを示し、内部工程名や工程ごとの状態を表示しない。

Dashboardで利用者へ表示するTask状態は次の7種類に絞る。

| 表示状態 | 内容 |
| --- | --- |
| READY | 受領可能 |
| IN_PROGRESS | 作業中 |
| WAITING | 競合、依存、承認、回答、再開操作などを待機中 |
| REVIEW | 検証またはレビュー中 |
| CANCELING | 実行停止と占有解放を処理中 |
| DONE | 完了 |
| CANCELED | 中止 |

WAITINGでは、依存Task、実行枠、競合、承認、回答、Runner再接続など、現在の待機理由と解除条件を表示する。Queueの数値順位を表示して待機理由の代わりにしてはならない。

### 7.2 Run Controller

Run Controllerは状態遷移と実行制約を機械的に管理する。

AI Workerとしての判断は行わない。

- Workflow Graph
- 同時実行数
- Timeout
- Retry上限
- Human Gate
- TaskとExecutionの対応
- Worker起動条件
- Leaseの取得と解放

### 7.3 Supervisor

Supervisorは各ユーザーのLocal Runnerに組み込む。Request作成とQueue登録前の計画見直しはRequesterのRunnerで行う。Taskに明示Assigneeが設定された後の計画見直しは、そのAssigneeのRunnerで行う。TaskのClaim成立後は実行を含むTask処理をTask AssigneeのRunnerへ引き継ぐ。

Web Chatから始まるRequestでもSupervisorの実行先はRequesterのRunnerとする。Queue登録前でTaskが未成立の計画見直しはRequesterのRunner上のSupervisorが担当する。Taskに明示Assigneeが設定された後は、そのAssignee本人のRunner上のSupervisorが自分のTaskの計画を見直す。TaskのClaim成立後は、実行・再計画をTask AssigneeのRunner上のSupervisorが担当する。Control Serverは認証済み本人と対象Request／Taskの関係、およびTask Contractの範囲を検査し、Task Plan内の他のAssigneeのTaskを変更させない。

Explore TaskまたはImplementation Taskを別のユーザーが受領した場合、そのTaskの実行、Evidence統合、再計画、実行開始後のConflict Reviewは受領したユーザーのRunnerへ引き継ぐ。

- Requestを理解し、不足情報を質問する
- Task Contract Draftを作成する
- Exploreの要否を判断する
- ExploreのEvidenceを統合する
- Task GroupとTaskを作成する
- Planned Impactを作成する
- Conflict Reviewを行う
- 実装方針を決定する
- VerifierまたはEvaluatorの結果を受けて再計画する

Exploreは必須工程にしない。

Task AssigneeがAI CLIからTaskを受領した場合、そのCLIの対話Sessionを当該Taskの利用者向けCoordinatorとして継続する。RunnerはTaskとWorkerの実行、隔離、結果配送を担当し、Workerの進捗、追加判断の要求、部分結果、完了結果をCLIへ返す。CLIは結果を確認して次の作業を指示し、利用者の追加許可が必要な操作は内容を示して同じSessionで判断を求める。RunnerはCLIや利用者に代わって追加許可を承認しない。CLI Sessionが利用できず判断を得られない場合、その判断に依存する作業を進めず、Taskの待機理由と解除条件をControl Serverへ反映する。Taskの正式状態と受入判定はControl Serverに保持し、CLI Sessionだけを進捗の正本にしない。

Supervisorが競合判定に必要な範囲を十分に確定できる場合、Implementationへ進める。

範囲または原因が不明な場合、Explore Taskを作成する。

### 7.4 Explore Worker

- コード経路、再現条件、履歴、仕様を調査する
- UI、API、DB、認証など、担当範囲を小さく保つ
- 実装に必要な読み取り範囲、書き込み候補、依存関係を特定する
- 事実、仮説、未確認事項、Evidenceを区別して報告する

Explore Taskは、次の条件をすべて満たした時点でDONEにする。

- 指定された調査を実施している
- 事実、仮説、未確認事項、Evidenceを提出している
- 読み取り範囲、書き込み候補、依存関係を確認できた範囲で整理している
- Supervisorが結果を受理し、Implementation Task、追加Explore Task、Human Gate、対応不要のいずれかを次の処理として決定している

原因を完全に特定できなくても、調査範囲、限界、未確認事項をEvidenceとともに提出すれば正常終了できる。必要な調査またはEvidenceが不足する場合はDONEにしない。

読み取り専用のExplore Taskでは、Commit、Push、Remote統合、Baseline Map更新をDONE条件に含めない。

### 7.5 Implementation Worker

- 指定Worktree内で変更する
- 許可された実行範囲を越えない
- 必要な回帰テストと局所テストを追加する
- 不要な変更を避ける
- 不要になった旧ロジックは、Task Contractと変更範囲に含まれる場合だけ削除する

複数Implementation Workerを使う場合は、変更領域、BranchまたはWorktree、統合担当、依存関係を分離する。

### 7.6 VerifierとEvaluator

VerifierはLint、Typecheck、Test、Buildなど、機械的な合否を判定する。

Evaluatorは要求適合性、変更理由、不要変更、品質上の妥当性を判定する。

合格時には、検証した変更内容、Task Contract、実行したValidation、Verified Impactをひとまとまりの検証記録としてControl Serverへ送る。

検証記録には、Repository、基準Commit、Task Contract Version、検証対象の内容識別子、Validation、Verified Impact Versionを含める。以後はこの検証SnapshotとWorktree、Commit、Remoteの内容を比較する。

検証後にコード、Task Contract、Verified Impactが変わった場合は、VerifierとEvaluatorを再実行する。

### 7.7 Finalizer

FinalizerはCommit、Push、PR、CI連携、完了報告を担当する。

Project設定には次のON／OFFを用意する。

- VerifierとEvaluatorの合格後に自動Commitする
- 自動Pushする
- Draft PRを自動作成する

B-05 Revision 1により、通常Projectの作成時は三つともOFF、Demo Projectの作成時は三つともONとする。三つの設定はProject単位の独立したON／OFFとして保存する。通常ProjectでProject設定が明示的に有効化される前は、自動Commit、自動Push、Draft PR自動作成を開始しない。

ONの操作はFinalizerが自動実行する。OFFは操作を禁止せず、Task AssigneeがWebアプリケーションまたはTaskを受領したAI CLIの対話Sessionから手動実行する。

Task Assigneeが手動実行を開始する場合、WebアプリケーションとTaskを受領したAI CLIには「未Commit変更を検証してCommit、Push、Draft PR作成まで進める」一つの明示操作を用意する。CLIでは対象Task、Repository、実行段階を利用者へ示して判断を得る。開始前にControl ServerがTask Assigneeであること、ProjectとRepositoryの既存の権限、Taskの状態、Runner／Repository Binding、必要な前提条件を確認する。手動実行でも同じLocal RunnerのFinalizerを使い、未Commit変更と最新の検証Snapshotの照合・必要な検証に合格した場合だけ次の操作へ進む。

Control Serverは手動操作に操作IDを発行し、自動実行と同じ検証Snapshotの照合、再送規則、Audit、安全停止を適用する。画面上は一つの操作として開始するが、Runner内では検証、Commit、Push、Draft PR作成をそれぞれ完了確認してから次へ進める。検証に失敗した場合、または検証済みの内容とWorktree、Commit対象、Remoteの状態が一致しない場合は外部書き込みを行わず停止する。

Commit、Push、Draft PR作成の順序を守る。一つの手動操作として開始した場合も、前の段階が未完了または内容不一致なら後段を開始できない状態にし、後段だけを個別に実行する操作を提供しない。後段の設定だけをONにしても、前段操作を自動補完または迂回しない。自動実行と手動実行のどちらにもTaskごとのHuman Gateを追加しない。

CommitにはLocal Runner上のGitを使う。

PushにはLocal Runner上のGit認証を使い、Draft PRの作成にはGitHub CLIを使う。

Control ServerはGitHubの認証情報を保持しない。

想定外の差分、認証エラー、Remote Branchの更新、競合を検出した場合は、操作を停止してTaskをWAITINGにする。

Finalizerは検証済みの変更内容とCommit対象が一致する場合だけCommitまたはPushを実行する。一致しない場合は外部書き込みを行わず、再検証へ戻す。

手動操作が途中で失敗した場合は、完了した段階を記録し、後続段階を実行せずTaskをWAITINGにする。再開は、失敗理由と解除条件を確認したTask Assigneeが明示的に行い、Runner、Worktree、検証Snapshot、Remoteの実状態を再照合してから、未完了の最初の段階を同じ順序で実行する。自動実行への切替や、後段だけの手動実行で前段を迂回してはならない。

Force Pushと自動Mergeは行わない。

既存CIの起動条件を満たすPushまたはPR作成を行った場合、Finalizerは対象CommitとPRをAuditへ記録する。

### 7.8 Worker起動規則

Workerは別のWorkerを直接起動しない。

Workerが追加調査または子Taskを必要と判断した場合、Run Controllerへ提案する。

Run ControllerはTask Contract、明示Assignee、Membership、Role／Permission、Concurrency、競合を検査してから次のExecutionを作成する。

### 7.9 DONEへの遷移

この節のDONE条件は、Repositoryへ変更を加えるImplementation Taskに適用する。Explore Taskには7.4のDONE条件を適用する。

Repositoryの統合状態は、Remoteの基準Branchを正とする。

Local Branchだけへ統合された状態は、Repositoryへの統合完了として扱わない。

VerifierとEvaluatorの合格後も、Remoteの基準Branchへの統合を確認するまでTaskはREVIEWに留める。

Task AssigneeのLocal RunnerはRemoteの基準Branchを取得し、次の情報をIntegration EvidenceとしてControl Serverへ送る。

- Repository識別子
- 基準Branch名と確認時のRemote Commit SHA
- Taskの実装を識別するCommit SHAまたはPR番号
- 統合方法
- 統合を確認した日時と結果

Local Runnerは、CommitまたはPRとRemoteの基準Branchを照合して統合を確認する。

追跡中のPRから自動で統合を確定できない場合は、TaskをWAITINGにしてIntegration Confirmationを求める。初期リリースでは別のPRやCommitを自動探索して候補表示しない。Task Assigneeが、実際に変更を取り込んだPR番号またはCommit SHAを対象Repositoryとともに手動指定する。指定がない場合はRemote再取得、追加Evidenceの提出、Task取消しを選べる。Evidenceなしで統合済みにする操作は用意しない。

手動指定されたPRまたはCommitは、対象Repository、Remoteの基準Branchへの到達、検証済みの変更との一致、RevertされていないことをLocal Runnerが確認する。番号やSHAの指定だけで統合済みとせず、照合できなければWAITINGを維持して不一致理由を示す。Control Serverは照合結果をIntegration Evidenceとして記録し、DONE条件を改めて検査する。

SquashやCherry-pickでCommit SHAが変わった場合も、検証済みの変更とRemote上の変更が一致し、Revertされていないことを確認する。

Control ServerのRun Controllerだけが、次の条件を検査してTaskをREVIEWからDONEへ遷移させる。

- VerifierとEvaluatorが合格している
- 検証した変更、Commit対象、Remoteへ統合された変更が一致している
- Project設定にあるFinalizer操作が、自動またはTask Assigneeの手動実行で完了している
- Remoteの基準Branchへの統合をIntegration Evidenceで確認できる
- 未解決のHuman Gateがない
- Baseline Mapの更新が完了している

Draft PRを作成しただけではDONEにせず、REVIEWのままとする。

Integration ConfirmationまたはMap Change Approvalが必要な場合は、解決後に統合確認、Baseline Map更新、DONE条件の検査を再実行する。

Local RunnerがOfflineの場合はREVIEWに留め、再接続後に統合確認を再実行する。

初期リリースではDONEへの強制変更を用意しない。完了させず終了するTaskはCANCELEDにする。

## 2026-10-09 Phase 1

利用者の確定指示によりMap同期とFinalizer監査保存の拡充を次フェーズへ送る。今回のImplementation DONEは、Verifier・Evaluator、検証した変更とCommit／Remote変更の一致、必要なFinalizer操作、基準Branchへの統合Evidence、未解決Human Gateなしを必須とする。Map未同期だけではDONEを止めず、`baselineMapUpdated=false`と既存Map Versionを保持する。存在しない監査Event IDを返さない。DB保存エラーを503に変換する分類修正は今回の対象外。

[Phase 1引渡し](../docs/dev/task-workflow-phase1-delivery-20261009.md)を今回の範囲とし、Map同期を含む最終構成は後続Gateとして残す。
