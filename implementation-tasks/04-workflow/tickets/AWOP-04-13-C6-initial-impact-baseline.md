# AWOP-04-13-C6: 初期Baselineの意味提案とCode Graph関連の正規保存

- 状態：DONE
- 優先度：P0
- 見積もり：5人日
- 対応要件：requirements/08-maps.md 13.4、13.7、13.10、13.12、requirements/04-workflow.md 7.3
- 対応AC：AC-02、AC-03、AC-19
- 親チケット：AWOP-04-13
- 依存：AWOP-04-13-X1
- 所有Repository：control-plane

## 目的

Taskless初期解析の意味提案を正規受理し、Admin確定で既存参照を保持したBaselineへ保存する。

### 最終受入補助（2026-10-09、実装追加なし）

ペイン7のhandoff-17をCoordinatorが確認した。source／runnerSource／compiled計81 hash一致。handoff-15の実DB正常・認可拒否・並行確定・rollback・別Repository繰越、Protocol189・Runner5・Unit成功を再利用する。レビュー残件は既存target Impactのparent／merge／status保持であり、handoff-16の回帰1failから17の1pass／0fail／0skipへ修正済み。既存MERGED／RETIRED、新規ACTIVE、child-before-parent、旧Snapshot SUPERSEDEDを確認、型・Lint・diff成功。

固定worker-3へ最終Reportの照合だけを割り当てる。所有CP dist/awop-c6-handoff-20261008-17/manifest.jsonとparentManifest、currentCorrection、Sourceの必要箇所、正式ACを確認し、成果・制約をcoordination-reportへ返す。製品Source・Test・Artifact・文書の編集、追加compile／DB／全体Testは不要。実Ownerモデル／Production OSは未検証と明記し、成功に読み替えない。未達ACを具体的に見つけた場合だけ根拠を返す。既存の検証EvidenceとArtifact保持でACを満たす場合はcompleted Reportとする。最終受入はCoordinatorが行う。

### ペイン7最終受入レビュー（2026-10-08）

handoff-15は専用DB 1 pass／0 fail／0 skip、Protocol 189件、Runner 5件、追加JSONB Unit、scoped compile／Lint成功を報告。実差分の確認で、同RepositoryのtargetSnapshotからsharedNodesへparentNodeId／mergeTargetNodeIdが保持されず、新Versionへの保存でnullへ固定される残件を確認した。他Repository繰越は保持されている。既存target参照を保持する最小修正と変更境界の局所回帰をペイン7へ返した。成功済みDB全体は反復しない。修正後Artifactとmanifestを照合するまでIN_PROGRESSを維持する。

### attempt-01回収と継続Scope

### 次attemptの実行条件（途中Snapshot提出だけで終了しない）

利用者の一回で終える指示により、現在Scope内のFixture・型・DB失敗は一つのattempt内で修正・検証を継続する。環境変数が未設定という理由だけでDBをskipしてpartialにせず、下記の許可済み専用環境とloopback awop_test guardを使う。sandboxの接続制限なら実行承認を求め、迂回しない。正常保存・同Version繰越・rollbackと担当範囲の拒否条件が通るまで返さない。通常Supervisor WireはScope外の実前提として明確に分離し、Requester入口や任意JSON UIで代用しない。成功済みUnitの不要反復をしない。

attempt-04の修正版をdist/awop-c6-attempt-04-retainedへ保持し実DB一件を実行した。Binding発行は通過したが、compiled Test124行のAudit失敗rollback期待で失敗した（0 pass／1 fail／0 skip）。raw Errorを出さず、既知Repository codeと正規型で本当の失敗段階を確認し、Fixture／producerの不整合を修正する。以前のattempt名のdistを上書きせず、生成Artifactは新しい名前で保持する。

attempt-03 ReportとFixture／compiled実体を確認し回収した。専用DB一件は0 pass／1 fail／0 skip、Binding.issueのsnapshot guard（compiled snapshot434行、Fixture75行）で停止。Fixtureはuser／Projectを作るが解析担当者のACTIVE Membershipを保存しておらず、Binding正本照合に到達できない。現在の制約を緩めず、正式Membership／Roleのsetupを整合して新Snapshotを返す。LifecycleのauthorizeProjectOperationはRoleを変数で返すmockであり、この成功だけを実DB Membership認可の証明としない。実認可／別本人ケースとController自体のRole拒否を区別する。成功後に不足する否定系を確認する。一件の正常保存を先行し、未達の全体Testを反復しない。通常Supervisor Wireは別Repositoryの最小共有契約が必要なため、現在Scope内のFixture修正と保存境界を先に進める。

