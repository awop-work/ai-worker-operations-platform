# AWOP-04-13-R1 Runner実装結果

調査・実装日: 2026-10-08。

## Outcome

**Source接続と局所検証を完了。R1全体の受入はpartial。** P1正式Artifactを使い、工程配送・具体的Host・結果channel・Journal／HTTP再送・後続工程Event相関を実装した。通常Installed compositionへ具体的Hostを接続した。未提供Production OS能力、実AI CLI、Control Planeの正式受理からDONEまでの成立は未確認である。

[ADR-0003](../../decisions/0003-local-runner-safety-boundary.md)のProduction Runner `DISABLED`／Release `RELEASE_BLOCKER` は維持する。test-only VMのProduction昇格、隔離なしspawn fallback、Gateの偽装・緩和は行っていない。

## 作業先と差分保護

作業先はTooling所有 `implementation-tasks/runtime/repositories/runner`、Branchは `coordination/initial-analysis-progress-20261006`。Branchを変更せず、既存dirty差分を保護した。Owner CLI／Installed hostで重なるApproved Plan・Request contextの既存変更を残し、許可された狭い工程接続を追加した。

通常CheckoutのRuntime Source、Spec、Ticket、Summary、Protocol／Control Plane Source、package／lockは編集していない。Commit、Push、外部サービス、実Provider、配布・署名・公証、Session操作は行っていない。仕様Repositoryで今回更新したのはこのReportだけである。

## 実装した経路

通常HTTP Claim loop → Command変換 → 認証済みTask ingress → Task Worktree能力 → 工程dispatcher → 具体的Hostのprepare → 既存TaskExecutionBoundary → 結果channel読取 → Journal永続化／replay → HTTP Result投影。

- `parseRunnerTaskWorkflowCommand/Result` の公開importを使用する。P1の `schemaVersion/stage/trace/input` または `output` を保持し、wireのProject／Repository／Task／Execution／Runner／Session／Generation／Command／Operationを現在envelopeと照合する。
- Explore／Implementation／Evaluation／Assignee Supervisorは現在ClaimのOwner選択CLIへ、Validationは独立したRepository commandへ配送する。工程dispatcherはspawnせず、既存credential／provider permission／resource／egress／descendant stop／Worktree Gateを通す。
- Installed Hostは登録Ownerと現在Claim／Session／Generation／Repositoryを照合してOwner CLIを選ぶ。TaskはCLI設定、Host Path、cwd、結果channelを指定できない。選択済みexecutableと異なるprepare結果は拒否する。
- CodexはImplementationだけ `workspace-write`、他のAI工程は `read-only` とし、専用結果fileへの最終message出力を指定する。ClaudeのImplementationは専用fileへ構造化結果を書く指示を使い、既定permissionを維持する。ClaudeのEXPLORE／EVALUATION／SUPERVISIONはSource read-only強制能力が未提供のため拒否する。実CLIの対応・書込permissionは未確認。Task工程でOwnerの任意argsや別executableを流用せず、対応外設定は拒否する。
- Hostが発行する `.awop-workflow/<command digest>/<random nonce>/` の専用channelへrequestを排他的に書く。Resultは閉じた `{nonce,workflow}` 形状に限定する。bounded read、no-follow open、regular file／link数、親directoryとfileのinode・realpath、nonce、P1 stage／全trace、既知Secret・絶対Pathを照合する。生stdoutはResultとして解析しない。
- Validation driverは既存ExecutionBoundaryが起動する子process内だけで動く。requestのnonceとCommand digestを起動引数へ固定して改変も拒否する。限定targetはTEST／TYPECHECK／LINT／BUILDの標準 `npm run <script>`、TESTの `npm test`、安全な相対fileを指定する `node --test <file>`。未対応targetや不足runtimeは `UNABLE_TO_RUN` として返し、合格へ読み替えない。stdout／stderrは保持しない。子processは既存Taskの環境・process group・OS境界を継承する。
- 正常読取後は照合済みの自分のrequest／resultとnonce directoryだけを削除する。不正結果や実行拒否時のchannelは局所診断用に残り得る。これらは外部Evidenceとして送らない。
- 終了コード0でもResult欠落・不正・旧identityなら工程合格候補を生成しない。process終了状態とdomain判定を分離し、不合格Evidenceを配送する。正式domain validator、Snapshot受理、再計画適用、Finalizer／DONEはControl Planeが所有する。
- JournalにはCommand inputとResult outputを保持し、replay時にも現在Commandと照合する。同じoperationの再送は二重実行せず、同じExecutionの次工程Commandは別operationとして実行する。Workflowからpost-Revert完了処理や未承認Finalizerを呼ばない。

