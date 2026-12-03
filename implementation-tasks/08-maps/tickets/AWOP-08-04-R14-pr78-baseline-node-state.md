# AWOP-08-04-R14: PR #78 確定済み初期Baseline Node状態の反映

- 状態：DONE
- 優先度：P0
- 見積もり：1人日（PR再レビュー追補）
- 種別：PRレビュー追補
- 対応要件：`requirements/08-maps.md` §13.8、§13.10、§13.11、`requirements/09-interface-and-artifacts.md` §16.4、ADR 0006
- 対応AC：AWOP-08-04親TicketのAC-09
- 親チケット：AWOP-08-04
- 対象PR：#78
- 依存：AWOP-08-04-R9、AWOP-08-04-R10、AWOP-08-04-R11、AWOP-08-04-R12

## 目的

Project Adminが初期解析Draftを確定したとき、既存Repositoryの確定済みBaseline Mapとして取得できるNode状態を`ACTIVE`で保存する。解析途中のDraft提案状態は`PROPOSED`のまま保持する。

## Group実装境界

Group ID、Integration target、Group BranchはR9〜R12と同じ`AWOP-08-04-PR78-FOLLOWUP`／`main`／PR #78専用Branchとする。R9〜R12の受入後、R13と並列に同じGroup Branch上で実装する。R15が共有するconfirm永続化境界は本Ticketの受入後にのみ変更できる。

## Write Scope

- `src/control-server/persistence/baseline-draft-repository.ts`
- `tests/integration/awop-08-04-baseline-draft-persistence.test.ts`
- `implementation-tasks/summaries/tickets/08-maps/AWOP-08-04-R14/`（新規Summaryのみ）

R9のBinding、R13のDraft入力契約、R15のTask／Evidence provenance、`prisma/schema.prisma`、Migration、Runner／API／画面、既存Ticket状態、`EXECUTION_ORDER.md`は変更しない。

## 対象

- [x] 初期解析Draftのconfirmで作る`MapVersionNode`のNode状態を`ACTIVE`として保存する
- [x] 保存済みDraft、Draft History、解析提案のNode状態は`PROPOSED`のまま保持する
- [x] 既存Versionからcarry-forwardするNode／Edge snapshotの状態、Node identity、stale／rollback境界を維持する
- [x] 実DB queryでconfirm後のNode状態とDraft／Historyの提案状態を検証する

## 対象外

- Draftの自動反映、Project Admin以外のconfirm、stale Version／Audit／rollback規則の変更
- 増分解析、Task Impact、Remote統合後の追加Lifecycle
- 初期解析Task／Evidenceの追加、Schema／Migration、Runner Transport、画面／Route

## 受け入れ条件

- [x] 構造化された初期Baseline DraftをProject Adminがconfirmした後、新MapVersionの全Node snapshotを`ACTIVE`としてqueryできる
- [x] 同じconfirm後もDraft本体とHistoryの提案Nodeは`PROPOSED`であり、提出前のDraftが直接Mapへ反映されない
- [x] 複数Repositoryのcarry-forward、旧Version不変、stale／invalid／rollbackの既存挙動を回帰させない
- [x] 対象DB Integration、対象Typecheck／Lint、`git diff --check`が成功する

## 検証

- [x] 専用loopback PostgreSQL `awop_test`でconfirm後の`MapVersionNode.status`、Draft／Historyをqueryする
- [x] carry-forward、stale／invalid／rollbackの既存Integration回帰
- [x] 対象Typecheck、対象Lint
- [x] `git diff --check`

## 実装メモ

初期解析は既存RepositoryをBaselineとして確定するため、仕様13.10の`PROPOSED`から`ACTIVE`へ反映する境界にあたる。Draftの提案状態を変更せず、Version snapshotへの投影時だけ状態を確定する。Edgeの既存状態や後続TaskのLifecycleは本Ticketで推測変更しない。

## Coordinator確認記録

- 2026-09-05: attempt-01はWorker hostの`local-test-db`環境変数未設定で開始前に停止したため、製品Blockerではないretryableな実行条件として扱い、none profileでattempt-02を再Dispatchした。attempt-02の`completed` Reportを確認し、`_collect AWOP-08-04-R14`を実行した。
- 実差分はR14のWrite Scope内で、confirm対象の`MapVersionNode`を`ACTIVE`へ投影し、Draft／Historyを`PROPOSED`に保つ変更と対応Testだけである。fake Integration 12件、`npm run typecheck:spikes`、対象ESLint、`git diff --check`は成功した。
- Coordinatorの専用loopback `awop_test` Gateは、接続先とコンテナの稼働を確認したが、現在の`TEST_DATABASE_URL` credentialがPostgreSQLの`AWOP_POSTGRES_USER`認証で`P1000`になり、Migration／DB queryを実行できなかった。Credentialを推測・出力・変更せず、専用DB credentialを有効化するまでR14を`BLOCKED`とする。解除後は同じTicketを`READY`へ戻し、DB Gateを再実行する。
- 2026-09-05: `.env`のURLを`AWOP_*`参照形式へ修正後、Prisma CLIの開発DB認証と、現在の`AWOP_*`から一時生成した専用`awop_test` URLによる認証付き`SELECT 1`が成功したため、外部前提を解消して`_ready`を実行した。Worker hostへCredentialを渡さず、R14はnone profileで再Dispatchし、Coordinatorが同じ接続方式で専用DB Gateを実行する。
- 2026-09-05: attempt-03の`blocked` Reportを確認し、`_collect AWOP-08-04-R14`を実行した。Worker hostのloopback sandbox EPERMのみで、製品コードと対応Testの追加変更はなかった。Coordinatorが現行HEADに対して解決済みURLをプロセス内生成し、専用`awop_test`でDB Integration 15件（実DB query 3件を含む）を実行し、15 passed／0 failed／0 skippedを確認した。
- 同じDB Integrationで、初期confirm後のNode `ACTIVE`、Draft／History `PROPOSED`、複数Repository carry-forward、stale／invalid／rollback境界を確認した。既存実装差分、Workerのfake Integration 12件、対象Typecheck／Lint、`git diff --check`と合わせ、R14の受入条件を満たすと判定する。
- 2026-09-05: attempt-04の`completed` Reportを確認し、`_collect AWOP-08-04-R14`を実行した。Workerは製品コードを変更せず、fake Integration 12件、`npm run typecheck:spikes`、対象ESLint、`git diff --check`を再確認した。既存のCoordinator専用`awop_test` DB Gate 15件全PASSを受入Evidenceとして突合した。
