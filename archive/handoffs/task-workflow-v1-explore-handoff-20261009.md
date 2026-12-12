# V1 Explore専任検証の返却

最新のiteration-03をCoordinator指定driverの`test explore`だけで検証した。結果は **1 test／1 pass／0 fail／0 skip**。ExploreとSupervisorの結果受理、Task DONE、Git統合・Baseline更新なし、greeting不変を確認した。成功済みケースは反復しない。

## 最新iteration-03と最小Scopeへの復元

- Artifact: `control-plane/dist/continuity-v1-attempt20/iteration-03`。manifest SHA-256: `853df060b9cd7a48a5ae4230e73e6fabb5f99cd50573b7205bf66f6fbd550e21`。645 payloadを実行前後に全照合し一致。
- CoordinatorのMigration PASS通知後、新prepared Explore所有schemaだけを使用した。Prisma payload SHA-256は`0bc842b940aa9353566d236711e0794bad795e39178ef84884f6168aed93bbc1`でmetadataと一致。
- 両実childはresource gate ENABLED／COMPLETED／NOT_TIMED_OUT／EXIT_ZERO。Supervisor受理も成功し、最終assertionが全通過した。集計は同Artifactの`explore-db-result.json`。
- finallyの所有schema DROP・不存在照合は成功。prepared Explore metadata削除を確認済み。進行DB process・保有schemaなし。normal／negativeはこの担当では実行していない。

限定割当で一時追加した任意Audit wrapper／facts・capture一致bool／固定code診断だけを、利用者の指示でExploreブロックから戻した。追加用dynamic importと状態も撤去した。既存のExplore identity・digest・有限状態・Result拒否診断は保持した。Explore以外のprefix／suffixが削除前後で一致することを確認し、他者のFinalizer診断・版修正を保持した。製品Source・共通Fixtureは編集していない。

- 対象Source: `control-plane/tests/integration/awop-04-13-continuity-validation.test.ts`。
- 復元完了file SHA-256: `85991d50736a06276a9ff37b6e13daa3161ccaa1981385fe9dec5f6e1adde45a`。
- 復元完了ExploreブロックSHA-256: `f9c24be0b64698dcbfc87ed44cb8de53d59951bea05c233446eca1a7d618e284`。
- eslint／NodeのTS syntax check／差分チェック成功。追加Probeなしのiteration-03で既に成功しているため、再DB・新Snapshot作成は行っていない。担当は返却して待機する。normal／RemoteのFinalizer残件はCoordinatorとR1 worker-2が所有する。

以下は解消済みiteration-02以前の調査記録。

## 最新iteration-02の返却

- Artifact: `control-plane/dist/continuity-v1-attempt20/iteration-02`。manifest SHA-256: `7e727a4c1fd5b001e5a533067fd9e390bf53cd636678f19def4bc8e0bbdef766`。645 payloadを実行前後に照合し一致。
- Prisma payload SHA-256は`0bc842b940aa9353566d236711e0794bad795e39178ef84884f6168aed93bbc1`で、CoordinatorがMigration済みの新prepared Explore metadataと一致。正常／否定ケースは実行していない。
- 両実childはresource gate ENABLED、COMPLETED、NOT_TIMED_OUT、EXIT_ZERO。Explore結果受理は成功。Supervisor返却のidentity／digest、Leaseの現在性も通過した。
- 固定診断: boundary `RESULT_WORKFLOW`、causeCode `EXPLORE_RESULT_ACCEPTANCE_INVESTIGATION_INSUFFICIENT`、failureCode `TASK_WORKFLOW_EXPLORE_ACCEPTANCE_FAILED`。Provider監査拒否から後続のdomain受理へ進んだ。
- driverのfinallyによる所有schema DROP・不存在照合が成功。prepared Explore metadataの削除を確認済み。進行process・保有schemaなし。集計は同Artifactの`explore-db-result.json`。

