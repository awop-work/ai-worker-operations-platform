# AWOP-04-13-P1: Task工程CommandとResultの共有Wire契約

- 状態：DONE
- 優先度：P0
- 見積もり：2人日
- 対応要件：`requirements/04-workflow.md` 7.3〜7.9、`requirements/05-local-runner.md` 8.6〜8.7
- 対応AC：AC-02、AC-16、AC-19
- 親チケット：AWOP-04-13
- 依存：AWOP-04-13-C0、AWOP-04-13-R0
- 所有Repository：`awop-protocol`

## 目的

既存Task transportの実行種別と工程を混同せず、Explore／Implementation／Validation／Evaluation／Supervisorの構造化CommandとResultを保持・検査できる共有Wire契約を追加する。

## Write Scope

- `runner-api/task-workflow-contract.ts`
- `runner-api/index.ts`
- `tests/task-workflow-contract.test.ts`

## 対象

- [x] 既存Task envelopeを維持し、固定した下記の公開parserとWire形状を実装する
- [x] stage／traceを閉じた形状で検査し、domain input／resultをboundedなJSON recordとして保持する。各domain内容の合否と受理はControl Planeの既存validatorが所有する
- [x] 既存のRunner transport schemaVersionとdomain versionを混同せず、古い非Workflow Resultを勝手に工程合格と扱わない

## 固定する最小Contract

- `parseRunnerTaskWorkflowCommand(unknown)` と `parseRunnerTaskWorkflowResult(unknown)`、対応する `RunnerTaskWorkflowCommand`／`RunnerTaskWorkflowResult` を `@awop/protocol/runner-api` からexportする。
- 両者の共通fieldは `schemaVersion: 1`、`stage: EXPLORE | IMPLEMENTATION | VALIDATION | EVALUATION | SUPERVISION`、`trace`。Commandは `input`、Resultは `output` を持つ。
- `trace` は `projectId`、`repositoryId`、`taskId`、`taskPlanId`、`executionId`、`contractVersionId`、`contractVersionNumber`、`contractContentDigest`、`runnerId`、`runnerSessionId`、`restoreGeneration`、`commandId`、`operationId` の閉じたidentity record。Version／digestは既存Protocol parserと一致させる。入力からPrincipalや最新Versionを信頼しない。
- `input`／`output` はJSON objectだけであり、1 MiB以下、有限値、深さと要素数制限、prototype／accessor／未知のroot field拒否を適用する。domain内の許可fieldと内容は既存工程validatorへ委譲する。Raw CLI stdoutやsecretを無条件保存／転送する仕組みを作らない。
- 呼出し側は既存Task Command／Result payloadの `workflow` fieldへこのrecordを持たせる。Task transportの `kind` と実行種別 `AI_CLI | REPOSITORY_COMMAND` は維持する。
- Resultは `output` 内のdomain traceとwire traceをControl Planeで照合してから受理し、process終了成功とdomain合格を分離する。

## 対象外

- Control Plane／Runner Source、他のProtocol契約、公開API Versionの変更、既存ローカル差分の破棄、package／lock変更、Commit／Push、外部接続

## 受け入れ条件

- [x] 共通parserで正常な5工程とtrace／domain payloadが往復し、ResultのEvidenceを落とさない
- [x] stage／trace／Version／digest不正、oversized／deep／non-JSON／accessor／未知root fieldが拒否される
- [x] 既存Task transport／Request Intake契約を壊さず、Runner APIから新parserが実際にimportできる

## 検証

- [x] 新Contractの正常／否定Test、Protocol型検査、build、既存隣接Contract回帰、差分チェック

## 実行Context

Canonical Group AWOP-04-13。Tooling所有protocol Worktreeで、既存のrepository-scope-assessment／request-intake等のdirty差分を基準として保持する。Baseはd79d70e、通常Checkoutの最新HEADとの差は内容変更のないMerge履歴のみ。Sourceを他Repositoryからimportしない。build後のdistを使ったローカルconsumer検証用ArtifactとそのchecksumをReportで示す。外部install／uploadは行わない。

## Coordinator受入Evidence

attempt-01の164件成功とattempt-02の修正後8件、型検査／build／公開import、実差分・Scopeを照合した。payloadのUTF-8 JSON byte budgetを走査中に計算し、1 MiB超過を全体serialization前に拒否する。重複巨大string、object entry上限、UTF-8境界の回帰を確認し、固定Wire形状と既存dirty差分を保持した。修正後のbuild module SHA-256は883fc4eb1a5fdeee8d585cc933a68d05783cffacb1662e786ad7ef05f19cf450。consumerへ渡す際はdistに残る過去delivery Artifactを含めず、tsconfigのSource対応emitだけを用いる。
