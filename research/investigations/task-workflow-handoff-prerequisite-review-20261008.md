# AWOP-04-13-X1 通常停止・再承認・初期Baselineの前提レビュー

## Snapshotと判定範囲

2026-10-08、Tooling所有Worktreeの現在Sourceと未Commit差分を読み取った。Control Plane HEADは`0852b35`、Runner HEADは`1dec2a8`。C1／C4／V1が変更中のため、以下は読取時点の関数と分岐に対する判定である。X1 Ticketの依存X0／P4はともに正式DONEを確認し、X1の状態はIN_PROGRESS。利用者のREADY／gate確認後の割当を前提にした。

変更は本Reportだけ。製品Source、Test、Ticket、Summary、Task JSONを編集していない。DB、VM、外部サービス、Installed serviceを操作せず、成功済みTestも実行していない。C3の実DB成功は利用者の受入Evidenceとして保持し、通常Host producerや再承認の全接続が成立した証拠には広げない。

本文の`Runner`／`CP` Pathは各所有Repository相対。実装候補はCoordinatorが別Scopeへ割り当てるための提案であり、本レビューによる編集許可ではない。

## 1. Lease-lossと通常停止は別の未接続境界を持つ

根拠は[Local Runner §8.4](../../requirements/05-local-runner.md)、[Task／Executionの定義](../../requirements/03-request-contract.md)、[Workflow §7.3〜7.9](../../requirements/04-workflow.md)。一時停止はCheckpoint保存、Lease解放、Claim／Change Reservation維持、新Executionでの再開を必要とする。Cancel後の整理は新Checkpointを作らないため、CANCELと再開可能な停止を同じ操作にしない。

| 現Source | 確認した接続／差異 |
| --- | --- |
| Runner `src/execution/runner-task-ingress.ts`：`private$handleLeaseLost`、`private$stopAfterLeaseLoss`、`private$saveCheckpointUntilDeadline` | Lease-lossで受領を閉じ、既存30秒deadline内にHost factory／writerを呼び、残りgraceでprocessを止める。保存入力と停止結果の関連付けはこの経路が用意した入力Mapに依存する。通常停止の保存callerではない。 |
| Runner `src/runtime/task-checkpoint-host.ts`：`createTaskCheckpointHost`、`associateStoppedResult`、`restoreStoppedResult` | 実Binding／Git／Journal、save戻り値、read-back、停止後Gitを照合してP4 Receiptを発行する。`isCheckpointSafeStop`はstartedかつINTERRUPTED／CANCELED／TIMED_OUT、SAFE_STOP、保持resourceなしを要求し、COMPLETEDは受理しない。DTO／Task JSONにHost発行能力を与えない。 |
| Runner `src/transport/task-transport-http.ts`：`commandForIngress`、`resultForIngress` | 通常のlocal Command分類はEXECUTEまたはCANCEL。STOP／CHECKPOINT専用保存操作をここからHostへ配送する分岐はない。Receipt配送は既に専用fieldを持ち、停止Command／operation／Result identityを照合する。 |
| Runner `src/execution/runner-task-ingress.ts`：`private$executeParsedCommand`、`cancelTask` | CANCELは既存boundary.cancelTaskを呼ぶだけで、Host Checkpoint factoryを呼ばない。既に終了したTaskへCancelを送っても、正常Checkpoint保存の代わりにはならない。 |
| Runner `src/runtime/task-workflow-dispatch.ts`：`dispatchTaskWorkflow`、`src/execution/task-execution-lifecycle.ts`：`private$finishNaturalTask` | 正常終了のprocessはCOMPLETED／FAILEDとstop=nullで返る。domain outputのSTOP_PROPOSALは正常な工程結果として読み取れるが、Host ReceiptやSAFE_STOPへ変換されない。自然終了のprocess group／OS結果検査と、再開用Checkpoint Receiptの発行は別の責務。 |
| CP `src/control-server/workflow/task-workflow-production-continuation.ts`：`continueTaskWorkflowInTransaction`、`openWorkflowScopeGate` | IMPLEMENTATIONのSTOP_PROPOSALのうちScope／Contract再承認理由をWAITINGとGateへ接続する。ここで正常Checkpoint CommandやHost保存結果は生成されない。processのCOMPLETEDとdomainのSTOP_PROPOSALを混同しない。 |
| CP `src/control-server/runner-transport/task-transport.ts`：`acceptResultInProduction` | waiting safe-stop受理でLeaseを解放し、保存済みsummaryのcheckpointReceiptをC3へ渡すhookがある。ReceiptがなければC3保存callerに入らない。C3の返り値をこのhookが再開許可に変換しているわけでもない。 |
| CP `src/control-server/persistence/task-checkpoint-receipt-repository.ts`：`saveRunnerTaskCheckpointReceiptInTransaction` | START interruptionまたはSTOP／CHECKPOINT成功の保存済みsafe-stop Result、解放Lease、現在認可・Binding・Branch・完了操作を要求する。COMPLETED STOP_PROPOSALだけではこの条件を満たさない。完了参照不足はMetadataを作らない。 |
| CP `src/control-server/workflow/task-workflow-recovery-persistence.ts`、`src/control-server/task-assignment/claim-reservation/claim-reservation-contract-fence.ts` | `resumeRecoveredExecutionInTransaction`は`confirmWaitingRecoveryStopInTransaction`と現在Contract／Map／Conflict／Owner条件を通して新Executionへ進む。停止と保存の不足をWAITINGフラグで埋めない。 |

