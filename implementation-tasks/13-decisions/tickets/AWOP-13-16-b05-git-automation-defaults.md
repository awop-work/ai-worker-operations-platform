# AWOP-13-16: B-05 Git自動化初期値の承認反映

- 状態：DONE
- 優先度：P0
- 見積もり：3人日
- 対応要件：`requirements/04-workflow.md` 7.7、`requirements/11-release-plan.md` 3、`requirements/12-acceptance-scenarios.md` AC-13、`requirements/13-decisions.md` B-05
- 対応AC：AC-13、20.1共通安全確認、Decision管理簿整合Gate
- 依存：AWOP-13-15（DONE）、B-05 Revision 1の決定責任者・必須Review承認（2026-08-30T20:24:35Zに確認済み）

## 目的

B-05の通常ProjectにおけるGit自動化初期値を承認済みDecisionとして要件、Decision管理簿、影響Ticketへ一貫して反映し、明示設定前の自動Git書込みを防ぐ。

## 承認済み方針

- 通常Project作成時は、自動Commit、自動Push、Draft PR自動作成をすべて`OFF`とする
- Demo Projectは、自動Commit、自動Push、Draft PR自動作成をすべて`ON`とする既存方針を維持する
- 三つの設定はProject単位の独立したON／OFFとして保持し、`OFF`は操作禁止を意味しない。Task AssigneeはWebから同じFinalizerを手動実行できる
- 自動／手動を問わず、Commit完了後だけPush、Push完了後だけDraft PRを許可する。後段だけを`ON`にしても前段未完了を自動補完または迂回しない
- 自動／手動のどちらにもTaskごとの追加Human Gateを設けず、既存のSnapshot照合、Operation ID、再送、Audit、安全停止を共通利用する
- 初期値の説明は、通常Projectでは三操作が初期状態で無効であり、必要に応じてProject設定で有効化でき、無効のままでも手動実行できることを一意に伝える
- Force Push、自動Merge、Git CredentialのControl Server保存、GitHub操作の新規実行、外部Repository接続は本Decision反映に含めない

## Write Scope

- `requirements/04-workflow.md`
- `requirements/11-release-plan.md`
- `requirements/12-acceptance-scenarios.md`
- `requirements/13-decisions.md`
- `docs/adr/0002-database-table-definitions.md`
- `implementation-tasks/04-workflow/tickets/AWOP-04-09.md`
- `implementation-tasks/04-workflow/tickets/AWOP-04-09-D0-finalizer-commit-command.md`
- `implementation-tasks/04-workflow/tickets/AWOP-04-10.md`
- `implementation-tasks/04-workflow/tickets/AWOP-04-10-D0-finalizer-push-pr-sequencing.md`
- `implementation-tasks/09-interface-and-artifacts/tickets/AWOP-09-04-action-screens.md`
- `implementation-tasks/09-interface-and-artifacts/tickets/AWOP-09-04-C2-project-runner-settings-ui.md`
- `implementation-tasks/13-decisions/ACTION-MATRICES.md`
- `implementation-tasks/13-decisions/QUALITY-DECISIONS.md`
- `implementation-tasks/13-decisions/TRACEABILITY.md`
- `implementation-tasks/13-decisions/open-decisions.md`
- `implementation-tasks/summaries/tickets/13-decisions/AWOP-13-16/`

Workerは正式Ticket、Ticket状態、`implementation-tasks/EXECUTION_ORDER.md`、DONE Ticket、過去Summary、Product Source、Schema、Migration、Test、Package、画像、`.agents/`を変更しない。

## 対象

- [x] B-05をRevision 1の`APPROVED`へ変更し、最終決定値、承認記録、Decision Hash、承認履歴を同じ正規化値で記録する
- [x] 通常Projectの自動Commit、自動Push、Draft PR自動作成をすべて`OFF`、Demo Projectをすべて`ON`として要件・未完了Ticket・決定表へ反映する
- [x] `OFF`でも同じFinalizerをWebから手動実行できることと、Commit→Push→Draft PRの前段完了条件を維持する
- [x] 明示設定前の通常Projectで自動Git書込みを行わず、Force Push、自動Merge、Credential保存、外部Git操作を本Decision反映へ追加しない
- [x] Summaryに反映Path、Decision Hash、Validation、既存Baseline失敗、意図して維持した未決定事項を記録する

