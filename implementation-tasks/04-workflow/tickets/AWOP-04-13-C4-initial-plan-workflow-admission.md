# AWOP-04-13-C4: 初期Task PlanからPlanned Impact・Conflict・Queueへの接続

- 状態：DONE
- 優先度：P0
- 見積もり：3人日
- 対応要件：requirements/04-workflow.md 7.3、requirements/08-maps.md 13.4、13.10、requirements/06-task-assignment.md
- 対応AC：AC-02、AC-03、AC-19
- 親チケット：AWOP-04-13
- 依存：AWOP-04-13-C0、AWOP-04-13-P1
- 所有Repository：awop-control-plane

## 目的

### 最終DB Evidenceと受入用Report

固定dist/c4-attempt07で25件すべて成功、0 fail／0 skip。正常、並行Plan再送、現在Map／Code／Evidence／Node／Actor／Approval／Generation／Policy／Capacity／FILE不足／WRITE競合の拒否、部分書込み後rollback、最終SnapshotとDecision一致を確認した。Migration／所有schema cleanup成功。除外patternがNode親テスト名にも一致し全25件が実行されたため、この結果を最終DB Evidenceとして保持し以後反復しない。

34 Unit／型／Lintと正式Factoryの注入も確認済み。ACチェックを更新した。次の受入用attemptは読取り最終Reportだけであり、Source／Testを変更しない。成功済み全体／DB／Unit／compileを反復しない。実未達がなければCoordinator確認済みEvidenceを採用してcompletedを返す。C5へのScope移管後はrequest-plan-control／storage／contractを編集しない。親のRunner実行／DONEや初期Map producerは別Ticketで保持する。

認証済みSupervisorの初期Plan受理から、承認済みContractの範囲内のTask・Planned Impact・現在Conflict判定・Admission Policy付きQueue登録を通常経路へ接続する。

## Write Scope

- src/control-server/persistence/task-plan-workflow-admission.ts
- src/control-server/persistence/task-plan-workflow-impact.ts
- src/control-server/persistence/task-plan-repository.ts
- src/control-server/request/supervisor/supervisor-proposal-contract.ts
- tests/unit/awop-04-13-initial-plan-admission.test.ts
- tests/integration/awop-04-13-initial-plan-admission.test.ts

task-plan-workflow-impact.tsはAdmission本体に責務が集中する場合に限る。task-plan-repository.tsは接続optionの正規投影・検証だけを変更する。

所有移管：既に回収済みのrequest-plan-control.ts、task-plan-repository-storage.ts、task-plan-repository-contract.tsの差分を保持し、今後の編集はC5が排他的に担当する。C4はこれらを読取だけとし、初期Admission／Impactの正常・拒否・冪等性を残るScopeで検証する。

## 対象

- [x] Task／Group保存後の既存transactionから上記producerへ到達する最小APIを接続し、現在のRequester・Contract承認・Task Plan Version／ScopeをDB正本で照合する
- [x] Supervisorの受理済みPlanと現在のBaseline／Map／Node関連から正規のPlanned Impactを作る。既存pure Task Impact／Map関連／Conflict APIを再利用する
- [x] 実Conflict Snapshotと競合判定を使い、NO_CONFLICTを固定値や空の代替JSONで作らない。古いMap・Contract・競合・承認不足ならTaskを実行可能にしない
- [x] 測定・設定された既存Admission PolicyでenqueueApprovedTaskへ接続し、Queue初期投入順・日時・上限・rollback・並行／再送冪等性を保持する
- [x] 必要なMap根拠やSupervisorの意味情報が既存Plan DTOにない場合、Task scopeだけから意味的Impactを捏造せず、既存材料の不足と最小追加field／Source Pathを実装前に報告する

## 対象外

- 現時点のC1所有request-production-composition.ts／server-bootstrap.ts、C1 Transport／結果続行、C2復旧、V1 Fixture、Protocol／Runner Source、Schema／Migration、外部接続、Commit／Push
- 未測定Admission Policyの成功扱い、無条件Queue投入、Map／Planned Impact／Conflict／DONEのFixture直接seed、Human Gateの自動承認

## 受け入れ条件

- [x] 正規Supervisor Planと承認Contract・現在Map・実Conflictが揃う場合に、Task保存からPlanned ImpactとQueue登録まで同じtransactionで到達する
- [x] 別本人／Project、旧Contract／Map／Conflict、根拠不足、Policy不足、Capacity超過、部分更新失敗を拒否し、Runnable Queueを残さない
- [x] 同じPlan再送／同時受理でTask Impact／Queueを二重作成せず、実DBと必要なUnit・型・Lintで確認できる
- [x] 最終通常Factoryへの注入がC1所有Scopeと整合する。呼出可能helperだけで親の作成→DONEを完了扱いにしない

