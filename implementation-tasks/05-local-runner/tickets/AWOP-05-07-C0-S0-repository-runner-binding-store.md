# AWOP-05-07-C0-S0: Repository Runner Binding永続化・Read契約

- 状態：DONE
- 優先度：P0
- 見積もり：2人日
- 対応要件：[05 Local Runner](../../../requirements/05-local-runner.md) 節8.7
- 対応AC：AC-10、20.1共通安全確認
- 親チケット：AWOP-05-07-C0
- 依存：AWOP-05-02、AWOP-02-02、AWOP-02-07-D0

## 目的

Project Adminが登録したRepositoryとRunner Ownerの明示許可をServer側の同一Project Bindingへ保存し、Runner Project Scopeが再検査できる最小Read契約を固定する。

## Write Scope

- `src/control-server/persistence/repository-runner-binding.ts`
- `src/control-server/authorization/project-scope.ts`（検証済みopaque principal objectをALLOWED decisionへ保持する最小修正だけ）
- `tests/unit/repository-runner-binding.test.ts`
- `tests/unit/project-scope.test.ts`（opaque principal保持の回帰Testだけ）
- `tests/integration/awop-05-07-repository-runner-binding.test.ts`
- `tsconfig.repository-remaining.json`のS0 Test登録部分だけ
- `implementation-tasks/summaries/tickets/05-local-runner/AWOP-05-07-C0-S0/`のうち担当Workerが本Ticket用に新規作成するSummaryだけ
- `implementation-tasks/05-local-runner/tickets/AWOP-05-07-C0-repository-binding-identity.md`（Coordinator作成済みの分割／開始記録。Workerは変更しない）
- `implementation-tasks/05-local-runner/tickets/AWOP-05-07-C0-S1-local-repository-identity.md`（Coordinator作成済みの後続分割記録。Workerは変更しない）
- `implementation-tasks/05-local-runner/tickets/AWOP-05-07.md`（Coordinator作成済みの開始記録。Workerは変更しない）
- `implementation-tasks/05-local-runner/README.md`（Coordinator作成済みの分割記録。Workerは変更しない）
- `implementation-tasks/EXECUTION_ORDER.md`（Coordinator作成済みのW7分割記録。Workerは変更しない）

`prisma/models/runner.prisma`、`prisma/schema.prisma`、既存MigrationはRead Scopeとし、Schema／Migrationは変更しない。Local root、Git command、Worktree、API Route、`package.json`は変更しない。

## 対象

- [x] 有効なProject登録Repository、Runner、Project Runner Bindingの同一Project関係を検査する
- [x] Runner Owner本人だけがRepository単位の`ALLOWED`を作成・再許可・`REVOKED`へ変更できる永続化契約を作る
- [x] 現在のProject、Repository、Runner、Owner、Binding status、VersionをServer側Readで再検査できる結果を返す
- [x] stale Version、別Project、別Owner、無効Repository／Runner Bindingを副作用なしで拒否する

## 対象外

- local rootの保存・送信、Git remote／基準Branch検査、Repository相対Path変換
- Runner Credential／Session、API、Worktree、symlink／path traversal、Commit／Push／PR

## 受け入れ条件

- [x] Project AdminのRepository登録とRunner Ownerの許可を別Recordとして確認できる
- [x] Project Adminまたは別UserがRunner Ownerの代わりにRepository実行を許可できない
- [x] 別ProjectのRepository／Runner Bindingを流用できない
- [x] 検証済みRepository Runner Binding ReadをAWOP-02-07-D2が利用できる
- [x] Credential、Token、local絶対Pathを入力／保存／Errorへ含めない

## 検証

- [x] Unit Test：所有者、status、expected Version、有限入力
- [x] DB Integration Test：許可、再許可、取消し、同一Project複合参照
- [x] 別Owner、別Project、無効Repository／Runner Binding、stale Version、部分Commitの否定Test
- [x] `npm run lint`、`npm run typecheck`、`git diff --check`

## 実装メモ

ADR 0002の`repository_runner_bindings.status = ALLOWED | REVOKED`を正本とし、既存Schemaを再利用する。Ticket IDに依存するnpm commandは追加しない。

## Coordinator実行記録

- 開始Wave：W7
- Integration target：`main`（開始時ref：`5bd0b1a`）
- Group Branch：`codex/awop-05-07-c0-s0`
- Scope：Server側Repository Runner BindingとUnit／DB Testだけを予約し、local root／Git identityをS1へ残す

## Coordinator Review

- 2026-08-30 UTC：永続化・Read契約、Owner由来actorへの変更、Unit Test 6件PASS、`git diff --check`成功を確認した。
- Ticketは`IN_PROGRESS`を維持する。現状は`ALLOWED` decisionの構造とtrusted Project Contextだけを検査しており、opaque Project Scope principalの真正性を再検証していない。有効ContextとOwner IDを組み合わせた偽造decisionの拒否と副作用0をUnit／DB Testで確認するまで受け入れない。
- attempt 3は修正差分とSummaryを残した後に構造化結果を返さず`exec_error`となった。これはTicket blockerではなく、同じ差分から再開する。
- attempt 5では偽造Owner decisionの拒否を追加したが、共通`readPrincipal()`が検証済みopaque principalを構造コピーし、token identityを失うため正規decisionも再検証で拒否された。外部Blockerではないため`IN_PROGRESS`を維持し、token再生成を行わず、検証済みの凍結principal objectを保持する最小修正と回帰Testを本Ticket Scopeへ追加してretryする。
- attempt 6の実差分で検証済みopaque principal objectのidentity／凍結保持と偽造decision拒否を確認した。Coordinator側でもUnit 15件、専用`awop_test`をReset・Migration再適用したDB Integration 3件を全件PASS、`git diff --check`成功として確認した。Owner本人だけの許可・取消し、同一Project複合参照、別Owner／別Project／stale Version／部分Commitの副作用なし拒否を満たすため完了とする。
