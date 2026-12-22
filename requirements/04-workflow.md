# 開発Workflow

[要件定義目次](README.md)

## 開発フロー

```mermaid
flowchart TB
    EXP["調査チケットを受領・調査"] -->|結果を実装チケットに反映| READY["実装の受領条件を確認"]
    READY -->|担当者が受領| SUP["実装計画を確認"]
    SUP --> IMP["実装または変更不要の確認"]
    IMP --> VER["検証・評価"]
    VER -->|不合格| RETRY{"修正回数が上限に到達"}
    VER -->|未確認のみ| NEED{"承認範囲内で新しい根拠を得られる"}
    NEED -->|はい・上限内| INVEST["不足する根拠を調べる"]
    INVEST --> VER
    NEED -->|いいえ・上限到達| WAIT
    RETRY -->|いいえ| SUP
    RETRY -->|はい| WAIT["担当者の判断待ち"]
    WAIT -->|実行指示と再開条件が成立| SUP
    VER -->|合格・変更あり| INT["Finalizerとリモート統合の確認"]
    VER -->|合格・変更不要| CHECK["完了条件の照合"]
    INT --> CHECK
    INT --> MAP["影響範囲を再解析"]
    CHECK -->|全条件を満たす| DONE["DONE"]
```

## 7. 開発Workflow <!-- awop-requirement-id: REQ-04-07 -->

### 7.1 基本フロー