CP `src/control-server/task-assignment/queue/queue-repository.ts`の`processCancelSafetyOperation`はSTOP OutboxでもsafeParameters.action=CANCELを作るCancel整理用経路である。これを通常Pause／Checkpointのproducerとして流用すると、Cancel後にCheckpointを作らない要件と衝突する。別途、正常STOP／CHECKPOINTを選ぶ正規callerとcarrierを確定する必要がある。

さらにP1工程のLease-lossにも狭い確認が必要である。`dispatchTaskWorkflow`はexecute後に`options.assertCurrent()`を呼び、Ingressのcallbackは`state$acceptingExecutions=false`も拒否する。一方Lease-lossは先に`blockTaskReceipt()`を呼ぶ。したがって、進行中P1工程の停止結果がReceipt関連付けへ戻る前に拒否される可能性がSource分岐から確認できる。R2の通常Repository Commandによる停止成功を、P1工程の中断結果配送までの証拠にしない。新Command受領禁止と、元の認証済み工程の停止結果報告資格を分け、Session／Generation失効の拒否は維持する必要がある。

### 最小Scope候補と受入

| 所有者候補 | 最小Path／既存関数 | 必要な接続 |
| --- | --- | --- |
| RunnerのR2後続担当 | `src/runtime/task-checkpoint-host.ts`、`src/execution/runner-task-ingress.ts`、`src/execution/runner-task-ingress-contract.ts` | 同じsave／read-back producerを通常停止の認証済みCommandから呼ぶ。Lease-loss専用reason／入力Mapとの結合を限定的に拡張し、STOP／CHECKPOINT自身のidentityとJournalへ保存する。 |
| Runner配送担当 | `src/transport/task-transport-http.ts`、`src/execution/runner-task-ingress-durable.ts` | CANCELと区別した閉じた通常操作carrier、専用Receipt、同一Resultのdurable再送。後続工程operationIdを初回Claim operationIdへ付け替えない。P4形状は維持する。 |
| Runner execution担当（必要時のみ追加Scope） | `src/execution/task-execution-lifecycle.ts`、`src/execution/task-execution-contract.ts` | 自然終了後の停止・resource解放をHost内部の根拠として再利用できるcarrier。COMPLETEDという文字列だけをSAFE_STOPに変えない。別CommandでCheckpointを取得する場合も、既に終了したprocessを再実行しない。 |
| Runner P1担当 | `src/runtime/task-workflow-dispatch.ts`とIngressのassertCurrent callback | 受領停止中の既発行工程結果の報告を限定して扱う。未知operation、別Session、失効Generation、未発行Commandは許可しない。 |
| C1（CP） | `src/control-server/workflow/task-workflow-production-continuation.ts`、`runner-transport/task-transport.ts` | WAITING後に通常Checkpointを依頼する正規Commandの発行／受領／再送を既存OutboxとC3 hookへ結ぶ。既存STOP成功summaryガードを緩めない。 |
| C2（CP） | `src/control-server/workflow/task-workflow-recovery-persistence.ts`の既存resume入口 | C3 VERIFIED Metadataが成立した後だけ既存Claimを維持して新Executionへ進む。単なるGate APPROVEDやTask WAITINGを停止証明にしない。 |