根因は`tests/fixtures/task-workflow-provider.ts:109`の`hypotheses: []`。CP `src/control-server/workflow/explore-result-acceptance/explore-result-acceptance-input.ts:901`はfactsとhypothesesの双方を1件以上要求する。今回のfactsは1件、hypothesesは0件のため、この条件で拒否される。固定compiled validatorの同条件は622行。

worker-1への最小修正案は、EXPLORE Fixtureのhypothesesへ、観測済みfactsと未確認事項を区別した仮説を1件追加すること。例えば「greetingを選んだ歴史的理由は、今回読んだfile以外にある可能性があり、未確認」という内容なら、既存の歴史的理由のunknownと整合する。facts・unknowns・Evidence・readOnly・NO_ACTIONを維持し、仮説を事実として追加しない。受理条件を緩めたりDBを直接DONEへ更新したりしない。修正後の成立は新固定Artifactと新しい所有schemaでの検証が必要。

以下はiteration-01の監査境界の調査記録。最新の最初の未達は上記のhypotheses不足であり、監査診断の追加や成功済み工程の反復を要求しない。

## 固定成果物とcleanup

- CP Artifact: `control-plane/dist/continuity-v1-attempt19/iteration-01`。
- manifest SHA-256: `10332e96f74b53e4921a3a7941de5dec56bf5fc8d339a5e30b8e707ac90e49fb`。645 payloadのbyte数・hashを実行前後に全照合し一致。
- Prisma payload SHA-256: `0bc842b940aa9353566d236711e0794bad795e39178ef84884f6168aed93bbc1`。prepared Explore metadataと一致。MigrationはCoordinatorの先行済みschemaを使用。
- driverはloopback `awop_test`と開発DB分離を確認し、Explore所有schemaだけで実行した。finallyのDROP・不存在照合は成功。prepared Explore metadataの削除も確認済み。進行process・保有schemaはない。
- 指定driverが生成した`explore-db-result.json`に集計・相対Source位置を保持。固定payloadは不変。

## 最初の未達とread-only切り分け

Contract／Plan ACK、Admission前提、両工程のresource gate ENABLED、実child COMPLETED／NOT_TIMED_OUT／EXIT_ZERO、返却Workflow identityとpayload digestが通過した。両Result受理直前の有限状態は`IN_PROGRESS / STARTING / HELD / UNRELEASED / UNEXPIRED`。Supervisor受理の診断boundaryは未付与だった。

固定Runtimeのread-only照合では、Provider facts欠落から監査入口で拒否される経路が今回の診断と一致する。実行時のrequest有無・既存Auditとの一致は直接観測していないため、Audit競合との実測上の区別は次の閉じた診断で行う。

1. 初回ExploreはWeb self-receipt Commandであり、`isProviderExecutionCommand`の監査対象から除外される。
2. 後続Supervisorは`taskKind: AI_CLI`の通常Continuation Commandで、Provider実行監査の対象になる。
3. 保持Runnerの`task-transport-http.js`の`safeResult`／`resultForIngress`は工程出力とprocess summaryだけを配送し、`providerExecution`／`executionProvider`、またはinlineの`providerId`／`adapterId`を含めない。共通FixtureもそのJSONを加工せず受理境界へ渡している。
4. CP `providerExecutionAuthorizationRequest`は上記factsがない場合nullを返し、`captureProviderExecutionAudit`が`rejectIngress()`を呼ぶ。この呼出しはWorkflow受理の診断付きtry/catchより前にあり、今回のgeneric拒否と一致する。

最小照合先はCP `src/control-server/runner-transport/task-transport.ts`の`providerExecutionAuthorizationRequest`（1713行）／`captureProviderExecutionAudit`（1768行）、共通Fixture `tests/fixtures/task-workflow-runner-process.ts`の`/messages`配送（156行）。固定compiled Testの停止位置は`626:17`、Fixtureは`59:21`。

ExecutionのSTARTINGは固定CPの`startingExecutionResult`で許容されており、今回の根因として扱わない。attempt-11で候補だったresource probe停止も今回再現していない。

## worker-1への最小共通Fixture修正案