## 後続工程Eventの相関

初回Claim operationと工程Command operationを同一視しない。認証済みingressだけが実行時受領証を発行する。JSONコピー／castや未知Operationは受領証にならない。

現在のOwner／Project／Repository／Task／Execution／Runner／Session／Generationと工程Commandを照合したEventだけを、初回Claimの対話Session identityへ配送する。Journalには元の工程stage／全trace／Owner／process kindを残す。再読込・配送前後・回答時にも現在identityを検査する。工程ごとの通知keyにCommand／Operationを含め、前工程と重複しない。

判断要求のWAITING EventとDecision answerは元の工程operationを使用する。対話通知の受領identityは初回Claimのまま保持する。利用者判断を承認・再開する処理は追加していない。受領証のない既存Event／progressは従来のClaim operation照合を維持する。

Verifier Resultの `operationId` はResult／resend ID aliasの場合がある。外側wire traceとdomain Command／traceは厳密照合し、Result aliasを工程Command identityへ読み替えない。

## 変更Path

Runner Repository相対Path。

- `src/transport/task-transport-http.ts`
- `src/execution/runner-task-ingress-contract.ts`
- `src/execution/runner-task-ingress-parsing.ts`
- `src/execution/runner-task-ingress.ts`
- `src/execution/runner-task-ingress-durable.ts`
- `src/runtime/main.ts`
- `src/runtime/remote-cancel-production-host.ts`
- `src/runtime/cli-task-coordinator-state.ts`
- `src/runtime/cli-task-coordinator.ts`
- `src/runtime/task-workflow-host.ts`（追加）
- `src/runtime/task-workflow-dispatch.ts`（追加）
- `src/runtime/task-workflow-results.ts`（追加）
- `src/runtime/cli-adapters/local-cli-adapter.ts`
- `src/runtime/cli-adapters/runner-owner-cli-composition.ts`
- `src/runtime/cli-adapters/task-workflow-prompt.ts`（追加）
- `tests/unit/awop-04-13-runner-workflow.test.ts`（追加）
- `tests/integration/awop-04-13-runner-workflow.test.ts`（追加）

## 局所検証

配置済みP1 `task-workflow-contract.js` SHA-256を再確認した。

`883fc4eb1a5fdeee8d585cc933a68d05783cffacb1662e786ad7ef05f19cf450`

公開entrypointから両parserの実importを確認し、型検査／emit／実行に使用した。

| 検証 | 結果 |
| --- | --- |
| `npm run typecheck` | 成功 |
| `npm run test:compile` | 成功 |
| R1 Unit／実process Integration直列実行 | 41件成功、失敗・skipなし |
| C3 Coordinator／Worker境界、Journal／replay、Task boundary、entrypoint、HTTP transport、Installed hostの隣接直列実行 | 64件成功、失敗・skipなし |
| Runner `git diff --check` | 成功 |

R1検証Command:

```sh
node --test --test-concurrency=1 \
  .test-dist/tests/unit/awop-04-13-runner-workflow.test.js \
  .test-dist/tests/integration/awop-04-13-runner-workflow.test.js
```

実process結合はローカルsnapshotから発行したTask Worktree、具体的Host／Validation driver、決定的なTypeScript test、通常Claim loop／Task ingress、実file Journal、HTTP adapterを使用した。成功・失敗の両方で、503再送のEvidence一致、二重実行防止、次工程の実行、認証済みingress由来Eventが初回Claimへ届き元の工程identityを保持することを確認した。

同じ結合内で具体的channelの正常読取、nonce不一致、旧Execution、Secret、絶対Path、symlink、サイズ超過、再読取、Task指定結果Pathを検査した。Unitでは別Owner／Task／Execution／Runner／Session／Generation、未知Operation／JSON受領証、判断要求の元工程operation保持と自動再開しないことを検査した。

Resource Gateは実probeを使い、Runner-wideの実測Gateを2ケースで共有した。OS capabilityは**テスト専用のprocess fixture**でありProduction VM containmentの証明ではない。前段でResource Gate実測が拒否された回と、PATH持込みが既存環境Gateに拒否された回があった。Gateを緩和せず、PATHを持込まない最終Snapshotで上記成功を確認した。

## 残る差異・未提供能力

### C1側VALIDATION配送

前回の `AI_CLI/codex|claude` 差異は、Coordinator Review followup時点のC1 Sourceでは `REPOSITORY_COMMAND/node` へ変更されていることを読み取り確認した。既存Validationの専用payloadDigest／metadataと通常Claim投影の整合、Control Planeとの結合受入は引き続きC1／V1が確認する。P1 wire形状は変更していない。

### Production OS／Guest runtime

