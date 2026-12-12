# 共有型AI開発オーケストレーション基盤 実装計画

- 文書状態：初期計画の記録（Plan 0.1）
- 作成日：2026-08-20
- 対象要件：当時の要件定義 Draft 0.4
- 見積基準：標準950人日
- 対象リリース：要件定義19.2の公開ベータ基準機能

## 1. この計画の扱い

2026年8月の見積もりと作業分解を記録している。現在の要件と進捗は、それぞれの正本を参照する。 [要件の目次](./requirements/README.md) [正式チケット](./implementation-tasks/README.md)

`IP-01`から`IP-13`は実装計画上の管理IDであり、要件IDではない。要件本文に安定IDを追加した後は、各IPと要件ID、受け入れシナリオ、Test Case、Evidenceを対応付ける。

この計画では次を前提とする。

- 実装資産を流用しない新規開発
- TypeScript、Next.js、PostgreSQL、Prisma、macOS Local Runner、Caddyを使用
- 初期対応はmacOS、Codex CLI、Generic Analyzer、ActiveなWorkflow Controller 1台
- 19.3の追加機能は対象外
- AI支援は使うが、認可、排他、停止、復旧、外部書き込みの判定は人間がレビューする
- 外部サービスとの契約、接続、データ送信、GitHubへの公開操作は、実施前に対象とデータ範囲を確認して承認を得る

標準950人日には、設計176人日、実装369人日、テスト316人日、運用準備89人日を含む。プロジェクト管理、会議、採用、外部監査、公開後の運用当番は含まない。

## 2. 開始条件

### 2.1 実装前に閉じる項目

IP-01以降の本実装に入る前に、次をADRまたは決定記録として残す。未決定のまま進める場合は、差し替え可能な境界と仮定を記録する。

| 決定 | 最低限決める内容 | 完了条件 |
| --- | --- | --- |
| Repository構成 | Web、Controller、Runner、共有型、Test Fixtureの配置 | Build、型検査、Unit Testを一つの手順で実行できる |
| Process境界 | Next.js、Workflow Controller、Runner通信の実行単位 | 状態変更を行う主体と障害時の影響範囲が明記されている |
| DB排他 | Claim、Lease、Change Reservation、Map Versionの原子性 | 競合更新をDB Transactionで拒否できる設計になっている |
| 通信契約 | Browser API、Runner Command、Result、EventのSchemaとVersion | 再送、逆順、失効、異なる内容の同一IDを判定できる |
| 内容同一性 | 検証対象、Commit、Remote、Map更新を結ぶ識別情報 | FinalizerとDONE判定が同じ比較規則を使用できる |
| 認証とSession | OAuth transaction、Cookie、CSRF、失効、再認証 | 認証成功と失敗、途中失効の状態遷移をTest Caseにできる |
| Runner隔離 | process group、環境変数、外部通信、資源上限の方式 | 実macOS上の技術検証で停止と拒否を確認できる |
| Backup整合点 | DBとArtifactの取得単位、復元世代、RPO、RTO | 復元試験の入力と合格条件が数値で定義されている |
| 容量基準 | User、Project、Runner、Task、Map、Artifactの公開ベータ上限 | 負荷試験データと合格閾値を作成できる |
| データ保持 | Artifact、Evidence、会話、Audit、Backupの保持と削除 | 削除権限、保持期間、復元後の扱いが決まっている |

### 2.2 B決定の期限