## 検証

- [x] 対象Unit、独立compiled Snapshot、隔離schemaの正常／重複／rollback／拒否、diff check

## 実行Context

V1実DBでRequester→Contract承認→Task生成までは到達し、Task READY／Execution 0、Queue行なしでTASK_NOT_RECEIVABLEが発生した。enqueueApprovedTaskの製品側callerがないことをV1がSourceで確認した。Task Plan保存とQueueの間の欠落を埋める実装であり、受領ガードを緩めない。

CURRENT IMPACT Mapは正規初期解析／Baseline経路の入力であり、Sourceがその前提を既に作るか必要範囲で確認する。現V1 seedはCode Graphだけなので、正規Baselineのsetup不足と製品producer不足を区別する。Task固有Impactの直接seedでごまかさない。必要な意味情報の根拠を確認してから最小接続を選ぶ。

通常request-production-compositionの注入はC1が現在所有する。先に非重複の保存／producer Scopeを進め、必要なcallback・型・Policy・最小Factory差分を明示してC1へ引き渡す。C1のactive attempt中に同Fileを変更しない。最終接続時にCoordinatorがScope所有を移すかC1へ接続を依頼する。固定3 Workerと追加ペインの他者差分を保持し、実DBはCoordinatorが補う。

## attempt-01後の継続判断

### attempt-02の回収と残る実DB受入

attempt-07の固定dist/c4-attempt07で正常producer一件は1 pass／0 fail／0 skip。2 Task、4 PLANNED Impact（意味と物理FILE）、2 QUEUED entry、2正式NO_CONFLICT Decisionが保存され、最終DB Snapshot hashとDecisionが一致した。Migration／専用schema cleanup成功。Sourceガードを緩めず、正規Supervisor FILE根拠を追加して到達した。この正常一件は同Snapshotで反復せず、残る並行再送／拒否／rollbackケースを検証する。

attempt-06の正常一件はTask.findMany入力エラーを解消し、PLAN_ADMISSION／TASK_PLAN_REPOSITORY_VERSION_CONFLICTで拒否された。Prisma境界エラーはない。現在Map／Evidence・self semantic unknown・peer physical／semantic・Queue／Decision再送等のどの固定guardが拒否したかを最小stageと公開判定codeで区別する。必要なら専用Test側で既存pure evaluatorの結果を限定捕捉する。Snapshot入力値やRaw Errorを出さず、既存Actor／Map／Conflictガードを弱めない。正常一件を修正して新Snapshotを返す。

attempt-05のPrisma query固定診断を正常一件で取得した。BASELINE_FIXTURE通過後のPLAN_ADMISSION／TASK_PLAN_REPOSITORY_STORE_UNAVAILABLE、最初のDB境界はTask.findMany:PRISMA_VALIDATIONである。SQL状態・Raw ErrorではなくPrismaの入力形状エラー。producerのpeer Task queryにあるrelation／fieldをprisma/modelsと生成Client正本へ照合し、参照名称やquery投影を正規化する。型をcastしたfake Delegateで成功にせず実Clientの正常一件へ接続する。その他成功ガードは保持する。次Snapshotでは正常一件が通ることを先に検証する。

attempt-04の正常producer一件を固定dist/c4-attempt04で検証し0 pass／1 fail／0 skip。Baseline Fixtureは通過し、PLAN_ADMISSION／TASK_PLAN_REPOSITORY_STORE_UNAVAILABLEで失敗した。Node NULL制約は解消済み。rethrowWrite等で元のDB原因が消えているため、専用IntegrationのPrisma query extension等で、失敗したmodel.operationと既知Prisma code／SQLSTATE／constraint nameのみを記録する。Raw Error／SQL／入力値を出さない。現在の正常一件を優先してSource根因／Fixture不整合を直し、到達前に全23ケースを繰り返さない。必要ならnowのFixture固定値とDB-created timestampの順序もSQL正本へ照合する。正常ガードを緩めない。

