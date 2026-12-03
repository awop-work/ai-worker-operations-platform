# AWOP-13-20: Project単位のRepository排他所属とControl Server負荷境界

- 状態：DONE
- 優先度：P0
- 見積もり：3人日（Decision追補）
- 対応要件：`requirements/02-project-access.md` 4.1・4.5、`requirements/06-task-assignment.md` 9、`requirements/07-conflict-and-gates.md` 10、`requirements/10-deployment-and-quality.md` 18、`requirements/12-acceptance-scenarios.md` 20、`requirements/13-decisions.md` 21
- 対応AC：RepositoryのService-wide排他登録、Project間公平性、過負荷時のbackpressureと安全系通信継続
- 依存：A-11、A-12、A-15、AWOP-02-02、AWOP-02-07、AWOP-06-05、AWOP-13-07（すべてDONE）
- Group：AWOP-13-20
- Integration target：仕様Repositoryの現在Branch
- Group Branch：仕様Repositoryの現在Branch

## 目的

Projectを完全な分離境界として扱うため、一つのCanonical Repositoryを同時に複数Projectへ登録できないことを確定する。また、一つのControl Serverで複数Projectを管理しても、特定Projectの大量Taskや高負荷処理が他ProjectのHeartbeat、Cancel、結果報告、Task実行機会を奪わない負荷境界を確定する。

## 承認済み方針

- 一つのCanonical Repository Identityは、Service全体で同時に一つのProjectだけへ所属できる。基準Branch、表示名、SSH／HTTPS形式の違いで別Repositoryとして登録できない
- 登録競争はControl ServerのTransactionとDatabase一意制約で直列化し、一件だけ成功させる。拒否応答から他ProjectのID、名称、Member、Task、登録者を推測できる情報を返さない
- 別Projectに属するRepositoryを移す場合、直接の付替えは行わない。元Projectの実行中Task、Claim、Lease、Change Reservation、Runner Binding、未確認の外部Git操作を解消し、監査付きで登録解除した後に新Projectへ登録する
- Project間で意味が似たTaskを比較してFIFOや競合にしない。FIFO、依存、競合判定は同一Projectの管理対象内で行う。ForkなどCanonical Identityが異なるRepositoryは別Repositoryとして扱う
- Control Serverの実行可能Queueと高負荷Job Queueを無制限に増やさず、Service全体とProject単位の有界Admissionを設ける。上限到達時は部分状態を作らず、安定した理由Codeと再試行可能時期を返す
- Heartbeat、Cancel、Lease失効、安全停止、実行結果／報告の受理は、新規Task投入、解析、Map更新、Artifact処理より先に処理できる予約容量または分離Queueを持つ。過負荷を理由に受理済みOperationを黙って破棄しない
- Projectをまたぐ実行候補はGlobal FIFOにせず、Project単位で公平に選ぶ。同一Project内の依存、競合、FIFOを維持したまま、一つのProjectが他Projectを継続的にstarvationさせない
- 件数、同時処理数、待ち時間、再試行間隔のProduction初期値は推測で固定せず、AWOP-10-08のLoad／Soakで2 GB構成と4 GB再検証条件を測定して決定する。閾値未決定のままProductionを開始しない

## Write Scope

- `requirements/02-project-access.md`
- `requirements/05-local-runner.md`
- `requirements/06-task-assignment.md`
- `requirements/07-conflict-and-gates.md`
- `requirements/10-deployment-and-quality.md`
- `requirements/12-acceptance-scenarios.md`
- `requirements/13-decisions.md`
- `docs/adr/0002-database-table-definitions.md`
- `implementation-tasks/02-project-access/README.md`
- `implementation-tasks/02-project-access/tickets/AWOP-02-09-service-wide-repository-ownership.md`（新規）
- `implementation-tasks/06-task-assignment/README.md`
- `implementation-tasks/06-task-assignment/tickets/AWOP-06-09-project-fair-admission.md`（新規）
- `implementation-tasks/10-deployment-and-quality/tickets/AWOP-10-08-capacity-test.md`
- `implementation-tasks/10-deployment-and-quality/tickets/AWOP-10-08-C0-load-data-metrics.md`
- `implementation-tasks/10-deployment-and-quality/tickets/AWOP-10-08-C1-soak-capacity-decision.md`
- `implementation-tasks/13-decisions/A-DECISION-MAPPING.md`
- `implementation-tasks/13-decisions/TRACEABILITY.md`
- `implementation-tasks/13-decisions/open-decisions.md`
- `implementation-tasks/summaries/tickets/13-decisions/AWOP-13-20/`のうち担当Workerが本Ticket用に新規作成するSummaryだけ