具体的Hostの通常Source配線は提供したが、Installed serviceの正規Production OS能力は未提供である。prepareが成立しても、既存OS／Resource／Credential／Egress Gateなしでは開始しない。

必要な能力と最小Source候補:

- `src/security/vm-task-os-boundary.ts`、`native/vm-task-host.swift`、Production Guest agent／protocol: 正規Owner-approved CLI／Verifier runtimeのGuest配置、Hostからの信頼済みargv／runtime Path対応、工程のread-only／許可write範囲、credential／egress／resource／descendant停止の強制・測定。
- 同Guest／Worktree共有境界: 現在Task・Execution・nonceのrequest／result channelを限定共有し、Task終了／子孫停止／共有解除を認証済みEvidenceで確認する能力。今回のHost file検査だけではGuest隔離を証明しない。
- 必要な場合の `src/execution/task-execution-contract.ts`／`task-execution-process.ts`: Host完了Evidenceとの正規接続。既存 `readTaskResult` の閉じたprocess完了形状へWorkflow JSONを勝手に追加していない。

Validation driverの現在Artifact Pathを将来Guestへそのまま渡すだけでは成立しない。信頼済みinstalled runtimeのGuest側配置・Path対応が必要である。固定環境でnpm等が未配置なら検証不能を返す。これらは今回のSource配線と区別し、ADRを解除していない。

### Group受入と未確認

実Codex／Claude、Provider通信、Production VM／Native build／Release、Control PlaneのDB結合、Task作成からExplore受理・Verifier／Evaluator・Supervisor再計画・Snapshot／Finalizer・Remote統合／Map更新／DONEまでの連続性は未確認。V1／Coordinatorが正式受入を行う必要がある。

package／lockは変更していない。Clean install／CIにはP1正式Artifactまたは固定依存更新をCoordinator側で統合する必要がある。Protocol Sourceの相対importは追加していない。

## Coordinator Review followup: 内容識別子の実測

変更Pathは `src/runtime/task-workflow-host.ts`、`tests/integration/awop-04-13-runner-workflow.test.ts` とこのReport。dispatcher／Protocol／既存Git port Sourceは変更していない。

### digestの定義と既存port

`computeManualIntegrationContentDigest` をそのまま使う。基準Commitに対する実Worktreeの変更fileを、path／Git mode／ADDED・MODIFIED・DELETED／file bytesのSHA-256へ正規化し、`{contentVersion:1,files}` をdigest化する。削除fileは基準Commitのmodeとblob bytesを使う。renameは削除と追加として表現する。

Checkpointの `awop-git-content-v1` はstatus／index／Git object hashを含む別algorithmであり、内容識別子へ流用しない。Implementationの `changeSetDigest` も変更一覧metadataのdigestであり、内容識別子とは別である。

既存 `defaultGitCommand` と `ManualIntegrationGitPort.readBlob` で必要な読み取りを行えるため、今回Git port拡張の追加Scopeは不要だった。Git呼出しは固定のlocal read-only argvだけで、fetch／Git書込み／外部接続は行わない。基準tree取得はreplace objectとfsmonitorを無効化する。削除fileのblob読取は、取得bytesからGit object IDを再計算し、既存portがreplace ref等で異なるbytesを返しても拒否する。

### 接続した観測

HostはCommandの基準Commitを検証し、lifecycle発行Worktree能力を観測の前後で検査する。通常fileをno-followで読み、親directory、inode、link数、size、mtime／ctime、読取前後の一致を確認する。観測は2回実行して安定性を確認する。Git index／HEADと全対象file・親directoryのmetadataを前後比較用fingerprintへ保持する。このfingerprintは内部の安定性検査用で、Snapshot内容識別子やCheckpointとして送らない。

各fileのPath解決でlifecycleのfilesystem identity／symlink／Path検査を繰り返す負荷があったため、Worktree能力の検査を観測開始・終了に集約し、その間の各fileは同じ信頼済みroot下で親directoryとfile descriptorを検査する。Gateの省略やTask processのspawn fallbackにはしていない。

- Implementation: 実測した変更path／operationと `changeSet.changedFiles` を照合する。COMPLETEDで一覧に欠落・余分・重複・別Repositoryがあれば拒否する。Hostが実測した `contentIdentifier` をoutputへ付与する。自己申告の識別子が提供された場合も実測値との不一致を拒否し、別digestとして受理しない。
- Validation: prepare時に実測値とCommandの `contentIdentifier` を照合する。専用channel作成後もsource／HEAD／indexの同一性を確認し、開始直前の観測を保持する。結果読取時に同じ内容と全安定性fingerprintを再測定し、検証中の変更や観測可能な変更後復元も拒否する。Resultのdomain Commandも受領inputと完全照合する。
- Channel: 除外するのは現在Hostが発行したnonce directory内のrequest／resultだけ。他channel file、symlink、Git管理対象となったchannel metadata、予約領域へのsource混入は拒否する。全 `.awop-workflow` を無条件にdigestから除外する処理ではない。