attempt-02は2 Pathの実差分を確認して回収。両端Nodeが新Snapshotに存在する既存関係を残し、relationKind込みの重複判定へ修正した。対象4 Unit／scoped compile／Lint成功、DBはskip。Source-only SnapshotはDB実行可能な独立compiled Snapshotではないため、次attemptでは専用Testから必要依存を含むcompiled Artifactとmanifestを所有Worktree distへ保持して返す。成功済みUnitの同Snapshot反復は不要。

追加Scopeの提案はまだActor／carrier／実呼出元が不足している。requester-runner-supervisor-result-ingress.tsはRequestのRequester用であり、Taskless初期解析のSupervisorと同一権限だと推定して流用しない。auth/server-bootstrap.tsはC1所有なので変更しない。現Scopeでは初期解析transport／Analysis Binding／Draft LifecycleとRunner側の既存Supervisor呼出元を読取り、受理済み提案を何で証明するか、既存WireがinitialImpactを許すか、最小Pathと型・関数・Actor・現在性fenceを具体的にReportする。新UI／任意JSON管理入口／別目的のRequest／仮Taskを追加しない。Scope外の接続編集はこの案のCoordinator確認後に割り当てる。

待ち時間には現在Scopeの不足検証を進める。Admin以外／別Binding・Commit・Root／未確認Evidence・存在しないCode参照／並行確定・rollbackを、Repository直呼びだけの成功で代用せず正規Lifecycleの認可境界と合わせて検証できるFixtureにする。繰越対象の既存parent／merge参照もnullへ無条件変更しない条件を確認し、実消失があれば最小修正する。DBはCoordinator担当。全体型エラーのある他者Scopeを変更しない。

7 Pathの実差分を確認しpartial Reportを回収した。scoped compile／3 Unit／Lint／diff成功を保持する。Supervisor callerとV1への確認IDの引渡しが未接続であり、Repository直呼びの専用Integrationも未実行。通常入口の証明やAdmin認可の証明として扱わない。既存Supervisor提案受理とDraft更新・提出・確認の実関数／Actor／入力・出力を最初に特定し、必要な追加Pathを最小案としてReportする。そのPathが現在Scope外なら編集せずCoordinatorへ返す。任意構造入力API／新UIで代用しない。初期解析のGeneric Analyzer payloadへinitialImpactを加えるだけでSupervisor受理の根拠としない。

保存実装のtargetSnapshot繰越はsourceがImpactかつtargetがCode Graphのedgeだけを残すため、既存意味Node間の関係が失われる可能性がある。既存関係・parent／status／merge参照を保存する条件を正本へ照合し、無関係な関係を削除しない最小修正と否定・繰越検証を行う。relationKindを含まない重複keyについても異種関係の消失を確認する。確認済みEvidenceのVersion／sourceDigest／Commit／Generationの照合を既存処理と共有し、Adminクリックだけで未受理Supervisor提案の由来を代用しない。

実DBはCoordinatorが実行する。次Reportは成功したscoped compileの独立Snapshotの保持先・manifest・対象Testを明示する。既存Unitを担当交代だけで反復せず、変更境界と不足ACだけを検証する。C5の編集中Sourceによる全体型エラーを直すため他者Scopeへ入らない。V1 Fixtureは編集しない。

Taskなしの初期Code Graphと、Supervisorの意味提案をAdmin確定へ結び、Project共有ImpactとCode Graph関連を同じBaseline Versionで保存する。C4のQueue前提をFixture直接seedだけで満たさない。手動編集は既存要件13.8の表示名・説明・補足の範囲を保持し、構造変更用の任意JSON入力や新しい手動編集機能を追加しない。

## Write Scope

- src/control-server/analysis/baseline-map-draft.ts
- src/control-server/analysis/baseline-draft-lifecycle.ts
- src/control-server/persistence/initial-impact-baseline.ts
- src/control-server/persistence/baseline-draft-repository-transaction.ts
- src/control-server/persistence/baseline-draft-map-transaction.ts
- src/control-server/persistence/baseline-draft-map-projection.ts
- src/control-server/persistence/baseline-draft-map-snapshot.ts
- tests/unit/awop-04-13-initial-impact-baseline.test.ts
- tests/integration/awop-04-13-initial-impact-baseline.test.ts
- dist/awop-c6-attempt-03/control-plane-tests/tests/integration/awop-04-13-initial-impact-baseline.test.js
- dist/awop-c6-attempt-03/control-plane-tests/tests/unit/awop-04-13-initial-impact-baseline.test.js
- dist/awop-c6-attempt-03/manifest.json

## 対象