必須否定系は、Task提供Receipt／stdout JSON、別Command・operation・Owner・Repository・Session・Generation、保存失敗、read-back不一致、保存後Git変更、未解放resource、終了済みprocessへの再実行、completedOperation=null／UNKNOWN、CANCELによる新Checkpoint作成、ACK喪失時の異なるResult生成である。P1実工程を中断するケースも含める。正常系はSTOP／CHECKPOINT発行→Host保存→実停止または既存終了根拠→同一Result／Receipt→C3→C2新Executionを正規callerで通す。

## 2. Requester承認とAssigneeの停止Task対応付けを分離する

根拠は[Request Contract §6.5](../../requirements/03-request-contract.md)とWorkflow §7.3。Contractの再承認者はRequester本人。Taskが明示Assigneeを持った後の計画・実行・再計画はAssignee本人のRunnerで扱う。承認済みVersionを上書きせず、新Version、新計画、現在のImpact／Conflict、新Executionへつなぐ。

| 正規入口／Source | 到達範囲と不足 |
| --- | --- |
| CP `src/app/api/projects/[projectId]/requests/[requestId]/approval/route-implementation.ts`、`src/control-server/request/request-api.ts`：`approve`／`decideCli`、`src/control-server/persistence/task-contract-approval/store.ts` | Webの現在Session本人、CLIの認証済み本人、Request所有者とimmutable Contract Versionを照合しApprovalを保存する。RequesterをAssigneeへ置換する必要はない。 |
| CP `src/control-server/request/reapproval.ts`：`requestReapprovalInTransaction`、`reapproval-default-ports.ts` | 新Contract Version、RequestのAWAITING_REQUESTER_APPROVAL、Project fence、影響TaskのWAITING eventを扱う。これだけで停止済みClaimが新Planへ対応付けられるわけではない。 |
| CP `src/control-server/request/request-plan-control.ts`：`approve`、`createInitialTaskPlan`、`acceptConversationResult` | 承認後のRequester RunnerへのSupervisor相談と、認証済みTASK_PLAN提案からPlan保存への入口がある。`requestPlanRevision`側のfull-Plan見直しはRequester本人かつ全Task未Assigneeの条件を持つ。停止済みAssignee Taskへこの入口を無条件に流用できない。 |
| CP `src/control-server/persistence/task-plan-repository-storage.ts`：`persistPlan`／`persistTask`、`task-plan-workflow-admission.ts`、`task-plan-workflow-impact.ts` | 新Plan／Task、Planned Impact、競合、Queueを正規transactionで作る。`persistTask`はTask.createであり、旧Task ID指定による重複回避を、旧停止Taskの再対応付けとして扱えない。確認した入口には旧Task／TaskGroup／Assignee／Claim／Reservationを新Planへ引き継ぐ専用更新がない。 |
| CP `src/control-server/workflow/task-workflow-recovery-persistence.ts`：`resumeRecoveredExecutionInTransaction` | 現在のtask.plan.approvedContractVersionIdと停止ExecutionのContract、Claim／Assignee／Runner、予約範囲、承認・Scope inclusion・Map／Conflictを再検査して新Executionを作る。正規Plan対応付けが先に必要。 |