symlink／submodule、観測不能な基準Commit、上限超過file／path数等は対応済みと推定せず拒否する。Gitで無視された未追跡生成物はsource内容manifestに含めない。directory metadataが変わる生成物作成等は保守的に検証中変更として拒否し得る。継続的な書込監査、Guest containment、共有解除の証明は未提供Production OS能力と区別する。

### Followup検証

最初の内容観測テストは60秒上限に達した。基準blobの全file別process読取と、fileごとのlifecycle Path解決に伴うfilesystem検査を減らした。前回Reportの「lifecycleのGit検査」という原因説明は、能力のassertValid実装を再確認してこの記述へ訂正した。Gate緩和・skipは行っていない。

最終Snapshotで `npm run typecheck`、`npm run test:compile` と差分のwhitespace検査が成功した。内容観測の新規Integration 1件が成功した（約47秒、失敗・skipなし）。

```sh
node --test --test-name-pattern='content observation matches' \
  .test-dist/tests/integration/awop-04-13-runner-workflow.test.js
```

この1件内で、Manual Integration正規化digestとの一致、Checkpoint digestとの違い、HostによるImplementation識別子付与、偽識別子／変更一覧欠落の拒否、Validation開始前の内容不一致拒否、変更のないValidation結果の受理、検証中変更／変更後bytes復元の拒否、削除fileの基準bytes digest、executable mode差異、他channel混入拒否を確認した。実Worktree／Git／file読取を使い、AI自己申告を観測値として使用していない。

前節の41件／64件は前回Snapshotの成功記録である。今回の変更境界だけを選択し、同Snapshotの既存成功テスト全体は再実行していない。変更後の通常Claim実process2ケースは、新しい実測済みCommandを使うfixtureへ更新したが、このfollowupでは再実行していない。Production OS／実AI／Control Plane DB結合／DONEは引き続き未確認。


## Coordinator Review followup: read-only工程とSTART Worktree identity

### 拒否修正

既存 `TaskExecutionOsBoundaryContext` はprocess kind、isolation、egress、stop等を保持するが、工程別のSource read-only／channel-only write grantを表現・検証する能力を持たない。現在のtest-only Native VMも `native/vm-task-host.swift` でTask Worktree全体を `readOnly: false` として共有する。P1の工程名、prompt、結果の自己申告、既存の `fileBoundary: ENFORCED` 宣言だけではSource write禁止を証明しない。

ClaudeのEXPLORE／EVALUATION／SUPERVISIONはdispatcherとOwner CLI adapterの両方で拒否する。任意注入Hostがprepareを成功させてもdispatcherからprocessへ進めない。具体的Hostもprovider permissionの可否をchannel作成・内容観測より前に検査し、これら3工程ではchannelを作らない。

Codexの同工程は `--sandbox read-only` を維持し、結果は固定 `--output-last-message <issued channel/result.json>` で受け取る。Source toolのwrite許可へ切り替えない。Claude Implementationだけは元々Source writeを必要とする工程として残す。どちらもProduction OS／credential／resource／egress等のGateがなければ開始しない。実CLIの強制動作・本番隔離を今回検証したとは扱わない。

Claudeのread-only工程を将来提供するには、Source shareをread-onlyに固定し、現在Task／Command／nonceの結果channelだけを別の限定write能力として発行・検証する正規Host／Guest能力が必要である。必要なSource候補は `src/execution/task-execution-contract.ts`、`src/security/vm-task-os-boundary.ts`、`native/vm-task-host.swift` とProduction Guest側。今回はこれらを編集せず、test-only能力の昇格やprompt-only fallbackを追加していない。

### 現在の不一致

C1 `task-workflow-production-input.ts` のImplementation STARTは、branchを `awop/<taskId>`、Worktree IDを `workflow-worktree-<sha256(taskId + ":" + repositoryId)>` とする。

Runner `deriveTaskWorktreeIdentity` は次の固定規則を使う。

```text
taskToken = sha256(UTF-8(taskId)).hexLower.slice(0, 32)
bindingFingerprint = [repositoryRunnerBindingId ?? "", projectId, repositoryId,
  runnerId, ownerUserId, normalizedRemote, baseBranch].join(NUL)
bindingToken = sha256(UTF-8(bindingFingerprint)).hexLower.slice(0, 32)
branchName = "awop/task/" + taskToken + "-" + bindingToken
worktreeId = "awop-task-" + taskToken
```

