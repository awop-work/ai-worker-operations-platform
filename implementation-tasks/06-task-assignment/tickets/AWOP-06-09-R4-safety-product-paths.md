# AWOP-06-09-R4: 安全操作の製品経路追補

- 状態：DONE
- 優先度：P0
- 見積もり：5人日（AWOP-06-09受入後の追補。標準工数に二重計上しない）
- 対応要件：[06](../../../requirements/06-task-assignment.md)、[10](../../../requirements/10-deployment-and-quality.md) §18.6、[12](../../../requirements/12-acceptance-scenarios.md) AC-23
- 対応AC：AWOP-06-09の安全処理予約、AWOP-10-08のLoad／Soak受入
- 親チケット：AWOP-06-09
- 依存：AWOP-06-09-R2、AWOP-06-06、AWOP-05-11
- 所有Repository：`awop-control-plane`

## 起票・開始確認（2026-09-29）

AWOP-10-08-C0 attempt 40の製品経路照合では、Safety Queueに`LEASE_EXPIRY`、`SAFE_STOP`、`EXECUTION_REPORT`のKindと合成enqueue Testはあるが、Lease失効の製品producer／consumerと、Runnerのsafe stop ResultからWAITING Lease解放への接続が確認できなかった。`git-operation-report`の認証付き受領とAudit保存は専用DBで実測できたが、これを`EXECUTION_REPORT`の安全Queue処理と同一視できない。AWOP-06-09-R2の受入済み契約と実経路の差を、既存の状態・Identity・重複境界に沿って追補する。先行TicketはDONEで、B-09の数値決定、外部環境、Credentialは今回のローカル実装に不要である。Control Planeの対象Worktreeには別Ticketの未Commit差分があるため、現在のDiffを読んで保持し、本Ticketの差分だけを追加する。同じPathの別Active Workerは割り当てない。

## 目的

Lease失効、safe stop、Execution Report受領が実際の製品入口から安全容量の境界へ到達し、高負荷Taskより先に処理されることを、合成enqueueだけでなく製品経路で示す。

## 対象

- [x] 既存のLease失効とWAITING safe stop契約を製品の発生源、認証付き受領、状態遷移まで照合する
- [x] 製品入口からSafety Queueまたは同等の予約容量境界へ接続し、重複・古いLease／Session・失敗時の部分状態を防ぐ
- [x] `git-operation-report`とExecution Reportの意味・経路を区別し、要件上のReport受領を実際の経路で検証する

## 受け入れ条件

- [x] Lease失効、safe stop、Execution Reportの各製品イベントが必要な安全処理を経て、通常Taskに飢餓させられない
- [x] safe stop後のWAITING Lease解放は証拠が揃った場合だけ行い、重複・古いIdentity・欠落・再送で誤解放しない
- [x] 失効したLeaseを有効な実行として受理せず、関連する持続状態に部分更新を残さない
- [x] 実Route／Repositoryの局所または専用DB Integration Testが成功し、合成enqueue TestだけをEvidenceとしない

## Write Scope

- `src/control-server/runner-transport/task-transport.ts`
- `src/control-server/task-assignment/queue/queue-repository.ts`
- `src/control-server/task-assignment/queue/waiting-lease-release.ts`
- `src/control-server/task-assignment/queue/waiting-lease-release-policy.ts`
- `src/control-server/workflow/execution-validity.ts`（失効判定の接続に必要な場合）
- `src/auth/server-runtime-owner.ts`（本番QueueのProcess所有に必要な場合）
- `src/auth/server-production-runtime.ts`（測定済み容量設定に必要な場合）
- `src/control-server/workflow/finalizer/remote-cancel-production-composition.ts`（本番Runner ingressとQueueの接続に必要な場合）
- `src/instrumentation.ts`（既存Runtime lifecycleへの接続に必要な場合）
- `tests/integration/awop-06-09-r4-safety-product-paths.test.ts`（本追補用）
- `tsconfig.control-plane-tests.json`（追加した統合Testの通常Build対象への登録だけ）
- `tests/integration/awop-06-06-waiting-lease-release.test.ts`（既存契約の回帰が必要な場合）
- `tests/unit/awop-06-09-r4-safety-product-paths.test.ts`（本追補用）

新しいProtocol Message、Runner側実装、Schema変更、上記以外の製品Pathが必要なら、先に契約、Path、理由、依存をReportする。別Ticketの差分を消去しない。

## 最初のWorker割当