## 対象外

- Product Source、Schema、Migration、Test、UI Component、Finalizer、Git process、GitHub CLI処理の実装
- GitHubまたはRemote Repositoryへの接続、Commit、Push、PR作成、外部Data送信
- Force Push、自動Merge、TaskごとのHuman Gate、追加設定、Feature Flagの導入
- B-06〜B-08の決定、DONE Ticketと過去Summaryの歴史改変
- 正式Ticketの本文・状態・チェックボックスと`implementation-tasks/EXECUTION_ORDER.md`の更新

## 受け入れ条件

- [x] B-05が`APPROVED`で、Revision、責任者、必須Review、最終決定値、Decision Hash、最新承認履歴が一致する
- [x] 通常Projectは三操作とも`OFF`、Demo Projectは三操作とも`ON`と一意に読める
- [x] `OFF`は手動実行を禁止せず、自動／手動が同じFinalizerのSnapshot照合、Operation ID、再送、Auditを使う
- [x] PushはCommit完了後、Draft PRはPush完了後だけ許可され、後段設定だけで前段を迂回しない
- [x] 通常Projectの明示設定前にCommit、Push、Draft PRが自動実行されない
- [x] Force Push、自動Merge、CredentialのControl Server保存、外部Git接続を新たに要求しない
- [x] B-06〜B-08は`OPEN`を維持し、本Decisionの値と混同しない
- [x] 変更がWrite Scope内に限定され、正式Ticket、実行順、DONE Ticket、過去Summary、実装コードを変更していない

## 検証

- [x] `rg`で要件、Decision管理簿、未完了Ticket、決定表、ADRのB-05参照と三つの初期値を確認する
- [x] Decision Hashを既存Checkerの正規化規則で計算し、現在値と最新承認履歴が一致することを確認する
- [x] `npm run check:decisions`（既存Baseline失敗は本Ticket固有か切り分ける）
- [x] Ticket ID、依存、Traceability、見積もり、Write Scopeの整合確認
- [x] `git diff --check`

## Coordinator実行記録

- Group：AWOP-13-16
- Integration target：`codex/awop-13-13-b01-decision`
- Group Branch：`codex/awop-13-14-remove-work-area-capability`
- 所有者：Coordinator
- Base commit：`263d82b57a3a77fbdbfc905f0b10aa1c14670b06`
- Worktree：現在のDecision反映用Group Branch。受入済みAWOP-13-14／13-15とCoordinator規約変更を保持する
- Child Task：AWOP-13-16、担当WorkerはDispatch時に決定
- Coordinator所有：本Ticket、`implementation-tasks/EXECUTION_ORDER.md`、受入チェックボックス、状態変更

## 実装メモ

B-05はProduct責任者、Workflow・Git実装担当、Security担当のReviewを、単独で開発を進める同一の開発責任者が完了した。役割は記録上分離し、人数を増やしたと解釈しない。

Workerは既存の受入済みDecision差分とCoordinator規約変更を削除、巻戻し、再構成せず、本TicketのWrite Scopeだけを追加変更する。正式Ticketと実行順はCoordinatorがEvidence確認後に更新する。

## Coordinator受入確認

- Worker Summary、実差分、受け入れ条件、Write Scopeを照合した
- B-05の正規化Hashを既存Checkerの`buildDecisionHash`で再計算し、現在値と最新承認履歴が`sha256:ad6072784b1b8bac5e8ffef699d0bbd6422a66ba459f738ae21c891db1518664`で一致することを確認した
- Agent sessionが停止表示になった後にRuntime Reportを復旧したが、worker-1 hostの終了処理は継続しており、最終書込みと競合して復旧Reportへ古いHashが残った。Hostが後から生成した`coordination-report.json`は正しい最終内容だが、Runtimeがすでに`REVIEW`だったため送信だけが拒否された。正式なEvidenceはHost生成Report、現在のDecision管理簿、最新承認履歴、Worker Summary、Coordinator再計算結果とする。Agentの起動・停止操作は行っていない
- `npm run check:decisions`はRepository既存のTicket ID `AWOP-10-16`重複で失敗した。B-05固有のHash・状態・履歴・反映内容には不整合がない
- `implementation-tasks/EXECUTION_ORDER.md`と本Ticketの更新はCoordinator所有の受入作業であり、Worker Write Scope違反には含めない