| Task | 作業の流れ | 終了の判定 |
| --- | --- | --- |
| 調査 | 実施範囲を確認し、読み取り専用で調査する | [調査結果の受理と次の処理の決定](#74-explore-worker) |
| 実装・変更あり | 計画、実装、検証、評価、Finalizer、リモート統合確認 | [統合の根拠と完了条件の照合](#79-doneへの遷移) |
| 実装・変更不要 | 変更不要の根拠を示し、受領した担当者が契約に沿って検証・評価を受ける | [検証と評価の合格、未解決のHuman Gateなし](#79-doneへの遷移) |

Verifierが不合格と判定した場合や、Evaluatorの判定に未達または未確認が残る場合は、Supervisorへ戻す。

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

[調査結果を実装チケットへ反映する処理](./03-request-contract.md#67-追加調査と実装チケットの受領条件)では、調査を行ったRunnerのSupervisorが更新案を作る。Control Serverが元の契約との整合を検証し、受領前の実装チケットに反映する。これにより他人のTaskを自由に編集する権限は生じない。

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

担当者がLocal Runner上のAI CLIでTaskを受領した場合、その対話Sessionが利用者向けCoordinatorとなる。RunnerはTaskとWorkerの実行、隔離、結果の配送を担い、進捗、追加判断の要求、部分結果、完了結果を対話Sessionに返す。Taskの正式な状態と受け入れ判定はControl Serverが管理する。

担当者は対話Sessionで次の作業を指示できる。[修正の実行指示](#710-自動修正と担当者の判断)はWebのTask詳細でも行える。[契約内の書き込み範囲を広げる承認](./07-conflict-and-gates.md#111-同じ責務内の範囲変更)はWebのHuman Gateで行う。Runnerは本人に代わって許可を出さない。判断が得られなければ、それに依存する作業を止め、待機理由と解除条件をControl Serverに記録する。

初期計画で実装範囲と競合を判断できれば、実装チケットを受領候補にできる。不明な箇所は[調査チケットと実装チケット](./03-request-contract.md#67-追加調査と実装チケットの受領条件)に分け、調査結果の反映まで実装の受領を保留する。

### 7.4 Explore Worker

- コード経路、再現条件、履歴、仕様を調査する
- UI、API、DB、認証など、担当範囲を小さく保つ
- 実装に必要な読み取り範囲、書き込み候補、依存関係を特定する
- 事実、仮説、未確認事項、Evidenceを区別して報告する

Explore Taskは、次の条件をすべて満たした時点でDONEにする。

- 指定された調査を実施している
- 事実、仮説、未確認事項、Evidenceを提出している
- 読み取り範囲、書き込み候補、依存関係を確認できた範囲で整理している
- Supervisorが結果を受理し、実装チケットへの反映、追加調査、人の判断、変更不要の根拠の提示のうち次に行う処理を決めている

原因を完全に特定できなくても、調査範囲、限界、未確認事項をEvidenceとともに提出すれば正常終了できる。必要な調査またはEvidenceが不足する場合はDONEにしない。

読み取り専用のExplore Taskでは、Commit、Push、Remote統合、Baseline Map更新をDONE条件に含めない。

調査完了時に実装を自動で開始しない。実装チケットは調査結果の反映と通常の受領条件の確認を経て担当者が受領する。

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

合格時には、検証した変更内容、Task Contract、Validationの結果、Verified Impactをひとまとまりの検証記録としてControl Serverへ送る。

検証記録には、Repository、基準Commit、変更を伴う実装のPR提出先と選択時の版、Task Contract Version、検証対象の内容識別子、Validation、Verified Impact Versionを含める。以後はこの検証SnapshotとWorktree、Commit、Remoteの内容を比較する。

検証後にコード、Task Contract、Verified Impact、PRの提出先のいずれかが変わった場合は、VerifierとEvaluatorを再実行する。

#### 未確認の条件を次の実行に引き継ぐ

実装Taskでは、Evaluatorが承認済みの受け入れ条件と評価観点を一つずつ、達成（`PASS`）、未達（`FAIL`）、未確認（`INCONCLUSIVE`）に分け、理由と根拠を示す。たとえば、権限を失った利用者の操作を拒否できたが、保存内容が変わっていないかを確かめられなかった場合、後者は未確認とする。何を調べたか、その結果だけでは何が分からないか、次に何を確かめるかを残す。

Control Serverは条件ごとの結果をTaskに保存する。未達と未確認が混在すれば全体は不合格とし、両方を次の計画に載せる。未確認だけが残る場合は不足する根拠を調べる。どちらも合格にせず、変更の有無にかかわらずFinalizerや完了判定に進めない。

Supervisorは再計画時と中断後の再開時に、同じTaskで残っている項目を次の実行に渡す。担当者はTask詳細でも未達と未確認を区別し、不足する根拠と次の確認内容を読める。調査だけでは修正回数を増やさない。同じ根拠で調査を繰り返さず、新たな根拠を得られないときや[自動修正の上限](#710-自動修正と担当者の判断)に達したときは、理由と再開条件を示して判断を待つ。追加の権限や契約変更が必要なら[承認手順](./07-conflict-and-gates.md#111-同じ責務内の範囲変更)に従う。

#### 合格した検査結果の再利用

Verifierは修正のたびに今回必要な検査を洗い出す。同じTask、実行ID、リポジトリで実施して合格した検査のうち、入力が同じなら結果が変わらず、変更の影響が及ばないと確認できるものだけ、個別に結果を再利用できる。基準コミット、契約の版、確認済みの影響範囲の版、PR提出先と選択の版が一致し、検査の入力、依存先、設定、実行環境と元の根拠を照合できることを条件とする。

変更の影響を受ける検査、不合格・未確認の検査、必須の結合試験やDB・認可・競合の検査は毎回実行する。影響を絞れなければ対象の検査をすべて実行する。必要な検査を実行できなければ合格にしない。

今回実行した検査と、合格結果を再利用した検査を区別し、再利用元と理由を記録する。Evaluatorは毎回すべての条件と観点を評価し直す。合格時には今回の変更内容に対する新しい検証Snapshotを作る。以前の評価やSnapshotでGit操作や完了を許可しない。

### 7.7 Finalizer

FinalizerはCommit、Push、PR、CI連携、完了報告を担当する。

第2リリースでは、担当者が実装Taskを受領するときに、リポジトリごとにPRの提出先を選ぶ。初期値は登録済みの基準ブランチとする。担当者がそのリポジトリでPRを提出できる既存のリモートブランチを選べる。作業ブランチ自身は指定できない。選択はそのTaskの対象リポジトリにだけ適用し、基準ブランチやGitHubの既定ブランチは変更しない。

担当者はPRを作成する前に提出先を選び直せる。変更すると選択の版を進め、新しい提出先との差分、承認範囲、競合を確認し、検証と評価をやり直す。元の提出先に戻しても以前の検証結果は使えない。承認範囲を超える場合は既存の承認手順に従う。手動・自動ともPR作成直前に提出先の存在と本人の権限を確認する。確認できなければ作成を止め、担当者に選び直しを求める。別のブランチへ自動では切り替えない。

提出先の記録を始める前に受領した実装Taskは、同じ担当者がWebで当時の基準ブランチを提出先として確認してから続ける。サーバーは移行時の受領記録と現在の実行、本人、Runner、対象リポジトリ、権限を照合する。確認のために新しいTaskや実行を作らない。確認だけでGit操作を開始しない。確認前や照合できないときは、手動・自動のGit操作と統合の確定を保留する。

Project設定には次のON／OFFを用意する。

- VerifierとEvaluatorの合格後に自動Commitする
- 自動Pushする
- Draft PRを自動作成する

B-05 Revision 1により、通常Projectの作成時は三つともOFF、Demo Projectの作成時は三つともONとする。三つの設定はProject単位の独立したON／OFFとして保存する。通常ProjectでProject設定が明示的に有効化される前は、自動Commit、自動Push、Draft PR自動作成を開始しない。

ONの操作はFinalizerが自動実行する。OFFは操作を禁止せず、Task AssigneeがWebアプリケーションまたはTaskを受領したAI CLIの対話Sessionから手動実行する。

Task Assigneeが手動実行を開始する場合、WebアプリケーションとTaskを受領したAI CLIには「未Commit変更を検証してCommit、Push、Draft PR作成まで進める」一つの明示操作を用意する。CLIでは対象Task、Repository、実行段階を利用者へ示して判断を得る。開始前にControl ServerがTask Assigneeであること、ProjectとRepositoryの既存の権限、Taskの状態、Runner／Repository Binding、必要な前提条件を確認する。手動実行でも同じLocal RunnerのFinalizerを使い、未Commit変更と最新の検証Snapshotの照合・必要な検証に合格した場合だけ次の操作へ進む。

複数のリポジトリを変更した場合、Webと受領したCLIは、リポジトリごとに検証版と次の操作を示す。担当者がリポジトリと検証版を選んで開始すると、その1件だけを下書きPRの作成まで進める。対象を特定できない場合や、提出先または検証版が変わった場合は開始しない。別のリポジトリの手動操作には、そのリポジトリの指定が必要になる。

Control Serverは手動操作に操作IDを発行し、自動実行と同じ検証Snapshotの照合、再送規則、Audit、安全停止を適用する。画面上は一つの操作として開始するが、Runner内では検証、Commit、Push、Draft PR作成をそれぞれ完了確認してから次へ進める。検証に失敗した場合、または検証済みの内容とWorktree、Commit対象、Remoteの状態が一致しない場合は外部書き込みを行わず停止する。

Commit、Push、Draft PR作成の順序を守る。一つの手動操作として開始した場合も、前の段階が未完了または内容不一致なら後段を開始できない状態にし、後段だけを個別に実行する操作を提供しない。後段の設定だけをONにしても、前段操作を自動補完または迂回しない。自動実行と手動実行のどちらにもTaskごとのHuman Gateを追加しない。

CommitにはLocal Runner上のGitを使う。

PushにはLocal Runner上のGit認証を使い、Draft PRの作成にはGitHub CLIを使う。

PushとドラフトPRの作成には[受領した本人のローカル認証](./09-interface-and-artifacts.md#157-pushとドラフトpr作成)を使う。Control Serverがログイン中に保持するGitHub Appのトークンは使用しない。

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

[調査の結果](./03-request-contract.md#67-追加調査と実装チケットの受領条件)、すでに要件を満たしていた場合も、担当者が実装Taskを受領してから契約に沿って検証・評価する。変更なしでVerifierとEvaluatorが合格し、未解決のHuman Gateがなければ、Control ServerのRun ControllerはCommit・Push・PR作成・統合を経ずにTaskを「完了」（`DONE`）にする。後続Taskの依存条件はこの完了時点で成立する。

以下のDONE条件は、Repositoryへ変更を加えるImplementation Taskに適用する。Explore Taskには7.4のDONE条件を適用する。

変更を加えた各リポジトリで、今回のPRの提出先に検証済みの変更が取り込まれたかを判定する。たとえば基準ブランチが `main` でも、提出先が `develop` なら `develop` への統合を確認する。構成マップの更新には従来どおり基準ブランチへの統合が必要である。

Local Branchだけへ統合された状態は、Repositoryへの統合完了として扱わない。

VerifierとEvaluatorの合格後も、指定したリモートの提出先への統合を確認するまでTaskはREVIEWに留める。

Task AssigneeのLocal Runnerは提出先のリモートブランチを取得し、次の情報をIntegration EvidenceとしてControl Serverへ送る。

- Repository識別子
- 提出先のブランチ名、選択の版、検証記録の識別子と確認時のリモートのコミットSHA
- Taskの実装を識別するCommit SHAまたはPR番号
- 統合方法
- 統合を確認した日時と結果

Local Runnerは、CommitまたはPRと今回の提出先を照合して統合を確認する。

追跡中のPRから自動で統合を確定できない場合は、TaskをWAITINGにしてIntegration Confirmationを求める。別のPRやCommitを自動探索して候補表示しない。Task Assigneeが、実際に変更を取り込んだPR番号またはCommit SHAを対象Repositoryとともに手動指定する。指定がない場合はRemote再取得、追加Evidenceの提出、Task取消しを選べる。Evidenceなしで統合済みにする操作は用意しない。

手動指定されたPRまたはCommitは、対象Repository、同じ提出先への到達、検証済みの変更との一致、RevertされていないことをLocal Runnerが確認する。番号やSHAの指定だけで統合済みとせず、照合できなければWAITINGを維持して不一致理由を示す。Control Serverは照合結果をIntegration Evidenceとして記録し、DONE条件を改めて検査する。

SquashやCherry-pickでCommit SHAが変わった場合も、検証済みの変更とRemote上の変更が一致し、Revertされていないことを確認する。

Control ServerのRun Controllerだけが、次の条件を検査してTaskをREVIEWからDONEへ遷移させる。

- VerifierとEvaluatorが合格している
- 対象リポジトリ、提出先と選択の版が最新の検証記録と一致し、検証した変更、Commit対象、リモートへ統合された変更が一致している
- Project設定にあるFinalizer操作が、自動またはTask Assigneeの手動実行で完了している
- 指定したリモートの提出先への統合をIntegration Evidenceで確認できる
- 未解決のHuman Gateがない

Draft PRを作成しただけではDONEにせず、REVIEWのままとする。

Integration Confirmationが必要な場合、解決後に統合確認とDONE条件の検査を再実行する。[構成マップの更新](./08-maps.md#135-増分更新)や[監査記録の保存](./09-interface-and-artifacts.md#165-git操作の監査と保存失敗)が完了していなくても、上の条件を満たしたTaskは完了する。

Local RunnerがOfflineの場合はREVIEWに留め、再接続後に統合確認を再実行する。

DONEへの強制変更は行えない。完了させず終了するTaskはCANCELEDにする。

### 7.10 自動修正と担当者の判断

担当者が受領したTaskでは、各工程がそれまでに得た根拠と検証結果を引き継ぐ。たとえばImplementation Taskの評価で修正が必要になれば、Supervisorが結果を受けて再計画し、承認範囲内で同じTaskの作業を続ける。書き込み範囲の追加が必要な場合は、[追加修正の承認手順](./07-conflict-and-gates.md#111-同じ責務内の範囲変更)に従う。[開発Workflow](./04-workflow.md#73-supervisor)

検証や評価で差し戻された場合、担当者の判断を求めるまでに同じTaskで最大3回の自動修正を認める。初回の実装は修正回数に含めない。最初に上限に達するまでの検証は、初回と各修正後の再検証を合わせて最大4回とする。変更内容が同じまま、新しい根拠を得て再評価する場合は、同じ回の検証として扱う。指摘が変わっても回数はリセットしない。Control Serverは各回の結果と未達・未確認の項目、理由をTaskに記録する。自動修正のためにSupervisorが再計画している間は「作業中」（`IN_PROGRESS`）とする。

3回目の修正後も合格に至らなければ、Taskを「待機中」（`WAITING`）にして[担当者本人に判断を求める](./09-interface-and-artifacts.md#144-担当者への通知と既読)。SupervisorはWebのTask詳細に次の3点を示す。

1. 未達の条件、未確認の条件と不足する根拠、初回の検証結果、各回の修正内容と検証結果。
2. 原因の見立てが正しかったか、現在の方針を続けるか変えるかについての判断とその根拠。判断できない点は「未確認」と明記する。
3. 次に修正する箇所と方法、前回との違い、修正後の検証方法。

担当者本人はWebのTask詳細でSupervisorに質問し、誤りを訂正し、修正の実行を明示的に指示できる。受領時の対話を続けていなくても、この画面で判断できる。閲覧、質問、訂正だけでは再開しない。担当者の実行指示と必要な承認・再開条件がそろうまで待機する。

上限に達した後、担当者本人がWebのTask詳細で改めて修正を指示するたびに、同じTaskで新たに最大3回の修正を認める。指示を受けて最初に行う修正を1回目と数える。毎回、修正後に検証・評価を行い、合格すれば次の工程へ進む。3回目の修正後も合格に至らなければ再び「待機中」にして、担当者本人に判断を求める。同じ指示の再送で修正回数は増えない。

検証・評価による修正回数と、実行失敗に対するExecutionの再試行上限は別に管理する。再計画が必要な失敗では同じ計画を繰り返さず、再試行の上限に達したら新しいExecutionの自動作成を止める。

実行失敗に対する初期設定は、1回の実行につき30分でタイムアウト、初回の後に最大3回まで再試行とする。サーバーが再試行可能と判定し、同じRunnerで前の処理の停止、作業記録の一致、前のLeaseの解放を確認した場合に限り、新しいExecutionを作成する。同じ失敗の再送やサーバーの再起動で回数を重複して消費しない。通信断を検出しただけでは新しいExecutionを作成しない。

### 7.11 工程ごとの専門性

Runnerは、各工程の担当（Role）に作業に応じた専門性（Specialty）を付与する機能を標準搭載する。利用者がTaskを受領すると、Runnerは適用条件を満たす工程で、その担当に専門的な確認手順を自動で渡す。複数の分野に該当するときは、作業で最も比重の大きい分野を主分野とする。最大の比重で並ぶ分野にSecurityが含まれればSecurityを、含まれなければ[適用条件表](../detailed-design/sequence/README.md#工程ごとの確認手順と実行結果)で先に挙がる分野を選ぶ。主分野と両立する手順は同じ工程で併用できる。利用者による有効化や選択は不要とし、適用した専門性は利用者に表示しない。

Runner所有者がCodex CLIとClaude Codeのどちらを選んでも、専門性の有無にかかわらず、選んだCLIで調査・実装・評価の各工程を実行できる。調査と評価ではソースを読み取り専用に保って結果を返し、実装では承認済みの範囲でソースを変更できる。[AI CLIの選択](./09-interface-and-artifacts.md#154-ai-cli)

Explore Worker、Implementation Worker、Evaluatorの各工程にDatabase、Security、Architecture、Impact、API、Testingの6分野を適用できることを提供目標とする。適用の有無にかかわらず、実行の順序、権限、停止、完了の判定はRun Controllerが担う。

たとえば、データベース変更がDatabaseの適用条件を満たせば、通常のEvaluatorが同じ1回の実行で、既存データとの互換性や移行の安全性も確認する。該当する専門性がなければ通常の評価（`general`）を行う。専門性は担当する工程の作業手順と判断基準に適用し、実行権限やTaskの承認範囲は既存の契約に従う。[Coordinator／Worker構成](./coordinator-worker-architecture.md)

運営が後から分析できるように、実行ごとにTaskの種類、工程、使用したAI、実際に使ったモデル、適用したすべての専門性（該当なしの場合は `general`）を実行結果に対応付けて構造化する。選択理由は運営用の定型コードだけで記録する。分析用の記録に人間の担当者の情報を含めない。このために顧客リポジトリへの書き込みは行わない。運営が顧客のコードを個別に再評価したり、顧客のTaskに介入したりする工程は設けない。

[検証条件](./12-acceptance-scenarios.md#ac-27-専門性と実行権限)・[将来の対象分野](./14-post-first-release.md#専門性の適用範囲)