`tests/integration/awop-04-13-recovery-controller.test.ts`には旧PlanのrequestId／approvedContractVersionId／revisionNumber／versionを直接updateするケースがある。これはC2のfence／復旧拒否の局所検証であり、Requesterの承認APIから新Planと旧停止Taskを対応付ける通常経路の証拠ではない。

最小修正候補はC4の`src/control-server/request/request-plan-control.ts`と`src/control-server/persistence/task-plan-repository-storage.ts`（必要なら`task-plan-repository-input.ts`）、既存`task-plan-workflow-admission.ts`／`task-plan-workflow-impact.ts`である。新Contract ApprovalとSupervisor提案から、旧Plan／Task ID・Version・停止Execution・Claim ID・Assigneeを正本で対応付ける限定transactionを明示する。旧Plan直接updateや新Task ID生成だけで引継ぎを成立させない。Task ID／Claim／Assignee／予約を保持するのか、Task分割を伴うのかは正式提案と検証結果から決め、名称やgoalの一致で推定しない。

Assigneeの既存`applyWorkflowReplan`とSupervisor proposal validatorも再利用候補だが、RequesterのContract承認とは権限を分ける。必要な追加carrierは旧Task／Plan／Claim／Executionの参照とexpected Version、および新しい承認済みContract／Plan参照に限定する。C2は対応付け後の現在fenceを読む側であり、C4の保存を仮定したFixtureでその接続を代用しない。

正常検証ではRequesterとAssigneeを別人にして、本人Approval→新Versionに対する正式Supervisor提案→停止Task対応付け→Planned Impact／Conflict再計算→新Executionを通す。否定系はAssigneeによるRequester偽装、Viewer／Membership撤回、他のAssigneeのTask変更、旧Approval／Contract／Plan／Task Version、別Request／Project、対応表のない旧Claim、Scope外予約、並行承認・重複提案、旧Execution再利用。失敗時は新Planだけ／Task対応付けだけが残らないtransaction rollbackを確認する。

## 3. V1開始前Baselineは初期producerの証拠ではない

根拠は[Map §13.4／13.10／13.12](../../requirements/08-maps.md)。Baselineは確定CodeGraph、Impact、関連を一つのVersionとして扱う。意味NodeはProjectで継続しTaskごとに作り直さない。Generic／追加AnalyzerはFeature名やUse Caseを自動確定せず、Supervisorが関連付けを提案する。§13.7の初回リリースはRepository選択単位であり、Project全Repositoryの一括解析を追加必須要件にしない。

| 正規経路／前提 | 確認したSource |
| --- | --- |
| Project Adminが初期解析を明示開始 | CP `src/control-server/analysis/initial-analysis.ts`、`src/control-server/runner/initial-analysis-production-transport.ts`：`createInitialAnalysisProductionTransport`。Analysis Binding、本人・Owner、現在Session／Generation、Repository／基準Commitの検査とDraft受領の正規入口がある。Repository登録だけで解析を始めない。 |
| Runnerのコード事実解析 | Runner `src/initial-analysis/generic-git-analyzer.ts`、`runner.ts`、`static-code-graph-worker.ts`。Git固定Snapshotと静的CodeGraphを扱う。意味のFeatureをPathから確定するproducerではない。 |
| 正規手動確認・編集・提出・確定 | CPのBaseline Draft routeと`src/control-server/analysis/baseline-draft-lifecycle.ts`：update／submit／confirm。確定はProject Admin限定。`baseline-map-draft.ts`の閉じたDraft nodesはDIRECTORY／FILE、codeGraphは公開`parseCodeGraphSnapshot`で検査する。表示名修正を意味Node生成や関係承認の代わりにしない。 |
| Baselineの実保存 | CP `src/control-server/persistence/baseline-draft-repository-transaction.ts`→`baseline-draft-map-transaction.ts`：`applyBaselineInTransaction`。現在Binding／基準Mapとの照合、CodeGraph node／edge、確認済みEvidence、MapRoot Version更新がある。確認したこの経路にはProject共有IMPACT node／IMPLEMENTS関係を初期Draftと同時に保存する入力・分岐がない。 |
| 既存Supervisor Impact入口 | CP `src/control-server/analysis/change-set-draft-ingress.ts`：`receiveSupervisorImpact`／`persistNormalized`、`supervisor-impact-draft.ts`。Task IDとbaseMapVersionIdを必須にするTask変更入口。Task未成立のProject初期解析へ架空Taskを与えて流用しない。 |
| V1の前提 | `tests/fixtures/task-workflow-continuity.ts`：`seedContinuity`はCodeGraph setupを直接作る。`seedContinuityBaseline`は開始前のIMPACT Version、repositoryId=nullのProject共有Feature node、CodeGraph node参照、CONFIRMED Evidence、IMPLEMENTS edgeを直接transactionで追加する。`tests/integration/awop-04-13-continuity-validation.test.ts`はこの前提を使う。初期producer／Admin確定の実証とは区別する。 |