- [x] X1 §3と現在DTO／正規Draft更新・提出・確認APIを調べ、最小のTaskless意味提案入力と既存caller／必要な追加Pathを編集前にReportする。Generic AnalyzerにFeature推定を足さない
- [x] Project Adminが確認する閉じた意味提案をAnalysis Binding／Repository／Commit／MapRoot／確認済みCode Graph Evidenceへ結び、既存Code Graphの正規参照を使う。Pathだけから意味を確定しない
- [x] Project共有Nodeのidentityを再利用し、必要なImpact snapshot／IMPLEMENTS等の確認済み関連とCode Graphを一Versionのtransactionで保存する
- [x] Root Version繰越で他Repositoryと既存意味Node／関連／確認済みEvidenceを保持し、片方だけのCURRENTや別Version混在を残さない
- [x] V1へ正規Admin開始・Draft提出／確認のAPIと返るID／Version／Evidenceを引き渡す。V1 Fixtureは変更せず、未接続Supervisor／UI／Protocol callerがあれば具体化する

## 対象外

- C1 Factory／Transport、C4 Task Plan／Queue、C2復帰、V1 Fixture、Runner／Protocol／Web Source、Schema／Migration、外部接続、Commit／Push
- 仮Taskを初期解析へ与えること、Task Impact／Queue／DONEの直接seed、未確認意味やcallの自己確定、Project全Repository一括解析の必須化
- 検証だけを目的とした新UI／任意構造入力API、Generic Analyzerによる意味推定、既存要件を超える初期Map機能。既存Supervisor経路に接続できない場合は不足callerを報告し、独自の管理入口で代用しない

## 受け入れ条件

- [x] 正規Taskless DraftからAdmin確定で、同Commit／Generation／Root VersionのCode Graph・Project共有Impact・関連が成立し、C4が既存Nodeを参照できる
- [x] Viewer、別Project／Binding／Repository、旧Commit／Root、欠落・未確認Evidence、存在しないCode参照、並行確定と部分失敗を拒否・rollbackする
- [x] 型／Unit／必要な隔離DB／diffが成功し、通常入口とV1開始前Fixtureの違いをReportする

## 実行Context

### ペイン7への現在Scope移管

固定worker-2 attempt05は終了済みでReportを回収しIDLEにした。Outcome partial、実DBはTCP EPERMで未達。現在利用者が追加ペイン7で進めているC6局所保存／Fixture／DB修正へ、元C6 Write Scopeの編集を移管する。固定worker-2へ同時にC6を再Dispatchしない。R3は正式DONEであり、新しいRunner変更をこのC6補助へ混ぜない。最小の正常保存・rollback・Version繰越を実DBで成立させ、未接続Supervisor Wireは不足として保持する。新Map取得機構・新UI・推定Stateを追加しない。ペイン7はReportと実差分・保持ArtifactをCoordinatorへ返し、Ticket状態と最終受入はCoordinatorが所有する。

### ローカル限定DB入力（Commit／外部Evidenceへ含めない）

既存の専用環境ファイルは `/private/tmp/awop-04-13-test-db.env`（0600）。WorkerはNodeの--env-fileで子processへ読み込み、値・URLを出力しない。実行前にhostname 127.0.0.1／database awop_testを確認し、RUN_DATABASE_INTEGRATION=1、compiled実行時JITI_TSCONFIG_PATHS=falseを設定する。Test自身が新規schemaを作り最新Migrationを適用し、所有schemaだけをfinally／afterで片付ける。public schema／開発DBは変更しない。stdout／stderrは捕捉し、TAP集計・既知code・Source位置だけをReportへ記録する。Raw Error／SQL／接続値は転載しない。TCP sandbox拒否時はrequire_escalatedで同じローカル検証の実行承認を求める。秘密値の表示や別サービス接続は許可されない。本節は検証終了時にCoordinatorが除去する。

X1が初期Baseline確定経路にはCode Graph producerしかないことをSourceで確認した。R3は追加ペインでRunner通常Checkpointを実装、C4はPlan admission、C1は結果受理、V1は一連検証を担当する。Scopeを重ねない。Project共有IMPACT NodeはrepositoryId NULLであり、対象RepositoryはCode Graph関連で照合する。既存仕様を逸脱する自動意味推定、Actorの偽装、偽のEvidenceを作らない。追加Path／公開carrier／UI接続が不可欠なら最小案をCoordinatorへ先に返す。

## Coordinator最終受入

handoff-17のsource／runnerSource／compiled計81 hash一致、正常Taskless ingressとAdmin確定の実DB、認可拒否・現在性・並行確定・rollback・同Version保存・他Repository繰越、既存parent／merge／statusの実DB回帰、型／Lint／diff Evidenceを確認した。固定worker-3 attempt06の独立照合Reportを回収し、成功済み検証は反復しない。ArtifactとProtocol packageは全Consumer受入まで保持する。実Ownerモデル／Production OS／広域E2Eの未確認は親とV1に残し、本C6の局所保存・通常carrier接続の受入へ追加しない。Commit／Pushなし。