既存のRunner ingress、Lease expiry判定、WAITING safe stop解放、Safety QueueのProducer／Consumerを実際の呼出しChainで確認する。そのうえでControl Plane内で契約が揃う経路から最小の実装と実Route／DB否定Testを追加する。ProtocolやRunnerの新しい意味は推測して作らない。Execution Reportが現行Protocolに存在しない場合は`git-operation-report`で代用せず、必要なContractを具体化してReportする。`tests/load/`と`scripts/load/`はAWOP-10-08-C0の所有Scopeなので今回は変更しない。初回はローカルのDBなしTest、型・Lintを行い、専用`awop_test`の非Skip確認はCoordinatorへ返す。既に成功したAWOP-10-08-C0のQueue／Quota／Result／Remote Cancel／Git Operation Report Testと実Staging計測を繰り返さない。GitHub、VPS、製品DB、Credentialに接続しない。

## attempt 1 回収と未完了範囲（2026-09-29）

Worker Reportと対象3 Pathの差分を確認し、`_collect AWOP-06-09-R4`を実行した。認証付きRunner Resultでsafe stop証拠と現行の未失効Leaseが揃う場合に、Result保存とWAITING Lease解放を同一Transactionへ接続した。型検査、Build、対象Unit Test 8件、`git diff --check`は成功した。対象Lintは成功扱いだが未使用Import警告6件が残る。

専用ローカル`awop_test`で追加Integration Test 3件を非Skip実行したところ、初回は3件ともFixture作成時に失敗した。同じControl Plane Worktreeで進行中のAWOP-10-08-C0によるPrisma Modelの`required_artifacts`列がTest DBへ未反映だったため、未適用Migrationがその1件だけであることを確認し、専用Test DBに適用した。追加3件だけ再実行すると1件成功、2件失敗、Skipなし。失敗2件はRunner Result受領で`TASK_TRANSPORT_INGRESS_REJECTED`となり、R4の実経路がまだ受入可能でない。次のWorkerはこの2件を修正し、同じ専用DBで該当3件を非Skip確認する。成功済みの他TicketのTestを反復しない。

Lease失効の製品producer／consumerとSafety Queueの本番dispatcher接続は未実装。現行Runner ingressにはExecution Report Messageがないため、`git-operation-report`で代用しない。必要なProtocol／Runner契約と所有Scopeを先に定める。したがってTicketは`IN_PROGRESS`を維持し、今回の部分成果を受入完了としない。

## attempt 2 実行復旧（2026-09-29）

`local-test-db`環境ProfileのSource検査が失敗し、WorkerのCodex実行前に終了した。Reportで変更Pathが空であることを確認して`_collect`した。Ticketの外部前提ではなく再試行可能な実行事故なので`_block`しない。次は`none`で同じTicketを再割当し、DBの非Skip検証はCoordinatorが専用`awop_test`で行う。

## attempt 3 回収と契約整理（2026-09-29）

WorkerはCommand Fixtureを現行のRunner Command payloadに合わせ、未使用Importを除去した。Reportと対象2 Pathの差分を確認して`_collect`した。Typecheck、Build、対象Unit 8件、Lint警告なし、`git diff --check`は成功。Coordinatorが専用`awop_test`で追加DB Test 3件を非Skip実行すると2件成功、1件失敗。安全停止Result受領後もLeaseが`HELD`のままで、期待する`RELEASED`に達していない。

現行Runnerの`resultForIngress`は実行結果の安全な要約と`stop`証拠を既存のversion 1 `result` Messageで送る。今回のTestは`safeStopResult`という別形を作っており、実Runner形式の受入を証明していない。要件の「Execution Result／Report受領」は独立した新Message KindやReport DB形式を指定していないため、現行`result`の安全な要約をExecution Result／Reportの最小製品経路として扱い、`git-operation-report`とは区別する。新Protocol Kindは今回推測で追加しない。既存`result`で必要なReport情報を表現できない具体的な要件・Evidenceが見つかった場合にだけ、Protocol／Runner所有Scopeを別途確定する。

次のWorkerは実Runnerの`result.stop`形で安全停止Resultの保存とLease解放を同一Transactionで通し、欠落・古いLease・再送の否定系を確認する。さらに、本番Queueに呼出し元がないため、上記のProcess所有Pathを必要最小限に使い、Lease失効の発見・投入・処理とSafety優先dispatchを実製品経路へ接続する。測定前のProduction容量値を推測で固定せず、既存の測定値または構成Gateを確認する。WorkerはDBなし局所確認を行い、Coordinatorが追加DB Testだけ非Skip実行する。別Ticketの差分と`.rej`残骸には触れない。

## attempt 4 回収と専用DB検証（2026-09-29）

