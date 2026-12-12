# AWOP-04-13-X0 実行結果から検証・完了への接続Review

調査日: 2026-10-08。対象は通常Checkoutの `awop-control-plane`、`awop-runner`、`awop-protocol` の現在Source（未Commit差分を含む）。独立Reviewの成果であり、正式Ticketの受入やRuntime実行成功を意味しない。

## 結論

通常Taskの結果入口は工程別の結果受理へつながっていない。Runnerのプロセス終了結果を受信・保存できても、Explore受理、Implementation結果を用いたVerifier起動、Evaluator、Snapshot作成へ進む根拠が渡らない。既存の受理・Snapshot・Finalizer・DONEガードを再利用し、その間のproduction compositionと型付きpayloadを接続する修正が必要である。

汎用 `COMPLETED` / `SUCCEEDED` から直接TaskをDONEにする現行呼出しは、確認した通常結果経路にはない。現状の主な不具合は停滞とEvidenceの欠落である。接続修正で終了コードやWorker自己申告を検証済みと扱うと、誤ったDONEと未検証の外部書込みを導入する。

根拠は `requirements/04-workflow.md` 7.3〜7.9と `requirements/12-acceptance-scenarios.md` AC-02、AC-16、AC-19。Source参照は以下すべてRepository相対Path。行番号は調査時点であり、並行編集で移動し得る。

## 通常結果入口の実配線

1. Runner `src/transport/task-transport-http.ts:902` はclaimしたCommandを `commandForIngress` で変換し、`handlers.receiveCommand` を呼び、`resultForIngress` / `sendResult` へ渡す。
2. Runner `src/runtime/main.ts:705` の `executeLocalRunnerTask` と同ファイル791行のhandlerは `ingress.receiveCommand` を呼ぶ。`src/execution/runner-task-ingress-parsing.ts:710` は実行種別 `AI_CLI` / `REPOSITORY_COMMAND` と `command` / `args` を読む。Explore・Implementation・Verifierという工程を実行種別から識別できない。
3. Runner `src/transport/task-transport-http.ts:627` の `safeResult` は `status`、`started`、`exitCode`、`signal`、`timedOut`、`stop` と任意の `taskId` / `kind` / `reason` だけを投影する。例外は専用の `integrationConfirmation`。工程結果を余分なfieldとして追加してもこの投影では送信されない。
4. Protocol `runner-api/task-transport.ts:60` のTask envelopeは `VersionedEnvelope<unknown>`。外側 `kind: command/result` はtransport分類であり、工程の `commandKind: EXPLORE/IMPLEMENT/VALIDATE` とは別である。
5. Control Plane `src/app/api/runner/v1/messages/route.ts` は認証後 `tasks.acceptMessage` に渡す。`src/control-server/runner-transport/task-transport.ts:834` → `acceptResultInProduction:2251` はCommandと現在実行の認可を確認し、Provider Audit、Integration Confirmationの専用記録、汎用 `CommandResultRepository.createWithOutcome` を実行する。
6. 同ファイル `resultSummary:1920` は `status`、`started`、`exitCode`、`timedOut`、`resultStatus`、digestとsafe-stopを保存する。Explore Evidence、変更集合、各Validation、Evaluator結果はここには保存されない。通常結果受理にはTask状態遷移、Verifier起動、Snapshot作成、Finalizer起動の呼出しがない。

`src/control-server/persistence/command-outbox/command-result-repository.ts` はResult保存と適用可否・認可の境界であり、Taskの工程進行を実装していない。204応答や保存済み `SUCCEEDED` は工程受入ではない。後からこのsafeSummaryだけを再生しても失われた工程Evidenceを復元できない。

## 工程別Contractと不足する呼出し

