# Control Plane通常Workflowの接続範囲（2026-10-08）

Ticket AWOP-04-13-C0の調査結果。Control PlaneのSourceと既存差分を読み取り専用で確認した。本文中のコードPathはすべて`awop-control-plane` root相対である。以下の「未接続」はexportの有無ではなく、HTTP／Production Composition／永続化の実呼出しを確認できた範囲を指す。

## 結論

Request受付、Task Plan作成、Runner CommandのClaimとResult受領、状態・Auditへの反映、Integration EvidenceによるDONE判定には既存の経路がある。未コミット差分はControl Planeの複数領域にあり、本調査では変更せず、証拠として読み取った。

5つの判断機能はすべて純粋な判定／Acceptance実装と単体またはIntegration Testを持つ。ただし、Explore Result Acceptanceを通常Runner Result ingressから呼ぶ接続、Evaluator再計画を重複防止付きで永続化してSupervisorに戻す接続、Scope ExpansionとBlocker RecoveryをHuman Gate・Queue・新Executionへ適用する接続、Timeout/Retry判断をExecution生成へ適用する接続は通常Production Compositionで確認できない。したがって、これらは単に未使用exportなのではなく、判定と副作用の境界をつなぐ不足として扱う。

## 通常経路

1. Request作成・会話／計画操作はProject Request APIからRequest Compositionへ進む。Routeは`src/app/api/projects/[projectId]/requests/route-implementation.ts`、計画・会話とProduction依存は`src/control-server/request/request-production-composition.ts`および`request-plan-control.ts`にある。そこからTask Plan RepositoryとTask Group FactoryがTaskを保存する。Request CompositionはProduction Runtimeに作られ、Auth Server route dependenciesへ渡される（`src/auth/server-production-runtime.ts`、`src/auth/server-bootstrap.ts`）。
2. Task Assigneeの受領はWeb／CLIのTask Assignment経路にあり、Claim成立時にExecution等を作る。関連入口は`src/control-server/task-assignment/web-self-task-receipt.ts`、`cli-task-receipt.ts`、`src/app/api/projects/[projectId]/tasks/[taskId]/assignment/route-implementation.ts`、`src/app/api/runner/v1/tasks/claim/route-implementation.ts`。
3. Runner Command Claimは`src/app/api/runner/v1/commands/claim/route.ts`からinstrumentationが公開するTask Transportへ進む（`src/instrumentation.ts`）。TransportはCommand Outboxからclaimし、認証Runner／Session／Restore Generationに結び付いた応答を返す（`src/control-server/runner-transport/task-transport.ts`）。Prisma Compositionは同ファイルの`createPrismaTaskTransport`。
4. Runner MessageのResultは`TaskTransport.acceptMessage`からProduction ingressへ分岐し、Project/Task/Execution/Lease等のScope認可後にCommand Resultを受け入れる。主要箇所は`task-transport.ts`の`createProductionIngress`、`acceptResultInProduction`と、`src/control-server/persistence/command-outbox/command-result-repository.ts`。安全系結果は予約Queueへ送られ、起動時のSafety Queue Workerが処理する（`src/auth/server-runtime-owner.ts`）。
5. DONEはResultを受け取っただけでは成立しない。Task State Transitionのサーバ側条件、FinalizerとVerification Snapshot、Integration Confirmation Evidenceを確認してControl Serverの完了経路が適用する。関連範囲は`src/control-server/task-assignment/task-state-transition.ts`、`src/control-server/workflow/verification-snapshot/`、`src/control-server/workflow/integration-confirmation-*`およびFinalizer Composition。Remote基準Branchへの統合とMap条件の欠落・stale入力はWAITING／REVIEWを保つ。

Production Composition上、Task Transportは`createRemoteCancelProductionComposition`内でPrisma実装が作られ、process-owned Runtime／instrumentation経由でRunner routeに公開される（`src/control-server/workflow/finalizer/remote-cancel-production-composition.ts`、`src/control-server/runner-transport/runner-authentication.ts`、`src/instrumentation.ts`）。名前に`finalizer`が含まれる場所から生成されるが、Task transport全体を提供するCompositionであり、Command Claim機能がFinalizer専用という意味ではない。

## 判断5領域の接続状況