Workerは本番Process所有のSafety QueueにLease失効の発見・投入・処理を接続し、通常Runner Claimから内部Safety行を除外した。Reportと対象差分を確認し、Ticketに記載済みの`src/auth/server-production-runtime.ts`を独立したWrite Scope行へ直して`_collect`した。対象Typecheck、Build、Lint、Unit 11件とRunner Transport Unit 16件、`git diff --check`は成功した。Production容量値は推測せず、構成Gateにした。

Coordinatorが専用ローカル`awop_test`で今回の5対象DB Testを非Skip実行すると2件成功、3件失敗した。安全停止Result受領後もWAITING Leaseが`HELD`のままで、期限切れLeaseの2件はFixtureのTask作成時に`tasks_project_id_assignee_user_id_fkey`違反で製品経路へ到達していない。次のWorkerはこの3件だけを修正し、特に`result.stop`から同一TransactionのLease解放まで実経路を追う。既存の成功済みUnit／全体Testは同じSnapshotで繰り返さない。Ticketは`IN_PROGRESS`を維持する。

## attempt 5 回収と専用DB再検証（2026-09-29）

Workerは保存済み`safeStopResult`の抽出をLease解放の両検査へ適用し、期限切れLease FixtureへProject Role／Membershipを追加した。対象差分とReportを確認して`_collect`した。Typecheck、対象Lint、`git diff --check`は成功し、成功済みUnit／全体Suiteは繰り返していない。Coordinatorが専用ローカル`awop_test`で対象5件を非Skip実行すると5件成功、失敗・skipなし。認証付きRunner `result.stop`の原子的Lease解放、証拠欠落時の保持、期限切れResultの拒否、期限切れLeaseのSafety Queue処理、更新済みLeaseへの古いEvent拒否を確認した。最後に製品経路とTicket全ACを既存Evidenceで照合して受入可否を決める。

## attempt 6 最終照合（2026-09-29）

Workerの読取専用照合Reportを`_collect`した。Lease失効は本番Process所有のSafety Queueで処理され、認証付き`result.stop`は同一Transactionで結果保存とWAITING Lease解放を行う。一方、安全停止とExecution Result／Reportの受領には予約容量またはSafety Queueの実経路が示されていない。`queue-admission.ts`のKind宣言と合成Testだけでは要件の安全系優先処理を満たしたとは判定できない。受入条件1を未完了とし、本Ticketは`IN_PROGRESS`を維持する。外部前提ではなく実装・検証の残件なので`_block`しない。

## attempt 7 回収と専用DB確認（2026-09-29）

Workerは認証付きRunner Result受領から永続Safety Queueへの`EXECUTION_RESULT`／`SAFE_STOP`投入と、処理時のLease ID／Version再照合を追加した。Reportと対象差分を確認して`_collect`した。対象Typecheck、Lint、Unit 3件、`git diff --check`は成功。Worker環境では専用DBへ接続できなかったが、Coordinatorが既存のローカル`awop_test`で今回追加の4件だけを非Skip実行し、4件成功・失敗0・skip 0を確認した。試験用`awop_r4_*` Schemaの残存は0件。以前成功した5件は繰り返していない。

追加したRoot直下の統合Testは`tsconfig.control-plane-tests.json`の現行includeに含まれず、通常の型検査・Buildでは実行対象にならない。次の割当ではこのTestだけを通常Build対象へ登録し、対象Build・Test、型・Lintを確認する。新しい製品経路や全体Testを増やさない。その後に差分と全受入条件を最終照合する。

## attempt 8 回収と受入照合（2026-09-29）

Workerは`tsconfig.control-plane-tests.json`へ本Ticketの統合Testだけを追加した。Reportと1行の差分を確認して`_collect`した。通常のTest Build・Typecheckが成功し、Compiled Test Runnerで対象Testの発見を確認した。Coordinatorは製品のResult投入・Safety Consumer・Process所有・Lease再照合の差分を読み、attempt 5の専用DB 5件成功とattempt 7の追加4件成功、失敗0・skip 0、専用Schema残存0件を受入Evidenceとして照合した。`git-operation-report`はGit操作Auditであり、要件のExecution Result／Reportは認証付き`result`の安全な要約とSafety Queue処理で確認した。Productionでは未測定の容量値を固定せず、設定が欠ける場合は起動を拒否する。実Stagingの遅延・容量値はAWOP-10-08-C0／C1で測る。

## 検証

- [x] 製品入口からの安全処理・Lease／safe stop／Report Integration Test
- [x] 重複、古いIdentity、欠落、失敗時部分状態の否定Test
- [x] 対象Typecheck、Lint、`git diff --check`