Owner／Binding／Repository情報を含むbranchと、Task tokenだけのWorktree IDの両方に差異がある。branchだけ `awop/<taskId>` へRunner側を変える修正は、既存Worktree／Checkpointとの整合を壊す。今回はbranch／Worktree生成、既存record、Checkpointを変更していない。

R1具体的Hostには、Implementation inputに提供されたWorktree IDをlifecycle発行能力へ、branch／branchNameを実Worktreeの `git symbolic-ref --quiet --short HEAD` へ照合する拒否を追加した。不一致は内容観測・channel作成・process開始より前に拒否する。C1が現行の異なるidentityを送る場合は実装を進めず、共有契約の接続が必要である。

### 最小public helper案

提案であり、Protocol／CP Sourceは未編集。最初に返したcommon配置案を、同期Runner lifecycleを維持するServer／Runner用public entrypointとして次の2 Pathへ具体化した。

- Protocol `src/runner-api/task-worktree-identity.ts`: 同期pure helper、入力の実行時検査、固定SHA-256規則。
- Protocol `src/runner-api/index.ts`: `@awop/protocol/runner-api` から型とhelperを公開export。

```ts
type RunnerTaskWorktreeIdentityInput = Readonly<{
  taskId: string;
  repositoryRunnerBindingId?: string;
  projectId: string;
  repositoryId: string;
  runnerId: string;
  ownerUserId: string;
  normalizedRemote: string;
  baseBranch: string;
}>;
type RunnerTaskWorktreeIdentity = Readonly<{
  taskToken: string;
  bindingToken: string;
  worktreeId: string;
  branchName: string;
}>;
declare function deriveRunnerTaskWorktreeIdentity(
  input: RunnerTaskWorktreeIdentityInput,
): RunnerTaskWorktreeIdentity;
```

helperはHost Path、worktreeRoot、Session／Generation、Commit、時刻、permissionを入力にしない。正規化済みopaque IDとcanonical remote／baseBranchを実行時検査し、NULを含む入力や未知fieldを拒否する。返却値は名前の導出であり、Binding認可やWorktree能力の発行ではない。P1 Workflow root／trace形状を変更する必要はない。

C1はSTART transactionで既に取得する情報から入力を組み立てられる。

| Helper字段 | C1の正規情報 |
| --- | --- |
| taskId／projectId／repositoryId／runnerId | 認証済みSTART identityと対応するDB record |
| repositoryRunnerBindingId | `repositoryBinding.repositoryRunnerBindingId` |
| ownerUserId | `runner.ownerUserId`。authorizedByUserIdへ読み替えない |
| normalizedRemote | `repository.repository.normalizedIdentifier` のcanonical値 |
| baseBranch | `repository.repository.baseBranch` |

GitHub remoteはRunnerの現行規則では小文字の `owner/repository`、他hostはhostを保持する。生URLやcaseの異なる値をそのままhashしない。両consumerで現在のcanonical値が同じであることをfixtureで確認する必要がある。

次の最小consumer接続はC1の `task-workflow-production-input.ts` がhelperのbranchName／worktreeIdをSTARTへ設定し、Runnerの `src/repository/task-worktree-lifecycle-support.ts` が同じhelperを使ってローカルworktreeRootへ既存worktreeIdをjoinする形になる。後者はこの調査時点ではScope外だった。後述の追加Scopeで公開P2 helperへ移管した。共有移管時にはlegacyのBinding ID省略も空文字として扱い、既存token長・field順・prefix・UTF-8をbyte単位で維持するgolden fixtureが必要である。既存branchをrenameしたりCheckpointを新規則へ書き換えたりしない。Binding変更でidentityが異なる場合は既存reuse拒否を維持する。

### 変更Pathと局所検証

今回の拒否修正はRunnerの次の5 PathとこのReport。

- `src/runtime/cli-adapters/local-cli-adapter.ts`
- `src/runtime/task-workflow-dispatch.ts`
- `src/runtime/task-workflow-host.ts`
- `tests/unit/awop-04-13-runner-workflow.test.ts`
- `tests/integration/awop-04-13-runner-workflow.test.ts`

型検査・compile・差分検査が成功した。今回追加した変更境界のUnit 7件とIntegration 1件、計8件が成功した（失敗・skipなし）。修正前にはClaudeの3工程で期待した拒否が起きないことを再現した。実WorktreeのIntegrationでは、3工程でchannel未作成、C1形式のbranch／Worktree ID不一致の拒否、実identityに一致するprepareの成功、既存branchの維持を確認した。実Claude／Codex processは呼んでいない。