明示的なlocalProcessTestの固定Node Providerに限り、実工程結果を維持したまま、既存`fixtureProvider`に束縛した合成Provider実行factsをResult payloadの許容containerへ渡す。containerは`providerExecution`または`executionProvider`、fieldは`providerId`／`adapterId`／`cliAuthenticated`に限定し、変更後payloadのdigestを公開関数で再計算する。

accountIdやPermission snapshot全体はこのcontainerへ混ぜない。CPはこれらをlegacy fieldとして拒否する。Project／Owner／Runner／Session／Task／工程の既存束縛と失効・stale拒否を保ち、製品の監査を省略しない。合成factsはTest doubleであり実CLI認証・実AI・Production隔離の証明にはならない。

修正と新Artifactはworker-1所有。効果は修正後の新しい所有schemaでの検証が必要であり、今回のread-only返却では成立を主張しない。通常Map入口・実AI・V1全体DONEは未確認。Session操作、通常サービス操作は行っていない。

## Coordinator追加結果と最小Audit診断案

Coordinatorから、normalはImplementation／Validation成功後のEvaluation受理で同じgeneric拒否、negativeはValidation失敗1 pass／Remote未確認1 fail、全cleanup成功との追加報告を受領した。SupervisorとEvaluationはいずれも通常Continuation AI_CLIであり、監査対象の共通境界を優先する。

既存Auditは`@@unique([projectId, executionId])`で一件に固定される。Repositoryの`sameRecord`はProject／Execution／Runner Owner／Provider／Adapter／policyVersionの6項目を比較し、不一致を`EXECUTION_PROVIDER_AUDIT_CONFLICT`にする。policyVersionは`createProviderExecutionAuditSnapshot`から導く。RunnerのPermission envelopeにあるpolicyVersionKey／version objectとは別契約であり、直接比較しない。

製品Sourceを変えず、共通Fixture／専用Testだけで次の最小観測を追加できる。

1. Result受理前に、許容containerまたはinlineのProvider facts存在を`factsPresent`のboolだけで記録する。
2. 既存の`createPrismaTaskTransport({ executionProviderAudit })`注入portへ、実Repositoryをそのまま委譲する診断wrapperを渡す。`capture`に到達したら`captureEntered=true`。実際にCPが作ったauthorizationから公開snapshot factoryで今回のsnapshotを導く。
3. 同じProject／Executionに限定したread-only selectで既存Auditを取得する。選択はProject／Execution／Owner／Provider／Adapter／policyVersionだけ。`auditExists`、`snapshotValid`、`comparisonReady`と、6項目の一致boolを記録する。値・ID・Row・時刻は出さない。比較不可の場合は`comparisonReady=false`、一致boolはfalseにし、undefined同士の一致を成功扱いしない。
4. 実`capture`は常に元のRepositoryへ委譲し、返却値・例外を保持する。catchで記録するcodeは`EXECUTION_PROVIDER_AUDIT_CONFLICT`、`EXECUTION_PROVIDER_AUDIT_INPUT_INVALID`、`EXECUTION_PROVIDER_AUDIT_INVARIANT`、`EXECUTION_PROVIDER_AUDIT_UNAVAILABLE`の既存4定数だけ。診断read自体の失敗も閉じたboolで示し、成功へ置換しない。`read`も元のRepositoryへ委譲する。

判定は、`factsPresent=false / captureEntered=false`ならrequest構成前の欠落、`captureEntered=true / comparisonReady=true / providerMatches・adapterMatches・policyVersionMatchesのいずれかfalse`なら既存Auditとのmaterial差、全一致で例外ならRepository invariant／persistence／並行挿入をcodeで分ける。Repository外のreadは観測時点の比較であり、実transactionの判定を代替しない。

出力は固定stage・固定keyと0／1だけの`continuity: PROVIDER_AUDIT_PROBE ...`とし、既存driverのsanitizerを通す。raw authorization、旧Permission snapshot、credential、provider値、SQLは出力しない。Scopeは診断wrapperと閉じたResult facts観測に限定し、Audit rowの上書き・追加captureによる検査・受理fence緩和を行わない。