| 工程 | 既存処理と必要field | 通常経路の不足・接続条件 |
| --- | --- | --- |
| Explore | CP `workflow/explore-worker-result/explore-worker-result-contract.ts:247` の `ExploreWorkerResult`: `commandKind: EXPLORE`、embedded `command`、Task/Execution/Contract trace、`readOnly: true`、`investigationTarget`、`expectedEvidence`、`facts`、`hypotheses`、`unknowns`、`evidence`、`readScope`、`writeCandidates`、`dependencies` | プロセス終了情報から生成できない。構造化結果をRunnerで生成・検査し、そのまま認証済み工程Resultとして送る必要がある。 |
| Explore受理 | CP `workflow/explore-result-acceptance/explore-result-acceptance.ts:1451` の `createExploreResultAcceptance(...).accept`。入力は `projectContext`、`result`、`nextAction`、Supervisorの本人識別、必要時 `implementationTask` | 通常Task ingressから呼ばれない。`nextAction` をWorker自身やServerの固定値で補わず、Task AssigneeのRunner上SupervisorがEvidenceを統合して決めた結果を受ける。既存処理は現在実行・Contractを再照合し、Evidence永続化、必要なImplementation Task作成、REVIEW/DONE遷移を行う。 |
| Implementation | CP `workflow/implementation-worker-result/implementation-worker-result-contract.ts:241` の `ImplementationWorkerResult`: `commandKind: IMPLEMENT`、Task/Execution/Contract trace、`changeSummary`、`changeSet`（`baseCommitSha` / `changedFiles` / `changeSetDigest`）、`validationResults`、`additionalTests`、`unconfirmedItems`、任意の `stopProposal` / `taskProposal` | 通常結果はこのContractを検査せず、変更集合を次工程へ引き渡さない。Workerの `validationResults` は独立Verifier合格の代替にできない。停止・追加Task提案は既存の提案受理へ分岐し、完了扱いで進めない。 |
| Verifier | CP `workflow/validation-command/validation-command-contract.ts` の `ValidationCommand`: `commandKind: VALIDATE`、`repositoryId`、`baseCommitSha`、`execution`、`contentIdentifier`、`taskContractVersion`、`validationRequirements`。結果は `workflow/validation-result/validation-result-contract.ts:128` のResult ID、同じ対象識別子、各検証のstatus/summary/duration、gate | 通常Implementation終了後のCommand発行・Runner実行・構造化Result返信が欠ける。`createValidationResultAcceptance(...).accept` に保存済み発行Command、`commandId`、`operationId`、Session、Generation、digest、sequenceを渡す。汎用Result保存だけでは受理receiptにならない。 |
| Evaluator | CP `workflow/evaluator-input/evaluator-input-contract.ts:138` は同じ対象識別子に `implementationResult` と `validationResult` を含む。`workflow/evaluator-result/evaluator-result-acceptance.ts:337` の `createServerOwnedEvaluatorResultAcceptance(runEvaluator)` | これは生JSONの受信APIではない。`issueEvaluatorInput(acceptedValidation, input)` でprocess-local receiptを作り、`accept({ evaluatorInputAcceptance, validationResultAcceptance })` が `runEvaluator(input)` を呼ぶ。Task AssigneeのRunnerへdispatchしてResultを戻す `runEvaluator` adapterが必要。Wireの合格JSONをreceiptにcastできない。 |
| 不合格→Supervisor | CP `workflow/evaluator-replan/evaluator-replan-contract.ts:384` の `classifyEvaluatorResult`: 現在Execution/Contract、処理済みResult IDを照合し、追加調査・修正・方針変更・Human判断を分類 | 分類関数のproduction呼出しが見当たらない。Evaluator acceptanceは非PASSを例外にするため、その例外だけでは再計画のEvidenceを保持できない。validated raw resultを失敗分岐に残し、Assignee RunnerのSupervisorへ渡す。Verifier不合格も同様に再計画へ戻す。 |
| Snapshot | CP `workflow/verification-snapshot/verification-snapshot-acceptance.ts:259` の `acceptVerificationSnapshotBinding`: `validationResultAcceptance`、`evaluatorResultAcceptance`、`snapshot`。`persistence/verification-snapshot-repository.ts` の `create` / `activate` | 通常結果入口・bootstrapから受理関数の呼出しがない。両受理receiptと内容・Contract・Verified Impactを照合したbindingを永続化するcompositionが必要。process-local receiptはHTTP越しや再起動後のJSONでは再現できない。 |
| Finalizer | CP `auth/server-bootstrap.ts:1627` で既存composition・Snapshot reader・automatic triggerを組み立てる。`app/api/runner/v1/finalizer/route.ts:257` は `finalizerAutomaticAcceptedVerification.execute` を呼ぶ | Finalizer自体は未実装ではない。通常Worker結果からSnapshot作成とこのcallerへの継続がない。既存triggerは永続Snapshot、Verifier/Evaluator Result ID、操作対象Snapshotを照合する。Runner送信の合格宣言だけで起動しない。 |
| REVIEW→DONE | CP `workflow/integration-confirmation-production-composition.ts`、`workflow/integration-confirmation-web-operation.ts`、`task-assignment/task-state-repository.ts:1149` | 既存DONEガードを維持する。TaskStateRepositoryは `isTaskDone` と必要Artifactを検査する。ImplementationはRemote統合、同一内容、Finalizer設定、Human Gate、Baseline Map更新まで満たしてからControllerがDONEにする。Finalizer成功やDraft PR作成から直結しない。 |