```sh
node --test --test-concurrency=1 \
  --test-name-pattern='read-only .* (Claude|Codex)|Claude Implementation remains|inconsistent START worktree identity' \
  .test-dist/tests/unit/awop-04-13-runner-workflow.test.js \
  .test-dist/tests/integration/awop-04-13-runner-workflow.test.js
```

既存成功テスト全体は再実行していない。共有helperのProtocol実装・public import・consumer移管、実AI CLI、Production OS、CPのDB結合／DONEは未確認。Branchは引き続き `coordination/initial-analysis-progress-20261006`。他者差分、Protocol／CP／Spec／Ticket／Summary、Commit／Push、外部接続、Session操作は変更していない。


## Coordinator Review followup: Host-owned Result ID

HTTP外側Result IDとValidation／Evaluatorのdomain Result IDの結合不整合を修正した。外側の既存ID規則を変更せず、`runnerTaskResultId(operationId)` へ集約した。

```text
resultId = "result-" + sha256(UTF-8(operationId)).hexLower.slice(0, 48)
```

- PromptはこのHost-owned IDを示し、Validation／Evaluationのdomain `resultId` と、Validation root resend aliasesに使用するよう指定する。発行Commandのtrace operationIdと受理済みValidation参照は変更しない。
- 専用channel requestにはHostが導出した `resultId` を加える。Validation driverはrequest nonce／Command digestに加え、このIDと発行operationの対応も照合する。出力時点で `resultId/resendId/resendIdentifier/operationId` のroot aliasesを同じ値にする。Root `operationId` はVerifierのResult／resend aliasであり、P1 traceのCommand operationIdとは別である。
- 具体的HostはP1 stage／trace・privacy等を検査してから、Validation／Evaluationの今回のroot IDだけを付与する。提供されたValidation aliases同士が矛盾する場合は拒否し、矛盾を消すための上書きは行わない。整合する自己申告IDは今回のHost IDへ正規化する。Evaluator input内の受理済みValidation Result ID／resend aliases等は再帰的に書き換えない。
- dispatcherの結果検査、Journal保存／復元、HTTP送信は今回のHost IDとの一致を要求する。不一致の旧Journal Resultを、新IDへ書き換えて再送する処理は追加していない。
- HTTP envelopeも同じ関数を使う。同operationの再送でIDは変わらず、次工程の別operationでは別IDになる。Explore／Implementation／Supervisorに、domain契約が認めないResult ID fieldを追加していない。

C1のValidation／Evaluatorの外側・domain ID一致ガード、およびEvaluatorの受理済みinput照合は変更していない。Protocol P1形状も変更していない。

### 変更Pathと検証

- `src/runtime/task-workflow-results.ts`
- `src/runtime/task-workflow-host.ts`
- `src/runtime/cli-adapters/task-workflow-prompt.ts`
- `src/transport/task-transport-http.ts`
- `tests/unit/awop-04-13-runner-workflow.test.ts`
- `tests/integration/awop-04-13-runner-workflow.test.ts`
- このReport

`npm run typecheck`、`npm run test:compile`、差分検査が成功した。修正前には旧domain ID／矛盾aliasesを拒否しないこととPromptにHost IDがないことを5件で再現した。修正後は変更境界のUnit 14件と実process Integration 2件、計16件が成功した（失敗・skipなし）。

```sh
node --test --test-concurrency=1 \
  --test-name-pattern='result identity|Verifier resend operation alias|domain validation failure|VALIDATION uses|EVALUATION uses' \
  .test-dist/tests/unit/awop-04-13-runner-workflow.test.js \
  .test-dist/tests/integration/awop-04-13-runner-workflow.test.js
```

実process結合では成功・失敗の両Validation driverを実行し、Host読取・正規化より前の専用fileでもID／全aliasesが揃うことを確認した。通常Claim／HTTP送信の外側・domain ID一致、503再送の完全一致、Journal保持、次工程の別IDを検査した。Resource Gateは従来通り実probeを使い、OS能力は従来のtest-only process fixtureである。

Evaluatorの検証はHost-owned root ID付与、受理済みValidation参照の保持、実HTTP claim-loop factoryによるenvelope投影とJournal再送まで。実Evaluator CLI、C1の正式domain validator／DB受入、Production OS、DONEは未確認。既存成功テスト全体は再実行していない。

### P2 consumer移管の状態

Result ID修正の返却時点では `src/repository/task-worktree-lifecycle-support.ts` の最小追加Scopeを受領し、P2 Artifact配置通知待ちだった。配置後のconsumer移管と検証結果は次節に記録する。既存branch／Worktree／Checkpointの変更は行っていない。Protocol Source、C1ガード、Ticket／Summary、Commit／Push、外部接続、Session操作は行っていない。