| 領域 | 既存処理／Contract | 接続上の不足と最小実装単位 | 必須の否定系・DB Gate |
| --- | --- | --- | --- |
| Explore受理 | `src/control-server/workflow/explore-result-acceptance/explore-result-acceptance.ts`はProject／Task／Execution／Contract Versionの検証、Evidence受入、次のImplementation Task生成またはDONE反映をトランザクションで行う。`explore-worker-result/`と`explore-worker-command/`にpayload Contractがある。既存確認Test: `tests/unit/awop-04-04-d1-explore-accept-next-action.test.ts`、`tests/integration/awop-04-04-d0/explore-execution-result.test.ts`。 | `task-transport.ts`の汎用Result ingressからExplore用Acceptanceを選択・呼出し、結果を次TaskまたはExplore DONEへ反映するProduction adapterが必要。最小所有範囲: `task-transport.ts`のingress compositionと専用adapter。 | stale Execution／Contract Version、異なるTask/Project、重複Result、証拠なし／不正Evidenceを拒否。Evidence登録・Task状態・Implementation Task作成が部分コミットしないSERIALIZABLE DB Testが必要。 |
| Evaluator再計画 | Validation／EvaluatorのResult ContractとVerification SnapshotのAcceptanceがある。`src/control-server/workflow/evaluator-replan/evaluator-replan-contract.ts`はPASS／FAILの分類、重複ID検査と次Actionを提案する。Test: `tests/unit/awop-04-07-d1-replan-classification-stale.test.ts`。 | accepted Evaluator Resultから現Task/Execution/Contract Versionを再読込し、proposalを一度だけ保存してSupervisor再計画または再検証へ渡すAdapter／永続化が未確認。最小所有範囲: evaluator result acceptance後のWorkflow coordinator、Result IDのdedupe store、再計画queue/Task Plan更新。 | stale／duplicate Result、別Contract Version、処理途中失敗で二重Taskや部分更新を作らない。Production DBの重複競合／rollback確認が必要。 |
| Scope拡張 | `scope-expansion-proposal.ts`は承認者、Task Assignee Human GateとRequester再承認の区別、停止範囲を判定する。`scope-expansion-resume.ts`は承認後のVersion／Map／Conflict／Reservation／Runnerを再確認し、新Execution候補を返す。Tests: `tests/unit/awop-07-09-c0-scope-expansion-proposal.test.ts`、`tests/integration/awop-07-09-c1-scope-expansion-resume.test.ts`。 | Worker停止Proposalの保存、Human Gate接続、判断後の最新条件のDB再確認、追加Reservation取得と新Execution発行を一つの再開Coordinatorで接続する。最小所有範囲: Scope Expansion application/persistence adapter。 | 承認なし、Requester/Assignee取り違え、Contract/Map/Conflict Version stale、Reservation競合、別Runner、自Execution ID再利用を拒否。Gate・Reservation・Executionの同時更新をDB Testで確認。 |
| Blocker復旧 | `blocker-contract.ts`はTask stateを増やさずWAITING理由・解除情報を表現する。`blocker-recovery.ts`は機械回復可能なRunner再接続／Dependency完了／Approval反映を再確認してQueue再投入または新Execution案を作り、仕様判断等はHuman Gate必須にする。Test: `tests/integration/awop-07-08-c1-automatic-recovery.test.ts`。 | WAITING保存後の再接続／Dependency／Approvalイベントから最新Conditionsを読み、Recovery判断を呼び、Queue／Execution更新するProduction event handler／transaction adapterが不足。最小所有範囲: blocker repository + recovery application service + event trigger。 | 条件未成立、stale Snapshot、Human Gate種別の自動承認、Runner違いで回復を拒否。Queue、Claim/Lease、Executionを部分的に作らないDB競合Testが必要。 |
| Timeout／Retry | `timeout-retry-policy.ts`はDeadline到達とFailure分類、上限内のretry可否を純粋に判定する。既存Tests: `tests/unit/awop-04-02-D1-timeout-retry-policy.test.ts`、古い／重複Workflow障害を扱う`tests/integration/awop-04-12/stale-duplicate-workflow-faults.test.ts`。 | 期限切れExecutionの検出・安全停止、Failure分類の入力、policy判断、新Execution作成をController／lease expiry処理に結合する継続経路が不足。安全系QueueにはLease expiry Workerがあるが、一般Task retryのpolicy適用を意味しない。最小所有範囲: Run Controllerのexecution timeout scanner/handlerとretry transaction。 | deadline未到達、非retryable／SAFE_STOP／REPLAN_REQUIRED、上限超過、stale Executionで新Executionを作らない。Lease解放、Reservation維持、attempt countと新Execution作成の原子性をDB Gateで確認。 |

## Contract差異・依存境界

- ProtocolのRunner Command／Message Envelopeは`@awop/protocol/runner-api`でparseされ、Runner側処理は`awop-runner`、共有API型は`awop-protocol`が所有する。Control PlaneにはExplore／Implementation／Validation Commandと各Resultの内部Contractがあるが、これら内部型を他Repositoryから直接importする接続は避ける。必要な表現がRunner APIにない場合に限り、Protocol所有者が公開Contractを追加して双方を更新する。
- 通常Runner Result ingressは`TaskTransportIngressPort.acceptResult`（`task-transport.ts`）で、各種Execution Resultを共通Envelopeで運ぶ。一方Explore acceptanceは`ExploreResultAcceptanceInput`を取り、内部Contract検証・EvidenceおよびTask Plan永続化を行う。両者の間にResult種別を選択するProduction mapping／callがないことが接続ギャップ。内部型をProtocolへ丸ごと写す必要はない。
- Evaluator replan、Scope Expansion、Blocker Recovery、Timeout Retryはそれぞれpure decisionを返す契約であり、既存APIにfieldの欠如は見つからなかった。主要不足はfield差ではなく、最新状態を読むAdapterと永続Effectを一つの安全なTransactionとして接続すること。
- 対象TicketのWrite Scopeは調査Docのみなので、上記Source／Testの実装・修正は本attemptでは行わない。各機能の実装はRuntime所有Repositoryの別Scope Ticketに分割する必要がある。DB変更はこの調査範囲に含まれず、各実装TicketのDB Gateとして残す。

## 並行実装単位の候補

1. Explore Resultの汎用Ingress mapping／Production adapter（Protocol/Runner現Contractの確認を前提に独立可能）。
2. Evaluator結果の再計画永続化・再配送。
3. Scope ExpansionのGateから再開までのCoordinator。
4. Blockerの状態読込・イベント起点復旧。
5. Timeout検出・Retry適用。

2〜5はRun Controllerの共通Task／Execution更新契約を先に定め、Queue／Lease／Change Reservation更新の所有境界を揃える。独立実装時はそれぞれ異なるModule／Test Scopeを維持し、統合時に同じExecutionを二重生成しない横断Testを追加する。

## 検証記録

- Control PlaneのGit状態と差分統計を確認し、広範な未コミット変更があることを確認した。該当差分は保護し、編集していない。
- Source呼出し元、Production Composition、関連既存Testを検索して確認した。既存TestはCoverageの証拠であり、本attemptでは実行していない。
- Markdown参照先・Pathおよび本ファイルの整合確認と`git diff --check`を実施する。