上表の `workflow/` / `persistence/` は CP `src/control-server/` 以下を指す。全Source検索で `createExploreResultAcceptance`、`createValidationResultAcceptance`、`createServerOwnedEvaluatorResultAcceptance`、`classifyEvaluatorResult`、`acceptVerificationSnapshotBinding` の参照は、各定義・alias・同モジュールのwrapperに限られ、通常compositionへの接続を確認できなかった。

## そのまま呼べない差異と誤ったDONEの候補

1. **kindは三層に分かれる。** Transportの `command/result`、Outboxの `START/VALIDATE/FINALIZE/...`（CP `persistence/command-outbox/command-outbox-contract.ts:31`）、工程Contractの `EXPLORE/IMPLEMENT/VALIDATE` を同一enumとして扱わない。CLI受領由来Commandは実行CLI選択metadataを持ち、CP `task-transport.ts` が固定実行payloadへ変換する。`canonicalCommandPayload` はclosed shapeなので、工程payloadを単に追加する修正では拒否される。Runnerの `commandForIngress` と `parseAcceptedCommand` も合わせる必要がある。
2. **終了成功は業務合格ではない。** Runner `execution/runner-task-ingress-durable.ts` の `durableResultInput` は `COMPLETED` をjournalの `SUCCEEDED` に写す。これはプロセス境界の成功であり、調査充足、変更内容、Verifier/Evaluator合格を示さない。ここをTask DONEやSnapshot PASSの根拠にすると偽の完了を作る。
3. **Exploreの次Actionを捏造しない。** 受理Contractは `IMPLEMENTATION/EXPLORE/HUMAN_GATE/NO_ACTION` を許可する。既存acceptanceで別Task作成を具体的に処理するのはIMPLEMENTATION分岐である。追加ExploreとHuman Gateについては決定の記録と実際の後続作成を区別し、接続側で既存提案処理へ委譲する。全成功Resultに `NO_ACTION` を補うと、Supervisor未受理の調査がDONEになる。
4. **受理receiptとJSONは異なる。** Evaluatorの `ACCEPTED_INPUTS` / `ACCEPTED_RESULTS`、Snapshotの `ACCEPTED_BINDINGS` はprocess-local capability。型cast・JSON round-tripで復元しない。再起動時は保存済みCommand・Result・対象識別子からServer側で再照合する継続が必要。
5. **重複汎用保存は避ける。** Verifier acceptance自身がCommandResult保存と受理を行う。汎用safeSummaryを先に同じResult IDで保存し、後から詳細projectionで同じIDを再保存するとidentity conflictの候補になる。工程Resultは認証・現行性確認を共通化し、対応するdomain acceptanceへ一度だけ振り分ける。下流の状態遷移・継続は結果保存後の失敗や再送でも回復できるようにする。
6. **Snapshot後の変更と失敗分類。** 内容・Contract・Verified Impactが変わったら再検証する。Evaluator FAIL/UNKNOWNを通信成功とまとめず、追加調査／実装修正／方針変更／Human判断へ戻す。Contract変更が必要な再計画はRequesterの再承認前に実行しない。他AssigneeのTaskを変更しない。
7. **Implementation DONEはServer-owned factsから。** TaskStateRepositoryはImplementationにcaller指定 `doneConditions` を許可せず保存済み条件を使用する。接続修正で直接DBの `displayState` を更新したり、Worker結果から全条件をtrueにすると既存ガードを迂回する。Remote統合不明、Map更新未完、Human Gate未解決ではREVIEWまたはWAITINGを維持する。

ここに挙げた危険は修正時の具体的な禁止条件であり、現行通常結果入口から既に偽DONEを再現したとの断定ではない。

## 最小修正Scopeと順序

既存domain処理を重複実装せず、下記の接続だけを追加・更新する。