## P2 Artifact配置後: Runner consumer移管

公開 `deriveRunnerTaskWorktreeIdentity(input, sha256)` を `@awop/protocol/runner-api` から実importし、`src/repository/task-worktree-lifecycle-support.ts` の名前導出を移管した。SHA-256 portはRunner Sourceに固定した `bytes => createHash("sha256").update(bytes).digest("hex")` を渡す。wire inputのcallback、Type-only import／cast、cross-repo Source importは使っていない。

Protocolが採用したhash port引数は、同期Runner lifecycleとBrowser-importableなProtocolの両方を維持する正式APIである。先のhelper案にあった1引数形状はこの正式APIで置き換わる。

Coordinator保持Artifactは `dist/workflow-protocol-artifacts/p2-d439db02/package`。Runnerへ配置されたmoduleを実測した。

| Module | SHA-256 |
| --- | --- |
| P2 `task-worktree-identity.js` | `d439db0295daefb9403cf6abbb112b2d8a113b47ad95446264c257d389d50e49` |
| P1 `task-workflow-contract.js` | `883fc4eb1a5fdeee8d585cc933a68d05783cffacb1662e786ad7ef05f19cf450`（不変） |

Caller調査の結果、`bindingFingerprint` はLifecycle.prepareのBinding／Repository root照合に必要なので残した。`digestToken` は名前導出では新helperに置き換わるが、Lifecycle moduleからre-exportされる既存公開primitiveとして残し、任意stringをUTF-8 SHA-256・先頭32桁へする既存挙動を維持する。公開token長／prefix定数も削除していない。ローカルPathのjoin、root containment検査、返却field順、Worktree能力の発行と既存reuse拒否も維持する。

変更Pathは `src/repository/task-worktree-lifecycle-support.ts`、許可済みUnit／Integration各1fileとこのReport。Protocol／CP Source、package／lock、既存Runtime Branch／Worktree／Checkpoint、Ticket／Summaryは編集していない。Commit／Push／外部接続／Session操作は行っていない。

### Goldenと変更境界検証

移管前のRunnerから固定したgolden値を、公開P2 helperと移管後Runnerの両方に照合する。

| Fixture | taskToken | bindingToken |
| --- | --- | --- |
| Binding IDあり | `3857b2ea06eeb33f9e4daf37cb0e0fcc` | `8a09a4df737c1d2b9ca6ec895bf9bde3` |
| legacy Binding ID省略 | `3857b2ea06eeb33f9e4daf37cb0e0fcc` | `57b222ddfb0bbc246953d0821cc29102` |
| Unicode Task ID／slash付きbaseBranch | `a53911b09b92d9bcd0c333e8113bd766` | `acf08b1103de645a657bb12ff398974b` |

branchName／worktreeId／root相対Pathを移管前のliteralへ照合し、legacyのBinding ID省略と明示undefinedが同じ値を生成すること、残したprimitiveの出力、公開helperの実行時入力拒否を検査した。

実Integrationは移管前goldenのbranch／Pathで既存Worktreeを作ってから、移管後Lifecycle.prepareが2回とも `REUSED` を返すことを検査する。新branchへrename・再作成せず、Worktree ID／branch／Path／HEADを維持し、保存済みCheckpointのGit部分のfile bytesと再観測JSONが完全一致することを検査する。ProductionのCheckpoint全体復旧・再接続の受入を追加実証するものではない。

`npm run typecheck`、`npm run test:compile`、差分検査が成功した。Golden／primitive／public helper拒否のUnit 5件と既存Worktree再利用のIntegration 1件、計6件が成功した。Integrationの最初の実行はfixtureのtemporary Path aliasと正規Pathの比較で失敗したため、fixture rootをrealpathへ揃えた。RuntimeのPath処理は変更せず、このIntegration 1件だけを再実行して成功した。既存成功テスト全体は再実行していない。

```sh
node --test --test-concurrency=1 --test-name-pattern='P2 consumer' \
  .test-dist/tests/unit/awop-04-13-runner-workflow.test.js \
  .test-dist/tests/integration/awop-04-13-runner-workflow.test.js
# Fixture Path修正後は成功済みUnitを繰り返さずIntegrationだけを確認
node --test --test-name-pattern='P2 consumer reuses' \
  .test-dist/tests/integration/awop-04-13-runner-workflow.test.js
```

R1のP2 consumer移管はSourceと公開Artifactで検証済み。C1とのDB結合、Checkpoint全体の復旧、Production OS／実AI／DONEの受入は引き続き未確認。正式package／lockへのP1／P2固定依存統合はCoordinator側の受入工程であり、今回変更していない。