最小追加候補は、CPの`src/control-server/analysis/baseline-map-draft.ts`と`src/control-server/persistence/baseline-draft-repository-transaction.ts`／`baseline-draft-map-transaction.ts`、必要なら`baseline-draft-map-snapshot.ts`のVersion繰越である。現在のAnalysis Binding／基準Commit／MapRoot／Evidenceに関連付いた、TaskなしのSupervisor初期Impact提案または正規手動提案を閉じた入力として受け、Admin確定時にCodeGraph・Project共有意味Node・Repository選択に対応するImpact snapshot・両者の関連を同じroot Versionで保存する。

Runner連携を使う場合の最小caller候補は`src/initial-analysis/runner.ts`／`src/runtime/initial-analysis-production-loop.ts`、CP受領は`src/control-server/runner/initial-analysis-production-transport.ts`。Generic AnalyzerへFeature推定を足すのではなく、解析EvidenceをSupervisorへ渡す段階を設ける。公開carrierの変更が必要ならProtocol所有者と閉じたDTOを先に確定する。既存CodeGraph DTOを意味Node DTOへ読み替えず、P1／P4のReceiptも流用しない。

これはC4のTask Plan admissionとは別の初期解析／Map producer Scopeであり、V1は前提を使う検証担当である。Coordinatorが所有者を明示して追加割当する必要がある。現確認範囲に、TaskなしProject初期Impactを正規保存する別のmanual producerは見いだせなかった。

正常検証はAdmin開始→固定Git／CodeGraph Evidence→意味提案→正規Draft保存・提出・Admin確定→同一root VersionのCodeGraph／共有Impact／関係→既存Node参照のTask Planである。否定系はViewer確定、別Project／Repository／Analysis Binding、旧基準Commit／MapRoot、欠落・未確認Evidence、存在しないCodeGraph参照、意味NodeのTaskごとの複製、Path由来Featureの自己確定、未解決callの確定扱い、symlink／.env／未追跡内容混入、片方だけの保存と並行確定。表示名など正規手動編集の許容と、意味・依存変更の承認境界も区別する。

## Gateと引渡し

[ADR 0003](../../decisions/0003-local-runner-safety-boundary.md)のProduction DISABLEDは維持する。上記Source接続の欠落、初期Mapの正規前提、未証明OSのfile／credential／egress／descendant・Guest／share解放を別のGateとして扱う。Source接続が追加されても実Production Task受領やVM操作を許可したことにはならない。

固定WorkerのC1（CP Transport／工程継続）、C4（Plan admission）、V1（結合検証）へ無断で重複変更を割り当てない。Runner通常CheckpointとProject初期Impact producerは追加の明示Scope候補としてCoordinatorへ戻す。C2／C3の既存停止・保存・復帰ガードを緩めて、不足callerや不正Fixtureを通さない。

本レビューの検証は参照Path／既存関数／要件／所有Scopeの整合と文書差分だけ。Source相対Path32件、文書参照6件の存在確認、Reportの末尾空白・絶対Path検査、git diff --checkが成功した。DB・実process・VM・テスト実行による新しい成功Evidenceはない。