Workerは本Ticket、Ticket状態、各領域READMEの状態欄、`implementation-tasks/EXECUTION_ORDER.md`、既存DONE Ticket、過去Summary、Product Source、Schema、Migration、Test、Package、`.agents/`を変更しない。新規実装Ticketは`BACKLOG`で作成し、Repository所有先、依存、Write Scope、受け入れ条件、局所Validationを明示する。Product実装は行わない。

## 対象

- [x] Canonical Repository IdentityのService-wide排他所属、登録競争、情報非開示、解除後再登録の境界を要件とDecisionへ反映する
- [x] Project間で意味類似を比較せず、同一Project内だけで依存、競合、FIFOを判定する境界を明記する
- [x] 有界Admission、安全系通信の予約容量、Project間公平Scheduling、過負荷時の明示拒否／再試行を非機能要件へ反映する
- [x] Production閾値を未決定事項として管理し、AWOP-10-08のLoad／Soakで決定するGateを追加する
- [x] Repository排他所属と負荷制御の受け入れシナリオを追加する
- [x] Control Plane実装用のAWOP-02-09とAWOP-06-09をBACKLOGのDecision追補として起票し、既存標準工数の合計を変えず、AWOP-10-08系Ticketへ負荷Evidenceを追加する
- [x] Decision Mapping、Traceability、未決定事項管理簿を新しい決定とAcceptanceへ同期する

## 対象外

- Product Source、Schema、Migration、API、Queue、Scheduler、UI、Test、Deployment設定の実装
- Production閾値の推測による決定、VPS増設、複数Control Server、分散Queue、Kubernetes、外部Message Brokerの追加
- Repositoryの自動探索、GitHub Repository Scopeの追加、既存Repository Dataの移管・削除・Backfill
- 別Projectの情報を返す管理者向け検索、Project間Conflict Engine、Project間FIFO
- 外部Service接続、契約、Resource作成、Data送信、Commit、Push、PR作成

## 受け入れ条件

- [x] 一つのCanonical RepositoryがService全体で一つのProjectにだけ所属し、別Branch・別表示名・SSH／HTTPS aliasで排他制約を迂回できない
- [x] 競合する同時登録は一件だけ成功し、他Projectの存在またはMetadataを応答へ含めず、部分登録を残さない
- [x] 登録解除と再登録は未完了の実行・占有・Binding・外部Git操作を解消してから監査付きで行い、直接付替えを認めない
- [x] Project間ではFIFOや意味競合を判定せず、同一Project内の既存FIFO・依存・競合規則を維持する
- [x] 別Canonical IdentityのForkは独立したRepositoryとして同一Projectまたは別Projectへ所属でき、同一Projectに属する場合だけ既存のRepository横断競合判定へ含める
- [x] Queue／高負荷JobがService全体とProject単位で有界になり、過負荷時に部分状態やsilent dropを作らない
- [x] 高負荷Projectが存在しても、別ProjectのHeartbeat、Cancel、安全停止、結果報告と実行機会がstarvationしない
- [x] Production閾値はAWOP-10-08の実測Decision Gateへ残り、未決定の値を仕様へ作り出していない
- [x] 新規実装Ticketが所有Repository、依存、Write Scope、Acceptance、Validationを持ち、既存Ticketとの重複実装を要求しない
- [x] 変更がWrite Scope内に限定され、既存の受入済み差分と進行中AWOP-05-10-F10を変更していない

## 検証

- [x] `rg`でProject／Repository、FIFO、Queue、Load／Soak、Decision、AC、Ticket参照の整合を確認する
- [x] Node.js標準機能の局所構造検査でA-25、B-09、AC-23、後続Ticket、Traceabilityの対応を確認する（現行仕様Repositoryには`check:decisions` Scriptを設けない）
- [x] Ticket ID、依存、Repository所有先、Write Scope、状態、Traceabilityの局所整合を確認する
- [x] `git diff --check`
- [x] Secret、Credential、Token、`.env*`値、Raw Log、ローカル絶対PathがSummaryへ含まれないことを確認する

## Coordinator実行記録

- Group：AWOP-13-20
- Integration target：仕様Repositoryの現在Branch
- Group Branch：仕様Repositoryの現在Branch
- 所有者：Coordinator
- Child Task：AWOP-13-20、担当WorkerはDispatch時に決定
- Coordinator所有：本Ticket、`implementation-tasks/EXECUTION_ORDER.md`、各領域READMEの状態欄、受入チェックボックス、状態変更

## 実装メモ

このTicketは仕様と後続実装計画だけを更新する。既存のProject-scoped Repository一意性をService-wide一意性へ置き換えるため、後続実装では既存Migrationを編集せず前方Migrationを使う。負荷対策は単一VPS・単一Active Workflow Controllerを維持し、有界Admission、優先処理、公平選択、観測可能性の最小構成に限定する。