## R1継続: Evaluator PASS後のIMPACT_REVIEW

C1の `task-workflow-production-continuation.ts`／`task-workflow-production-input.ts`、`supervisor-impact-draft.ts`／`impact-map-contract.ts` と、context生成元の `task-impact-workflow-prisma.ts` をread-onlyで照合した。

C1はEvaluator PASSの受理receiptを再発行し、未VerifiedのPlanned Impactがある場合に `SUPERVISION/purpose=IMPACT_REVIEW` を発行する。inputは `impactContext`、受理済み `evaluationResult`、その `sourceResultId` に加え、全SUPERVISION共通の `replanContext` を保持する。outputはちょうど `{supervisorResult}` で、内側Draftは `schemaVersion/nodes/edges/unconfirmedItems` のみ。C1が正式association契約へ接続し、Map／Node／Edge／scope検査、receipt再発行とPlanned-to-Verified受入を所有する。Runnerはこれらを代行しない。

### 最小接続

- PromptにIMPACT_REVIEW専用の閉じたoutput例を追加し、発行contextの関連Node、base Map、analysis scope、Evidenceを使うことを指定した。Source変更、Map identity／Verified Impact／Finalizer／Checkpoint proofの追加は禁止する。Codexのread-only引数と結果channel限定出力を維持し、強制能力未提供のClaudeは従来通り拒否する。
- carrier検査は閉じたinput／impactContext／workflowVerification／replanContextのfieldを保ち、現在Project／Repository／Task／Task Plan／Execution／Contract／Generationと受理済みValidation／Evaluator IDを照合する。EvaluatorはPASS、sourceResultIdはその受理済みIDへ一致させる。これらはserver-selected dataであり、Runnerの受理capabilityやP3 proofとして扱わない。
- Resultは外側 `{supervisorResult}` と内側Draftの4field、schemaVersion／array形状・上限を検査し、server-owned Map identity、余分なResult ID、Verified Impact、Checkpoint proof等を拒否する。正式なNode／Edge語彙、関連Map／scopeの意味検証をRunnerへ複製していない。P1のbounded JSON／trace照合／privacy境界を維持する。
- Hostは受理済みEvaluation inputとimpactContext.workflowVerificationに共通するbase Commit／contentIdentifierを既存の信頼済みWorktree観測へ結ぶ。prepare時と結果読取時に内容を照合し、レビュー中変更・安定性fingerprint不一致を拒否する。Contextの自己申告だけで現在のSource一致を成立させない。Manual Integrationの内容digestを使い、Checkpoint digestと混同しない。
- 今回のHTTP Result IDは既存のHost-owned operation hashを使う。SUPERVISIONのdomain outputへResult IDを追加せず、input内の受理済みValidation／Evaluator参照を変えない。Journal保存／復元とHTTP再送でcarrierを保持する。

### 変更Pathと検証

変更は次のRunner PathとこのReportだけ。

- `src/runtime/cli-adapters/task-workflow-prompt.ts`
- `src/runtime/task-workflow-results.ts`
- `src/runtime/task-workflow-host.ts`
- `tests/unit/awop-04-13-runner-workflow.test.ts`
- `tests/integration/awop-04-13-runner-workflow.test.ts`

`npm run typecheck`、`npm run test:compile`、差分検査が成功した。修正前には専用Prompt欠落と閉じたcarrierの拒否不足を5件で再現し、修正後は変更境界のUnit 7件／Integration 1件、計8件が成功した（失敗・skipなし）。

```sh
node --test --test-concurrency=1 \
  --test-name-pattern='IMPACT_REVIEW|result identity SUPERVISION' \
  .test-dist/tests/unit/awop-04-13-runner-workflow.test.js \
  .test-dist/tests/integration/awop-04-13-runner-workflow.test.js
```

検査対象は専用Prompt、余分なroot field／Map identity拒否、accepted参照不一致拒否、dispatcher／Journal保持、実HTTP claim-loop envelopeと再送の一致。実Worktreeの具体的Hostでは、発行context／Result IDをchannelへ保持し、read-only argvと変更のないDraft読取、レビュー中Source変更の拒否を確認した。実AI processは呼んでいない。

Protocol／CP／他者Fixture／package／lock／Ticket／Summaryは変更していない。既存Branch／Checkpointを変更せず、Commit／Push／外部接続／Session操作も行っていない。P3の独自proofは実装していない。Production OSはADR通りDISABLED。C1のDB association受入／Verified Impact／SnapshotからDONEまでと、実AI／Production隔離は未確認。既存成功テスト全体は再実行していない。