[B-01〜B-08](./requirements/13-decisions.md#212-実装中に決定する項目)は、次のGateまでに確定する。

| ID | 決定Gate |
| --- | --- |
| B-01 | 公開環境と画面Brandingの作成前 |
| B-02 | 廃止方針の反映前 |
| B-03 | CancelとRunner再接続のE2E開始前 |
| B-04 | Artifact Migrationと本番Storage作成前 |
| B-05 | Finalizer設定画面とProject初期値の固定前 |
| B-06 | Runner配布試験前 |
| B-07 | Stagingから本番候補環境へ移る前 |
| B-08 | 複数Runnerによる切断、再開試験の合格判定前 |

## 3. 実行体制と順序

### 3.1 推奨する作業系統

標準950人日を進める場合、6〜8名を次の系統へ配置する。人数は兼務を含む。

| 系統 | 主な担当 | 目安 |
| --- | --- | ---: |
| Control Server | Data Model、認証、Workflow、内部API | 2〜3名 |
| Local Runner | macOS、process制御、Codex、Git | 2名 |
| Mapと競合 | Analyzer、Map、Conflict、Human Gate | 1〜2名 |
| 品質と運用 | E2E、障害注入、Staging、Backup、Release | 1名 |

Security境界、DB排他、復旧、Git外部書き込みは、実装担当以外の一人が必ずレビューする。

### 3.2 完了Gate

各Phaseの作業は一部並行する。表のPhaseは着手時期ではなく、その範囲を閉じる順序を表す。IP-09の画面、IP-10のStaging、IP-12のTest HarnessはPhase 1までに最小構成へ着手し、それぞれのPhaseで最終的に閉じる。

| Phase | 対象 | 標準工数 | 完了Gate |
| --- | --- | ---: | --- |
| 0 | IP-13、IP-01 | 65人日 | 未決定事項、共通Schema、技術検証、Test基盤を固定 |
| 1 | IP-02、IP-03 | 105人日 | Project作成からContract承認までをStagingで完了 |
| 2 | IP-04A、IP-05、IP-06A、IP-07A、IP-08A | 335人日 | File Mapと機械競合判定を使い、RequestからDraft PRまでの中間経路を完了 |
| 3 | IP-04B、IP-06B、IP-07B、IP-08B | 205人日 | Impact Map、Human Gate、Remote統合、Baseline更新、DONEを完了 |
| 4 | IP-09、IP-10 | 190人日 | 全画面、Artifact、Audit、復元とRollbackを完了 |
| 5 | IP-12、IP-11 | 50人日 | AC、Release Readiness、Demo三回連続を完了 |
| **合計** |  | **950人日** |  |

`A`と`B`は一つのIPを先行部分と最終結合へ分ける記号で、追加工数ではない。配分は次のとおり。

- IP-04A 120人日、IP-04B 40人日
- IP-06A 35人日、IP-06B 10人日
- IP-07A 25人日、IP-07B 100人日
- IP-08A 25人日、IP-08B 55人日

IP-07AはVersion固定した入力に対する機械的な競合判定、IP-08AはFile単位のMap SchemaとGeneric Analyzerまでを実装する。IP-06Aは両者のInterfaceを使って受領Transactionを実装する。IP-07BはConflict Review、Human Gate、Cancelを追加し、IP-08BはImpact Map、増分更新、Map Change Approvalを追加する。これにより、受領と競合判定の循環依存を避ける。

```mermaid
flowchart LR
    P0["Phase 0\n決定・共通基盤"]
    ID["Identity / Project"]
    RUN["Runner基盤"]
    CONTRACT["Request / Contract"]
    MAPBASE["File Map / Analyzer"]
    CONFLICTBASE["機械競合判定"]
    FLOW["Workflow / 受領"]
    MAP["Impact Map / 増分更新"]
    CONFLICT["Review / Human Gate"]
    FINAL["Finalizer / DONE / UI"]
    RECOVERY["Security / Restore"]
    ACCEPT["Acceptance / Release"]

    P0 --> ID --> CONTRACT --> FLOW
    P0 --> RUN --> FLOW
    P0 --> MAPBASE --> CONFLICTBASE --> FLOW
    FLOW --> MAP --> CONFLICT --> FINAL
    RUN --> FINAL
    FINAL --> RECOVERY --> ACCEPT
```

### 3.3 暫定カレンダー

6〜8名が標準950人日を進める場合の完了目安は次のとおり。Phase 0の技術検証後に、実績と採用方式を使って引き直す。

| 経過週 | 主に閉じる範囲 |
| --- | --- |
| 1〜3週 | Phase 0。決定、共通Schema、Runnerと内容同一性の技術検証 |
| 3〜8週 | Identity、Project、Request、Contract。Runner導入、File Map、機械競合判定を並行 |
| 6〜20週 | Workflow、Runner実行境界、Task受領、Finalizerの基本経路 |
| 16〜28週 | Map、Analyzer、Conflict、Human Gate、Cancel |
| 20〜36週 | Dashboard、Artifact、Audit、Security、BackupとRestore |
| 35〜40週 | 横断AC、Release Readiness、Demo、公開準備 |

この日程はCritical Pathを考慮した目安で、40週より前の完了を保証しない。Phase 0でRunner隔離、Codex Adapter、Git内容同一性のいずれかが成立しない場合は、要件または公開時期を変更して再見積もりする。

## 4. 共通の実装規則

すべての領域で次を完了条件に含める。

- Projectに属するRecordと参照先のProject一致をServer側で検査する
- Clientが送ったProject IDだけを認可根拠にしない
- 状態変更は、現在Version、実行権限、復元世代を検査してから適用する
- Command、Result、Event、Artifactは安定したIDで重複適用を防ぐ
- Secret、Token、ローカル絶対PathをLog、Artifact、Errorへ出さない
- Migrationには前進手順、互換期間、Rollbackまたは復旧手順を付ける
- Unit Test、DB Integration Test、APIまたはRunner契約Testを変更と同時に追加する
- 失敗時の利用者向け表示に、理由、次の操作者、解除手順を含める
- 要件、Test Case、実行結果、Evidenceの対応を更新する

### 4.1 工数の計上境界

950人日の二重計上を避けるため、次の境界を使う。

- IP-02、IP-03、IP-07、IP-08はDomain、API、Read Model、画面要件までを計上し、画面Componentと画面結合はIP-09へ計上する
- IP-01はCommandの共通IDと耐久送信境界、IP-04はWorkflow上のCommand意味、IP-05はRunnerの受信とOperation Journal、IP-09は通信Endpointと再接続結合を計上する
- Secret Scannerの実行枠とLocal QueueはIP-05、検査、隔離、伏字、Artifact送信と画面はIP-09へ計上する
- 各IPは領域内のUnit TestとIntegration Testを計上し、IP-12は複数領域をまたぐE2E、障害注入、Release Evidenceだけを計上する
- IP-10はDeploy、Restore、Rollbackの技術手順、IP-11はRelease用に固定したRunbook、リハーサル、展示手順を計上する

### 4.2 AWOP-13-08のTraceabilityと正規化再見積もり

AWOP-13-08では、P0チケットの数値見積もりを機械的に再集計する。標準計画950人日の値と各IPの責務境界は変更せず、親Ticketが子Ticketへ作業を移管した場合だけ親の見積もりを除外する。これは承認済みの新見積もりではなく、Coordinatorが判断するための差分である。

| IP | 標準工数 | P0生集計 | 親子重複除外 | P0正規化 | 差分 |
| --- | ---: | ---: | ---: | ---: | ---: |
| IP-01 | 35 | 62 | 5 | 57 | +22 |
| IP-02 | 60 | 109 | 41 | 68 | +8 |
| IP-03 | 45 | 45 | 0 | 45 | 0 |
| IP-04 | 160 | 160 | 0 | 160 | 0 |
| IP-05 | 130 | 175 | 26 | 149 | +19 |
| IP-06 | 45 | 45 | 0 | 45 | 0 |
| IP-07 | 125 | 125 | 0 | 125 | 0 |
| IP-08 | 80 | 90 | 10 | 80 | 0 |
| IP-09 | 115 | 115 | 0 | 115 | 0 |
| IP-10 | 75 | 83 | 0 | 83 | +8 |
| IP-11 | 25 | 25 | 0 | 25 | 0 |
| IP-12 | 25 | 25 | 0 | 25 | 0 |
| IP-13 | 30 | 30 | 0 | 30 | 0 |
| **合計** | **950** | **1089** | **82** | **1007** | **+57** |

集計の前提は、`implementation-tasks/*/tickets/*.md` のうち `優先度：P0` かつ数値のある `見積もり` を対象とし、各親Ticketの正式な「分割済み子チケット」または「分割結果」表から置換対象の子集合を導出することである。親の見積もりは、親Ticketと正式な子Ticketがすべて存在し、P0かつ数値見積もりで、子の合計が親と一致する場合だけ除外する。現行の置換対象は、`AWOP-01-06` の5人日（D0／D1／PROP）、`AWOP-02-01` の10人日（D0〜D3）、`AWOP-02-02` の8人日（D0〜D3）、`AWOP-02-03` の7人日（D0〜D3）、`AWOP-02-05` の10人日（D0〜D3）、`AWOP-02-06` の6人日（D0〜D2）、`AWOP-02-07` の7人日（D0〜D3）、`AWOP-05-01` の16人日（P1〜P5）、`AWOP-05-02` の12人日（C0〜C2）、`AWOP-05-03` の10人日（D0〜D3）、`AWOP-08-01` の10人日（C0〜C2）である。CANCELEDとなった旧Ticketは現行P0集計と実装順から除外し、履歴だけを各Ticket本文に残す。親表にない補足Evidence／品質Ticketや、表でP0工数対象外と明記された追補は置換集合へ含めず、通常のP0集計または明示されたP0対象外の規則に従う。P1の8チケット20人日はP0差分へ含めず、別のRelease／品質計画で扱う。

差分の主な残Riskは、B-01、B-03〜B-08がOPENであること、AC-01〜AC-22と20.1の正式な実行Evidenceが未登録であること、領域別の作業実績が未入力であることである。差分を縮小するためにScopeを削らず、B決定、技術検証、実Testの結果を反映して再見積もりを更新する。

## 5. 領域別実装計画

### IP-01 システム境界と共通基盤

- 対応要件：[01 サービス概要とシステム境界](./requirements/01-overview.md)
- 標準工数：35人日
- 依存：IP-13の初期決定
- 後続：すべての領域

#### 実装順

1. Repository構成、Build、Lint、型検査、Unit Testの共通手順を作る。
2. Web、Workflow、Runner間で共有するID、状態、Command、Result、EventのSchemaを定義する。
3. PostgreSQLとPrismaを導入し、Migration、Test DB、Seedの実行手順を作る。
4. Project ID、Version、作成者、時刻、復元世代を持つ共通永続化規則を実装する。
5. Workflow状態遷移を副作用のない関数として検証できるTest Harnessを用意する。
6. 構造化Log、Correlation ID、Secret伏字の共通部を実装する。

#### 成果物と試験

- 再現可能な開発環境、Migration、Test Data
- Browser、Controller、Runner間のVersion付き契約
- Migrationの適用試験と、並行更新を再現するDB Test Harness
- Projectをまたぐ参照、古いVersion、古い復元世代を拒否する共通Test

#### 完了条件

空の環境から一つの手順でBuildとTestを実行できる。後続領域が独自の状態更新規則や認可方式を作らず、共通契約を利用できる。

### IP-02 Project、認証、権限

- 対応要件：[02 Project、認証、権限](./requirements/02-project-access.md)
- 標準工数：60人日
- 依存：IP-01
- 関連AC：AC-06、AC-20、20.1共通安全確認

#### 実装順

1. GitHub OAuth transaction、数値User ID、Application Session、Logoutと失効を実装する。
2. Project作成、Membership、標準Role、操作権限を実装する。
3. Taskの明示Assignee、Membership、Role／Permission、現在条件による受領境界を実装する。
4. Inviteの状態、Hash化Token、7日期限、確認Code、試行制限、再発行と取消しを実装する。
5. 受諾時にInvite、Code、発行者権限、対象Identityを一つのTransactionで再検査する。
6. Browser、Runner、Queue、Artifactへ共通のProject Scope認可を適用する。
7. Projectから外された場合は、そのProjectのBrowser認可とRunner Bindingを失効させ、実行中TaskをWAITINGにする。他ProjectのMembershipとRunner Bindingは維持する。
8. RoleまたはPermissionの途中変更は、IP-13で決めたAction Matrixに従って新規操作の拒否、継続、停止を分ける。Application Session全体を一律に失効させない。

#### 成果物と試験

- OAuth、Session、Project、Membership、Role、Permission、InviteのData ModelとAPI
- 招待発行、メール確認、受諾、拒否、取消し、期限切れの画面用APIとRead Model
- CSRF、Token再利用、Code総当たり、既知Project IDによる越境の否定Test
- Project退出後の対象Projectに対するBrowserとRunner拒否、他Projectの継続確認

#### 完了条件

AC-06とAC-20、および20.1のProject分離に関する項目が自動Testで通る。参加前の利用者にProject名や存在を返さない。

### IP-03 RequestとTask Contract

- 対応要件：[03 用語、Request、Task Contract](./requirements/03-request-contract.md)
- 標準工数：45人日
- 依存：IP-01、IP-02。Supervisor接続はIP-04とIP-05
- 関連AC：AC-01、AC-02、AC-16、AC-19、AC-22

#### 実装順

1. Requestの状態、Requesterだけが読める会話、取下げ操作を実装する。
2. Requesterが選んだRunnerへSupervisor処理を依頼する契約を作り、先にMockで接続する。
3. 質問、回答、Task Contract Draft生成と差し戻しを実装する。
4. Task Contractを上書き不可のVersionとして保存し、ApprovalをVersionへ固定する。
5. Goal、受け入れ条件、対象ProjectとRepository、変更を許可する範囲、変更禁止領域、仕様上と運用上の制約、非目標、Validation、既知Risk、Human Gate条件、EvidenceのSchemaを実装する。
6. 承認後に公開用Projectionを作り、会話履歴をProjectへ公開しない。
7. 再承認時に実行中TaskをWAITINGにし、再計画を要求する連携を実装する。
8. 個別Taskの実行範囲がTask Planに含まれ、Task Planが承認済みTask Contractの範囲に含まれることをTask作成時と再計画時に検査する。

#### 成果物と試験

- Request Chat、Draft確認、Approvalの画面用APIとRead Model
- Request、Conversation、Contract Version、ApprovalのAPIとAudit
- 未承認Requestの存在確認、古いVersionの承認、他人による承認を拒否するTest
- Supervisor遅延応答、Runner Offline、再承認中の同時更新Test

#### 完了条件

AC-01が通り、承認済みVersionだけをTask作成に使える。Requester以外は承認前のRequestと会話の存在を取得できず、Contract外またはTask Plan外の実行範囲を保存できない。

### IP-04 開発Workflow

- 対応要件：[04 開発Workflow](./requirements/04-workflow.md)
- 標準工数：160人日
- 依存：IP-01、IP-03、IP-05。受領はIP-06、MapはIP-08
- 関連AC：AC-02、AC-13、AC-14、AC-16、AC-19

#### 実装順

1. Task表示状態と内部工程の遷移表を作り、許可されない遷移を拒否する。
2. Run ControllerへTimeout、Retry上限、Worker起動条件、Lease連携を実装する。
3. Supervisor AdapterへClarifying、計画、Evidence統合、再計画の構造化入出力を実装する。
4. Explore Taskを独立したLifecycleとして実装し、Evidence受理と次処理決定をDONE条件にする。
5. Implementation WorkerをTask用Worktree、許可範囲、Task Contract Versionへ固定する。
6. VerifierとEvaluatorへ対象内容、Validation、結果、失敗種別、Verified Impactを記録させる。
7. 検証Snapshotを作成し、検証後にコード、Task Contract、Verified Impactのいずれかが変わった場合はVerifierとEvaluatorの合格を無効化する。
8. Finalizerへ自動と手動のCommit、Push、Draft PR操作を同じCommand契約で実装する。
9. 操作前に検証Snapshotとの一致を確認し、結果喪失時はGitとRemoteの実状態を照合する。
10. Integration Evidence、Map更新、未解決Gateを検査するServer側DONE判定を実装する。
11. FinalizerのCommand契約からForce Pushと自動Mergeを除外し、通常経路と再送経路の双方で拒否する。

手順1〜9をIP-04Aとして先行実装する。手順10〜11と、IP-07B、IP-08Bを使うRemote統合からDONEまでの結合をIP-04Bとして閉じる。

#### 成果物と試験

- 状態遷移表、Run Controller、SupervisorとWorkerのAdapter契約
- Explore、Implementation、Verifier、Evaluator、Finalizerの実行記録
- Codexを使わないMock Adapterによる決定論的なWorkflow Test
- Timeout、異常終了、Retry上限、検証後変更、Remote Head移動、結果通知喪失のTest
- SquashまたはCherry-pick後の内容照合Test

#### 完了条件

IP-04Aの中間Gateでは、Mock Adapterと実Codex Adapterの双方でRequest承認からDraft PR作成までを通し、TaskをREVIEWに留める。この時点ではAC-02とAC-14を合格にしない。

IP-04全体の完了は、IP-07B、IP-08B、IP-09との結合後とする。Remote基準Branchへの統合、検証内容との一致、Baseline Map更新、未解決Gateなしを確認してServerだけがDONEへ遷移させ、AC-02、AC-13、AC-14、AC-16、AC-19を通す。

### IP-05 Local Runner

- 対応要件：[05 Local Runner](./requirements/05-local-runner.md)
- 標準工数：130人日
- 依存：IP-01。認証BindingはIP-02
- 後続：IP-03、IP-04、IP-08、IP-09、IP-12

#### 技術検証

本実装の前に、実macOSで次を検証する。

- 親子processを含むprocess groupの正常停止と強制終了
- LaunchAgentのLogin起動、Crash後再起動、PAUSED復帰
- KeychainへのCredential保存、更新、失効
- Task用Worktree外、他Repository、認証情報への読み書き拒否
- Repository由来Commandの外部通信を既定拒否する方式
- IPv4、IPv6、localhost、LAN、link-local、子processを含む通信制御
- 環境変数、Worktree、CPU、Memory、実行時間の制限

#### 実装順

1. Runner登録CLI、Pairing Code、Device Credential、Keychain連携を実装する。
2. LaunchAgent設定、Runner状態、AVAILABLEとPAUSEDの切替を実装する。
3. Version付き接続Session、Heartbeat、Lease更新、Command受信を実装する。重いExecution、Artifact転送、Secret Scanner Queueの実行枠を分ける。
4. Operation JournalへCommand受信、開始、結果、再送、外部Git操作を耐久化し、副作用の開始前に操作Intentを保存する。
5. Project RepositoryとローカルPathのBinding、Runner Ownerの信頼確認を実装する。
6. Task用Worktree、環境変数Allowlist、process group、Timeout、資源制限を実装する。
7. AI Provider通信とRepository由来Commandの通信許可を分離する。
8. CheckpointへGit状態、完了Command、未確認操作、次の作業を保存する。
9. 切断時停止、再接続時照合、古いExecution拒否、新Execution再開を実装する。
10. B-06の決定に従い、配布、署名、更新または手動再配布手順を作る。

#### 成果物と試験

- macOS Runner実行物、登録CLI、LaunchAgent定義、配布手順
- Runner Command契約、Operation Journal、Checkpoint、Repository Binding
- 10秒Heartbeat、30秒Offline、60秒Lease更新失敗、30秒停止猶予の時間制御Test
- Network遮断、Server再起動、Runner Crash、process停止失敗、古いResult再送の障害Test
- 未許可Path、Secret環境変数、localhost、LAN、外部宛先へのAccess拒否Test

#### 完了条件

AC-07、AC-08、AC-17、AC-19のRunner側条件を実macOSで再現できる。切断前のExecutionが外部書き込みや状態更新を継続できない。AC-21に必要なSecret Scanner Queueの実行枠とRepository由来Commandの通信制限はInterface Testまでを行い、Secret検査、隔離、伏字、Provider二重許可をIP-09で結合した後にAC-21全体を判定する。

### IP-06 Task受領とTask Group

- 対応要件：[06 Task受領とTask Group](./requirements/06-task-assignment.md)
- 標準工数：45人日
- 依存：IP-01、IP-02、IP-04、IP-05。競合とMapを含む最終結合はIP-07、IP-08
- 関連AC：AC-03、AC-06、AC-07

#### 実装順

1. 明示Assignee、Membership、Role／Permission、依存、Queue、競合、Runner Binding、空き枠を一つの受領Predicateへまとめる。
2. Claim、Lease、Change Reservation、Execution作成、IN_PROGRESS遷移を一つのDB Transactionで処理する。Runner Commandは同じTransaction内またはIP-01で選んだTransaction連携済みの耐久送信境界へ登録する。
3. 同時受領時に一人だけが成功し、失敗者へ最新理由を返す。Command送信に失敗しても占有だけが不明な状態で残らないよう、再送またはWAITINGへの回復経路を持たせる。
4. Task Groupを枠として扱い、子TaskごとのAssignee、Claim、Lease、Reservationを独立して確定する。
5. FIFO、依存完了、保留、Queue投入日時の更新規則を実装する。
6. 完全停止したWAITINGではLeaseだけを解放し、Claim、Task Assignee、Task用Worktree参照、Change Reservationを維持する。
7. 他者対応待ちの間だけ別Taskを受領可能にする。元Taskが再開可能になった後は新規受領を止めるが、現在実行中の別Taskは強制停止しない。
8. 現在のTaskが終わった後に元Taskの再開を優先し、依存、競合、Baseline、Runner枠を再検査して新しいExecutionを作る。
9. 複数Runnerを持つUserでは、Repository Bindingと利用可否を満たすRunnerへLeaseを固定する。

#### 成果物と試験

- 受領Predicate、TransactionとCommand耐久送信の境界、Queue API、Task Group予約
- 競争状態をBarrierで再現するDB並行Test
- 子Task途中失敗、AssigneeまたはRole／Permission変更、依存完了直後の同時受領Test

#### 完了条件

AC-03、AC-06、AC-07が通る。二つのTaskが重なるChange Reservationを同時取得できず、部分的なTask Group予約を残さない。

### IP-07 競合、範囲変更、Human Gate

- 対応要件：[07 競合、範囲変更、Human Gate](./requirements/07-conflict-and-gates.md)
- 標準工数：125人日
- 依存：IP-07AはIP-01、IP-04の契約、IP-08A。IP-07BはIP-04、IP-06、IP-08B、IP-09のGate画面
- 関連AC：AC-04、AC-05、AC-11、AC-15、AC-18、AC-22

#### 実装順

1. Conflict Decision入力へContract、Task Impact、Map、Queue、Claim、ReservationのVersionを固定する。
2. READとWRITE、Repository、Node、操作、変更前後状態を使う機械判定を副作用のない関数で実装する。
3. NO_CONFLICT、DEPENDENCY、ASSIGNMENT_REQUIRED、WAITING_FOR_TURN、CONFIRMED_CONFLICT、NEEDS_HUMAN_DECISIONを理由と入力Version付きで返す。
4. File、Symbol、API、Dataなどの技術範囲が不明な場合はExplore Taskへ戻し、解消までImplementation Taskを作成しない。
5. 未登録Repositoryへの依存はBlockerとしてWAITINGにし、Project AdminがRepositoryを登録するか今回の対象外と確認するまで開始または再開しない。
6. ClarifyingとExploreの後も残る意味上の関係だけをConflict Reviewへ渡す。
7. 採用仕様またはProjectの優先順位が必要な場合はNEEDS_HUMAN_DECISIONとしてHuman Gateへ送る。
8. Human Gate、Blocker、承認、却下、差し戻し、再提出、再エスカレーションを実装する。
9. 実行中の書込範囲追加を停止し、承認後にMapと競合を再判定する。
10. 異なる責務を子Taskへ分割し、親Taskの継続可否を再計画する。
11. Cancel、Execution無効化、占有解放、Cancel Review、Remote照合を状態機械として実装する。
12. open PRのClose、Remote Branch削除、統合済み変更のRevert Request作成をFinalizer経由で実装する。

手順1〜3の機械判定と、手順4〜7の振り分け契約をIP-07AとしてIP-06Aへ先行提供する。Conflict Review、Human Gate、範囲変更、Cancelの実処理はIP-07Bで閉じる。

#### 成果物と試験

- Version付きConflict入力、判定理由、解除条件、決定履歴
- Human Gate、Blocker、Cancel ReviewのDomain、API、画面用Read Model
- 同じ入力の決定論、古い判定適用拒否、競合Task同時受領のTest
- 技術範囲不明、未登録Repository、意味関係不明、仕様判断を別経路へ振り分けるTest
- Gate承認直後の別Task予約、Cancel中の後発Git結果、Runner Offline中Cancelの障害Test

#### 完了条件

AC-04、AC-05、AC-11、AC-15、AC-18、AC-22が通る。AIの判断だけで仕様競合を解消せず、古い判定で受領や再開が成立しない。

### IP-08 MapとRepository解析

- 対応要件：[08 MapとRepository解析](./requirements/08-maps.md)
- 標準工数：80人日
- 依存：IP-01、IP-05。Task連携はIP-04
- 後続：IP-07、IP-04のDONE判定

#### 実装順

1. Map Version、Node、Edge、Change Set、Task Impact、Evidenceの最小Schemaを実装する。
2. Generic AnalyzerでDirectory、File、Git差分、基準Commitを抽出する。
3. Analyzer出力を変更案として受け付け、Source本文と絶対PathをServerへ送らない。
4. Version 0、初期解析、Draft、修正、Project Admin確定を実装する。
5. Supervisorが関連範囲だけからImpact Mapとの関係を提案できる契約を作る。
6. PLANNED、VERIFIED、BASELINEのTask ImpactをWorkflowへ接続する。
7. Remote統合後に変更Fileと周辺Nodeを増分解析し、Verified Impactと比較する。
8. Nodeの継続、PROPOSED、ACTIVE、RETIRED、MERGEDを実装する。
9. 自動一致しない変更をMap Change Approvalへ送り、承認後に新Versionを適用する。

手順1〜3をIP-08Aとして先行し、File単位のMapとTask Impact入力をIP-07Aへ提供する。手順4〜9をIP-08Bとし、Impact Map、初期確定、増分更新、Map Change Approvalまでを閉じる。

#### 成果物と試験

- Map Schema、Generic Analyzer、Analyzer Adapter Interface
- Baseline Draft、Map閲覧、Change Set確認のAPIと画面用Read Model
- Demo Repositoryによる初期解析、Task Impact、増分更新Fixture
- 古いMap Version、Node統合、File Rename、解析未対応形式、部分失敗のTest

#### 完了条件

AC-09とAC-12が通る。追加AnalyzerがなくてもFile単位でMapと競合判定を利用でき、解析できない関係を確定情報として保存しない。

### IP-09 Dashboard、内部API、Artifact

- 対応要件：[09 Dashboard、内部API、Artifact](./requirements/09-interface-and-artifacts.md)
- 標準工数：115人日
- 依存：IP-01、IP-02、IP-05。各機能画面はIP-03〜IP-08
- 関連AC：AC-01〜AC-22の画面、通信、Artifact条件。特にAC-10、AC-21

#### 実装順

1. Browser APIとRunner APIへ認証、Schema Version、Error Code、Operation ID、Size上限を定義する。
2. Runner Commandを送信前に耐久化し、同じIDの再送と異内容を区別する。
3. Project一覧、Dashboard、Task Board、Task Detailを機能の進捗に合わせて実装する。
4. Request Chat、Approval、Human Gate、Runner、Project設定画面を接続する。
5. Map、Artifact、Evidence、Validation、Integration Confirmationを接続する。
6. Project AdminによるProviderとAdapterの許可、Runner OwnerによるProvider Account利用許可を別Recordとして管理し、両方が有効な場合だけAI CLIを起動する。認証情報はServerへ保存しない。
7. 招待メールAdapterを実装し、メールアドレス、URL、Token、確認Code以外のProject情報を送信Payloadへ入れない。
8. Artifact Metadataと添付Storageを分け、手動添付には送信前Previewを付ける。
9. Local RunnerにSecret検査、隔離、伏字、再検査、再送を実装し、IP-05のSecret Scanner Queueへ接続する。
10. Audit Eventの共通Schema、必須Event、検索、権限制御を実装する。
11. WAITING、disabled、Offline、空状態、通信失敗へ具体的な解除手順を表示する。

#### 成果物と試験

- 主要画面、Browser API、Runner API、Artifact Storage、Audit Event
- API契約Test、権限別UI Test、再送と逆順Event Test
- Provider二重許可の途中失効と、招待メールPayloadへProject情報が入らないことのTest
- Secret候補、Scanner失敗、Queue上限、手動添付PreviewのTest
- 操作不能理由、Loading、空状態、Errorから回復する画面Test

#### 完了条件

利用者がAC-01〜AC-22で必要な操作と状態確認をWebから行える。未検査Artifact、完全Diff、Raw Log、未加工Sessionを自動送信しない。

### IP-10 デプロイと非機能要件

- 対応要件：[10 デプロイ構成と非機能要件](./requirements/10-deployment-and-quality.md)
- 標準工数：75人日
- 依存：IP-01。復元E2EはIP-02〜IP-09
- 後続：IP-11、IP-12

RPO、RTO、容量上限、性能閾値、Alert条件は現行要件に数値がない。IP-13で要承認の設計判断として記録し、承認前の仮値を受け入れ基準として固定しない。

#### 実装順

1. 早期に本番相当のStagingを作り、Caddy、TLS、Web、Controller、PostgreSQL、Artifact Volumeを配置する。
2. Deploy、Migration、設定更新を再現可能な手順または構成定義にする。
3. DBとArtifactの整合したBackup、検査、保持、外部保存を実装する。
4. Restore時に復元世代を更新し、Execution、Lease、Session、Credential、未完了Commandを失効させる。
5. Runner再認証、WAITING化、Local GitとRemoteの照合を実装する。
6. Rollback、Migration失敗、VPS再起動、Artifact欠損の手順を作る。
7. 認証、認可拒否、Queue age、Heartbeat、Retry、stale拒否、Storageを監視する。
8. 公開ベータ容量で負荷試験とSoak Testを実施し、2GB構成の可否を判断する。
9. Project越境、Secret、認証情報、未許可外部通信を対象にSecurity Reviewを実施する。

#### 成果物と試験

- Staging、本番候補構成、DeployとRollback手順
- Backup、Restore、復元世代、Runner再認証、監視とAlert
- VPS再起動、Backup巻き戻し、DBとArtifact不一致、容量超過の障害Test
- Project分離、Credential失効、Secret非記録のSecurity Test

#### 完了条件

次をすべて満たす。

- TLSを使うStagingと本番候補へ再現可能にDeployできる
- Project分離、認証情報非送信、信頼済みRepository境界のSecurity Testが通る
- Claim、Reservation、古いExecution、Map Version、操作再送の整合性Testが通る
- AC-17と20.1の復旧条件が通り、承認済みRTO内にBackupから復元できる
- 復元前のResult、Event、Artifact、Git操作報告を受理しない
- Project、Repository、Runner、Analyzer Adapterを追加しても既存Migrationと認可境界を壊さない契約Testが通る
- 公開ベータ容量でHeartbeat遅延、PC負荷、AI利用範囲、Server資源が承認済み閾値内に収まる
- 監視とAlertからRunbookの対象手順へ到達できる

### IP-11 公開ベータ計画

- 対応要件：[11 公開ベータ計画](./requirements/11-release-plan.md)
- 標準工数：25人日
- 依存：IP-01〜IP-10、IP-12

#### 実装順

1. Release CandidateのCommit、Migration、設定、Test Dataを固定する。
2. Demo RepositoryとDemo Projectを再生成する手順を作る。
3. Deploy、Rollback、Backup Restore、Demo初期化、障害時説明のRunbookを作る。
4. 新しいmacOS利用者がRunner登録から最初のTaskまで実行する確認を行う。
5. 同じRelease Candidateと初期化済みデータでDemoを三回連続実行する。
6. Feature Freeze後はRelease Blocker修正だけを取り込み、関連回帰Testを再実行する。

#### 成果物と試験

- Release Candidate、Release Checklist、Runbook、Demo Data
- 別端末からの初回利用記録、三回連続DemoのEvidence
- Rollback後に同じ手順で再Deployできることの確認記録

#### 完了条件

19.5のRelease Readiness Gateを全件満たす。必須Testの未実行や判定不能を合格にせず、重大障害が残る場合は延期または明示的なScope変更へ進む。

### IP-12 受け入れシナリオ

- 対応要件：[12 受け入れシナリオ](./requirements/12-acceptance-scenarios.md)
- 標準工数：25人日
- 依存：Test HarnessはIP-01から開始。合格判定はIP-02〜IP-10
- 後続：IP-11

#### 実装順

1. 要件節、A決定、AC、Test Case、Evidenceの対応表を作る。
2. Test Data、複数User、複数Project、複数Runner、Git Remoteを再生成できるFixtureを作る。
3. AC-01〜AC-22を自動Testと手動確認へ分類する。
4. 二重受領、重複Event、逆順Event、古いVersionを障害注入で再現する。
5. Runner切断、強制停止、Checkpoint再開、Cancel中再接続を実macOSで再現する。
6. 検証後変更、Remote Head移動、Squash、Cancel後Merge相当の差異を再現する。
7. Backup巻き戻し、Project越境、Secret送信、未許可通信を拒否する。
8. Test結果とLogをSecret検査後にEvidenceとして保存する。

#### 成果物と試験

- Traceability表、Test Case、Fixture、障害注入Harness、Evidence索引
- ACごとのPASS、FAIL、ERROR、未実行と再試験履歴

#### 完了条件

AC-01〜AC-22と20.1の結果をRelease Candidateへ対応付けて保存する。失敗後は影響する回帰Testを再実行し、Demoの連続成功回数を最初から数え直す。

### IP-13 決定事項と設計開始条件

- 対応要件：[13 決定事項と設計開始条件](./requirements/13-decisions.md)
- 標準工数：30人日
- 依存：なし
- 後続：IP-01〜IP-12

#### 実装順

1. A-01〜A-24をData Model、状態遷移、Security境界へ対応付ける。
2. B-01〜B-08へ決定者、期限、選択肢、影響、採用結果を記録する。
3. C-01〜C-08を初期リリースへ混入させず、代替動作をTest Caseへ反映する。
4. Runner隔離、DB排他、内容同一性、Backup復元を小さな技術検証で確認する。
5. OAuthとSession、途中権限失効、複数Runner、Task Group原子性の詳細を決める。
6. Validation結果、Audit Event、容量、RPO、RTO、保持と削除の合格条件を決める。
7. 要件へ安定IDを付け、AC、Test Case、Evidenceの雛形を作る。
8. 技術検証後に工数とCritical Pathを再見積もりする。

#### 成果物と試験

- ADR、決定記録、技術検証結果、更新済み見積もり
- 要件IDとTraceability表の雛形
- 未決定のまま残す項目の安全側動作と、実装を止めるGate

#### 完了条件

後から変更するとData Model、Security境界、Workflowを作り直す項目が残っていない。残るB決定には担当者と決定Gateがある。

## 6. 横断マイルストーン

| Milestone | 成立条件 | 主なEvidence |
| --- | --- | --- |
| M0 基盤確定 | IP-01とIP-13が完了 | ADR、Schema、Test Harness、再見積もり |
| M1 共同作業 | Project作成からContract承認まで完了 | AC-01、AC-06、AC-20 |
| M2 AI実行の中間Gate | CodexがWorktreeを変更し、検証後にDraft PRを作成してREVIEWに留める | AC-16、AC-19。AC-02、AC-13、AC-14は中間Evidenceであり未合格 |
| M3 協調制御 | Map、競合、Human Gate、Checkpoint再開が連動 | AC-04、AC-05、AC-07、AC-09、AC-11、AC-15 |
| M4 安全な完了 | Private Repository境界、Remote照合、Map更新、DONE、Cancel、復元が完了 | AC-02、AC-08、AC-10、AC-12、AC-13、AC-14、AC-17、AC-18、AC-21、AC-22 |
| M5 公開可能 | Release ReadinessとDemo三回連続が完了 | AC全件、20.1、Runbook |

## 7. 進捗管理

各IPをEpic、実装順の各番号をFeatureとして登録する。Featureは1〜5人日に収まるTaskへ分割し、次を記録する。

- 対応する要件節、A決定、AC
- 変更するComponentとData Model
- 許可範囲と変更しない範囲
- 依存TaskとMigration順序
- Unit、Integration、E2Eの追加内容
- 完了時に保存するEvidence
- Rollbackまたは安全な無効化方法

週次報告では、消化人日より先にMilestoneの未成立条件を確認する。Critical Path上のBlocker、悲観側へ動いた前提、要件変更を分けて記録し、残工数を更新する。