1. Protocol `runner-api/task-transport.ts` と必要な共有Contractに、工程識別と検査可能なResult/Command payloadを定義する。transport kind・実行種別・工程を別fieldで保持し、実行ID、Contract Version、内容識別子、Result IDを結ぶ。Raw CLI出力を任意JSONとして送る方法は採らない。
2. Runner `src/transport/task-transport-http.ts`（Command変換・Result投影）、`src/execution/runner-task-ingress-contract.ts` / `runner-task-ingress-parsing.ts` / `runner-task-ingress.ts`、`src/runtime/main.ts` のcompositionへ工程dispatcherを接続する。プロセス終了情報とdomain結果を分け、終了成功でもdomain結果欠落なら未受理にする。journalのserialize/parseも対応し、再送でEvidenceを失わない。
3. CP `src/control-server/runner-transport/task-transport.ts` のCommand canonical化と結果dispatch、`src/auth/server-bootstrap.ts` / process ownerへ既存Explore・Validation acceptanceを組み込む。Implementation結果の検査・永続化からVerifier発行へ進む小さなworkflow compositionを置く。必要な新規ファイルはこのcompositionに限定し、domain guardは既存を使う。
4. 同compositionでServer-owned Evaluator issuerを作り、`runEvaluator` をAssignee RunnerへのCommand/Result待受adapterとする。PASSでSnapshot受理・永続化・既存Finalizer callerへ、FAILで分類と既存 `request/supervisor/worker-task-proposal/worker-task-proposal-production-composition.ts` 等の提案受理へ渡す。Supervisorの実行・提案適用は別の境界として維持する。
5. Finalizer以後は既存の結果reconcile、Remote統合Evidence、Map更新、TaskStateRepositoryによるDONE検査を継続する。新しい「DONE API」や独自完了判定は追加しない。

これは変更候補であり、必要ファイルすべての編集を要求するものではない。Runner実行・Control Plane全体の起動方法は並行担当の結果と統合して確定する。

## 最小の否定系検証

既存の `awop-04-04-d0/d1`、`awop-04-06-d2`、`awop-04-08-d1/d3`、`awop-04-12` のdomainテストは維持する。不足を検出する追加検証は、domain関数を直接呼ぶ成功テストではなく通常production入口を通す。

| 境界 | 検証する観察可能な結果 |
| --- | --- |
| Runner→HTTP→CP | exitCode 0 / COMPLETEDのみ、structured Result欠落・別工程・別Task/Execution/Contractは受理されず、DONE・Snapshot・Finalizer外部書込みが発生しない。有効Resultは送信投影・journal再送後もEvidenceが一致する。 |
| Explore | Supervisor次Actionなし、調査/Evidence不足、別Assignee、古いGenerationを拒否。有効EvidenceとAssignee Supervisor決定ではExploreだけDONE。Implementation分岐のTask作成失敗でEvidence/状態が部分確定しない。 |
| Verifier/Evaluator | Verifier FAIL/UNKNOWNまたはEvaluator FAILでFinalizerに進まず、失敗Evidenceが再計画へ渡る。Worker自己申告PASSでは独立Verifierを省略できない。 |
| Snapshot | raw JSONや再起動前receipt、別内容・Contract・Verified Impact、別検証Result IDからSnapshotを有効化できない。保存後に変更したWorktreeからCommit/Pushしない。 |
| 再送・競合 | 同じResult/operation再送でTask・Evidence・検証Command・外部書込みが二重生成されない。結果保存後に継続失敗した場合、再送または再起動で残る工程だけ再開する。取消し・Lease失効と競合したResultは進行させない。 |
| Finalizer/DONE | Draft PR作成、Pushのみ、Remote統合不明、Map更新未完、Human Gate未解決ではDONE不可。統合Evidenceと同一内容・全条件充足時だけControllerからDONE。 |
| 再計画権限 | Assignee Runnerでのみ再計画し、他Assignee Taskを変更しない。Goal/AC/許可範囲変更は新Contract承認前にWorkerを起動しない。 |

DB統合検証では通常CompositionとRouteから永続Task/Execution、Evidence、Snapshot、発行Commandを観測する。外部書込みは呼出し記録を持つadapterで否定を検査し、domain関数の戻り値だけで成功としない。

## 確認範囲と未確認

- 実施: 現在差分の確認、通常Task transport / Runner main / Result受理 / 既存工程Contract / Snapshot・Finalizer・TaskState guardの静的呼出し追跡。文書の参照・ID・用語と差分を確認する。
- 未実施: 実Task起動、DB操作、HTTP実疎通、Codex/Claude実Worker、Verifier/Evaluator実行、Remote統合、Map更新。既存テストの存在は確認したが実行していない。製品Sourceを変更していないためRuntimeの成功は主張しない。
- 未確定: Exploreの追加Explore/Human Gate決定後の永続後続生成の統合方法、Supervisor Commandの通常Runner実行adapter、再起動後の工程receipt再照合・継続を所有する具体的composition。並行担当による起動・再開経路の結果と合わせて確定する。
- 変更: このレビュー文書のみ。Ticket、Summary、製品コード、他者差分は変更していない。Commit/Push・外部接続・Session操作は実施していない。