attempt-03の226 generated moduleを所有Worktreeのdist/c4-attempt03へ保持し、隔離schemaで22ケースを実行した。0 pass／22 fail／0 skip。実producer21ケースはFixtureでIMPACT MapNode.repositoryIdを設定してmap_nodes_repository_scope_check／SQLSTATE23514に失敗しており、producer正常性は未検証。現producer自身にもnode.repositoryId一律照合が残るため、前節のProject共有IMPACT NodeとCode Graph Repository関連の正規判定をSource／専用Fixture／Unitへ反映する。最初の保存callbackケースはcompiled112／252行でも失敗しているため、sanitizedな境界診断と専用schema cleanup方式を確認する。Schemaを緩めず、Audit等のappend-only証拠をdeleteしない。次は正常producer一件で入口到達を先に確認できる独立Snapshotを返す。

CoordinatorのV1 Baseline実DBはmap_nodes_repository_scope_checkで停止した。00000000000019はIMPACT MapNode.repositoryId NULL（Project共有）を要求する。現persistPlannedTaskImpactsのnode.repositoryId !== draft.repositoryIdという一律条件では正規IMPACT Nodeを受け入れられない。Project共有NodeとRepository Code Graph Nodeを区別し、対象Repository／Current Version／Commit／Generationへの正規関連で照合する。Code Graph Evidenceとの不整合と同じ境界として修正し、Schema／認可を緩めない。実DB正常／別Repository否定で確認する。

9 PathのSource／Reportを確認し回収した。通常Factory注入はC1 attempt-17へ引き渡した。独立Snapshotの48 Unit成功は保持するが、唯一のIntegrationはAdmission callbackの保存境界だけであり、実producerのDB ACは未確認。現在のproducerを呼ぶ隔離schema Integrationへ、Planned Impact／実Conflict／Queue正常、同時再送、変化した根拠、部分rollback、Policy不足／Capacityを追加する。Task Impact／NO_CONFLICT／Queueの成功状態をseedせずproducerを通す。成功済みUnitを全面再実行しない。

V1 attempt-12はRequesterへ公開され承認Contractへ結合した初期EvidenceがCode Graph Mapに所属する一方、persistPlannedTaskImpactsはImpact Mapとの直接mapVersionId一致を要求する不整合を指摘した。単に一致条件を外さず、同Repository／Commit／Generation／現在Baseline VersionのCode Graph・Impactと対象Nodeの正規IMPLEMENTS等の関係を照合し、承認済み初期Evidenceが対象意味Nodeの根拠になる既存関係を使う。関係なし／旧Version／別Repository／未確認Evidenceは拒否する。通常初期Baseline側のImpact producer不足は別Scopeで調べる。

認可はmembershipとREQUEST_CREATE保存値の二箇所だけで要件全体を代替せず、既存Requester／Task Plan正規認可とadditional role／保存済み承認・受理の照合を確認する。新たな独自permission規則は追加しない。C1 Factory／V1 Fixtureを変更せず、今回変更Source・実DB Testを含む独立compiled Snapshotを返す。

Reportと6 Pathの差分を確認して回収した。接続口のみで通常Queueが作られないためIN_PROGRESSを保持する。requirements/04-workflow.md 7.3はSupervisorによるPlanned Impact作成、08-maps.md 13.10は対象Node、操作、変更前後、Evidenceの保持を明記している。これを根拠に、上記Supervisor Plan parserとrequest-plan-controlを追加Scopeとする。Task scopeから意味を推定して生成しない。

Taskごとの閉じたplannedImpact入力を、既存Task Impact／Map関連contractの型とvalidatorを再利用してSupervisor提案へ加え、正規Plan受理から同じtransactionのAdmissionへ渡す。Project／Repository／現在Map Version／Node／READ・WRITE／操作／変更前後／Evidenceを既存正本と照合し、認証済みRequesterと受理済みContract／Plan／Restore Generationへ結合する。既存parserの安全境界を保持する。古いPlan DTOを受け入れる既存用途は壊さず、根拠が欠けたPlanをRunnableにしない。MapにNodeがない場合のPROPOSED Node対応は既存契約がある範囲で再利用し、追加Sourceが必要ならPathを報告する。

既存Conflict Snapshot APIとenqueueApprovedTaskを使う実producerを実装する。Admission Policyは実Compositionから注入するoption／最小Factory差分を明示し、未設定時は実行可能にしない。C1所有Factoryは変更せず、その接続要求をReportへ返す。Plan再送のTask IDをAIが新規生成し直す形にせず、既存server-owned identityと提案順を保持する。独立compiled SnapshotにIntegration本体も含める。DB検証はCoordinatorが補うためWorker側の接続失敗でSource実装を止めない。
