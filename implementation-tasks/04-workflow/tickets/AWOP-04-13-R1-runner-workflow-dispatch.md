# AWOP-04-13-R1: Runner工程実行と構造化結果の通常経路接続

- 状態：DONE
- 優先度：P0
- 見積もり：5人日
- 対応要件：`requirements/04-workflow.md` 7.3〜7.9、`requirements/05-local-runner.md` 8.4、8.6〜8.7
- 対応AC：AC-02、AC-08、AC-16、AC-19
- 親チケット：AWOP-04-13
- 依存：AWOP-04-13-R0
- 所有Repository：`awop-runner`

## 目的

Taskの実工程と構造化結果を通常Runner経路へ接続し、検証済み内容だけをFinalizerへ引き渡す。

### 現在の未達：V1 Finalizer内容識別子（2026-10-09）

V1 iteration03のnormalは実4工程、結果受理、Verified Impact、ACTIVE Snapshot、Finalizer COMMIT claimまで通過したが、実Runner Finalizer ResultがSUCCEEDEDにならない。Scope内で原因を非DBの実Git／Worktreeで特定し最小修正する。新Map取得やOS有効化は追加しない。V1共通FixtureとCP Sourceはworker-1／ペイン5が担当するため編集しない。

CoordinatorのSource照合ではtask-workflow-host.ts observeTaskWorkflowContentは基準Commitからの変更FILEだけをcomputeManualIntegrationContentDigestへ渡す。一方、finalizer/process-ports.ts observeWorktreeは全Git entryのmode/path/blob objectDigestをawop-git-content-v3でhashする。Snapshot.contentIdentifierをFinalizer.contentDigestへそのまま渡す現経路で一致するか、同一実Worktreeの非DB再現で確認する。これは候補であり、Fixture safe-stopのreasonCodeと実観測で確定する。検証中変更・mode／削除／未追跡・Git add前後／Commit前後を既存ガードで拒否・安定確認し、期待digestを実測値へ勝手に差替えて成功にしない。

最小の共通識別子または既存Portの接続が必要なら、関数・変更Path・Contract互換条件を先にReportする。公開Protocol／CP変更をこのTicketへ拡張しない。既存Taskless初期Supervisor／R3 Source／Requester P5を変更しない。成功済み無関係な全体Testを反復せず、変更境界の実Git正負・型・Lintを確認する。V1用Task runtimeは既存dist/continuity-r1-impact-artifactを全hash保持した新Artifactへ修正moduleだけをoverlayし、RequesterとProtocolは既存固定のまま、manifestとSourcehashを返す。CoordinatorがV1へ渡し最終受入する。

#### 同一Worktree再現後のCoordinator確認

worker-2の実Git回帰が0 pass／1 failで、Host変更manifestとFinalizer全entry v3 hashの不一致を再現した。V1側の独立非DB診断もFinalizer SAFE_STOP／SNAPSHOT_MISMATCHを確認した。Lifecycleの基準CommitとHostの信頼済み観測能力をローカルBindingに保持し、FinalizerのWorktree／index／Commit照合を同じ内容定義へ接続する変更案をこのScope内で進めてよい。公開Protocol／CP／Task入力へ新しいPathや自己申告digestを追加しない。観測能力は現在のLifecycle capabilityと固定基準Commitに束縛し、Callerの期待値を実測値で上書きしない。共通helperが必要な場合はsrc/repository/task-content-observation.tsへ既存観測を最小抽出して使い、低層Git portから高層Runtime workflowへ依存させない。既存Snapshot fence、前後の内容実測、Git mutation後の同一性、変更された内容／mode／削除／未追跡の拒否を維持する。未公開内部の不要な互換fallbackを足さず、既存公開／永続Contractへの影響をReportする。

### ペイン5への独立補助割当：P5 Plan ConsumerとRequester Artifact

利用者が指定した追加ペイン5が、以下の今回Scopeだけを担当する。割当・Ticket状態更新・回収・最終受入・Session操作は唯一のCoordinatorが所有する。既存R1工程実装とペイン7のR3変更を保持する。C1／C5／C6のCP Source、R3のCheckpoint／Task ingress／HTTP／Journal／Host／R2 Testは読取りだけで変更しない。

今回のWrite Scopeはsrc/runtime/cli-adapters/approved-plan-context.ts、tests/unit/approved-plan-runner.test.ts、tests/fixtures/approved-plan-provider.ts、docs/dev/task-workflow-runner-approved-plan-20261008.md、dist/continuity-intake-p5-artifactだけ。追加adapter Sourceが必要なら最小Pathと理由をCoordinatorへ返し、既存の広いR1 Scopeへ自動拡大しない。

利用者の最新指示により今回の補助は最低限の局所動作に限定する。新Map取得機構、Context carrier追加、local-cli-adapter.ts、CP／Protocol／R3の編集、R1全体受入へ拡張しない。未提供の現在Map／beforeState根拠は具体的な不足としてReportへ残す。今回の完成条件は、有効な認証済み入力として渡されたP5 plannedImpactの保持・結果返却、捏造禁止を含む生成指示、近い正常・拒否テスト、更新Requester Artifactである。実Map根拠の通常提供や一連DONEの成立とは区別する。

未達ACは、P5の公開plannedImpactがRequesterの正規承認済みPlan生成指示・provider結果・公開parserで保持されること、正常Planおよび別Project／Evidence欠落／改変Contract／不正Stateの拒否、更新Requester Artifactから実public importと結果生成が成功することである。APPROVED_PLAN_INSTRUCTIONに9項目の閉じたplannedImpact形状と、現在の認証済みMap／State／Evidenceからのみ生成する制約を加える。任意Pathから意味・Node ID・Map Versionを推定せず、Contract ScopeやGoalを拡大せず、不足を架空値で補完しない。既存approvedPlanContextのMap根拠不足は読取りで事実をReportするだけとし、今回の補助で取得機構を追加しない。外部AI／サービス／OS有効化は行わない。

P5はDONE。Protocol正規Artifactはprotocol Worktreeのdist/approved-plan-impact-p5-attempt01（63file、manifest SHA-256 2e51676a6c1b27868f376d0207654b8878223e2df2003035ff6b482c1ca60dfb）。Runnerの実node_modulesへ配置・全file hash・public import確認済み。追加ペインがProtocol Source／依存を変更する必要はない。

Requesterの保持済み基盤はrunner Worktreeのdist/continuity-intake-context-artifact/runtime（155module）、兄弟.test-dist/tests/fixtures/request-context-reader.js。Task runtimeはdist/continuity-r1-impact-artifact（manifest SHA-256 b547dd2cd6cd063ce9b747985b4b4b52eb931e5edbc3033c1243c2554e6c91af）を引続き保持する。今回の新Requester Artifactはdist/continuity-intake-p5-artifact/runtimeと兄弟.test-distの同helperに作り、全payload file hash・変更Source・使用P5契約をmanifestへ記録する。既存Artifactを上書きせず、全Consumer受入まで削除しない。必要依存を含む新scoped compile、または旧保持Artifactと今回compiled Consumer差分の明示的構成を使い、ペイン7の編集中Sourceを新Task runtimeへ混ぜない。npm run build／test:compileで共用dist／.test-distを削除しない。

正常・拒否の対象Test、型、lint対象がある場合のlint、diff、Artifact公開importとRequester結果生成まで一つの作業で継続し、途中compileやSnapshot作成だけで返さない。成功済み全体Testを反復しない。完成Reportは指定文書にSource Path／結果／Artifact manifest／V1への引渡し／未達をまとめ、Coordinatorへ通知する。R1全体DONEや製品OSの実証を主張しない。

通常RunnerのTask受領からWorkflow工程を実行し、構造化Evidence／検証／Evaluator／Supervisor結果を安全に保持・送信し、Control Planeの正式状態への継続を可能にする。

## Coordinator最小受渡し修正 2026-10-09

利用者がRootへ直接小修正を明示したため、src/transport/task-transport-http.tsでreviewSnapshotIdを統合確認Commandだけ許可するguardを修正。既存claim-loop Unitを4入力へ拡張し1pass、全test型検査PASS。最新checkpoint Source差分は固定Artifactへ混入せずcompiler生成guard4節だけを保持Runnerへoverlay。dist/continuity-r1-review-snapshot-artifact／dist/review-snapshot-transport-validationを保持し、前Artifactを削除しない。manifest 05828a949d480b7ec5da5485e38c5553f4d2395b68ea7aff00a2a5dbdb282858、155payload hash一致。最終正常DBはV1 iteration22が担当。

## Write Scope

- `dist/continuity-r1-review-snapshot-artifact`
- `dist/review-snapshot-transport-validation`

- `src/transport/task-transport-http.ts`
- `src/execution/runner-task-ingress-contract.ts`
- `src/execution/runner-task-ingress-parsing.ts`
- `src/execution/runner-task-ingress.ts`
- `src/execution/runner-task-ingress-durable.ts`
- `src/runtime/main.ts`
- `src/runtime/remote-cancel-production-host.ts`
- `src/runtime/cli-task-coordinator-state.ts`（工程Commandと受領ClaimのEvent相関だけ）
- `src/runtime/cli-task-coordinator.ts`（必要な同Task／Executionの相関検査だけ）
- `src/repository/task-worktree-lifecycle-support.ts`（P2共有helperへの導出移管だけ）
- `src/runtime/task-workflow-host.ts`（通常Owner CLIの具体的なprepare／Result読取adapter）
- `src/runtime/cli-adapters/local-cli-adapter.ts`（Task工程の既存Owner選択adapter再利用に必要な狭い変更だけ）
- `src/runtime/cli-adapters/runner-owner-cli-composition.ts`（通常Owner選択と工程Hostの接続だけ）
- `src/runtime/task-workflow-dispatch.ts`
- `src/runtime/task-workflow-results.ts`
- `src/finalizer/process-ports.ts`（V1内容識別子照合に必要な既存Portの最小変更だけ。変更案を先に返す）
- `src/finalizer/task-worktree-binding.ts`（同上。Worktreeの既存由来を保つ）
- `src/finalizer/git-finalizer.ts`（同上。安全停止やSnapshot fenceを緩めない）
- `src/repository/task-content-observation.ts`（既存HostとFinalizerの内容観測を共有する最小抽出だけ）
- `tests/unit/finalizer-process-ports.test.ts`（内容観測の変更境界だけ）
- `tests/integration/runner-finalizer-production.test.ts`（同上。実Gitの必要な正負だけ）
- `src/runtime/cli-adapters/task-workflow-prompt.ts`
- `tests/unit/awop-04-13-runner-workflow.test.ts`
- `tests/integration/awop-04-13-runner-workflow.test.ts`
- `docs/dev/task-workflow-runner-implementation-20261008.md`（追加Codexの返却Report）
- `dist/continuity-r1-finalizer-content-artifact`（旧固定155payloadのうち3moduleだけoverlayする保持成果物）

## 対象

- [x] P1正式Ticketで固定したworkflow wire recordを通常Task Command／Result変換に接続し、process kindと工程を区別する
- [x] Explore／Implementation／独立Validation／Evaluation／Assignee Supervisorを現在のOwner選択CLIとWorktree能力に結び、既存のcredential／provider permission／resource／egress／process stopを保つ
- [x] Structured outputを現在のTask／Execution／Contract／Commandへ照合してworkflow outputへ保存し、safeResult／Journal再送でEvidenceを落とさない
- [x] 同じTaskの追加判断・失敗・再計画はCLI／Supervisorへ返し、利用者の承認をRunnerが代行しない
- [x] Installed実行境界が提供されていない場合の具体的な不足を検証し、既存のfail-closedを保ったまま必要な正規composition接続を行う

## 対象外

- Test-only VM capabilityをProductionと呼ぶ変更、無制限のhost spawnへのfallback、認可／署名／隔離／egress／停止ガードの緩和、秘密値の送信
- Protocol／Control Plane／Native VM Source、DB、外部接続、実AI CLI／Provider呼出し、配布／署名／公証、Commit／Push、既存dirty差分の破棄
- 未検証のVM Guest／Host Artifactを成功Evidenceとすること。正規のProduction OS境界を新規開発する必要があれば、具体的な欠ける能力と最小Scopeをfollowupとして返す

## 受け入れ条件

- [x] 通常Claim loop→Task ingress→工程dispatcher→構造化Result→HTTP送信でworkflow Evidence／traceが保持される
- [x] 終了コード0でもdomain Result欠落／不正／旧identityでは受理可能Resultを生成しない
- [x] 結果再送とJournal round-tripで構造化Evidenceが一致し、工程を二重実行しない
- [x] 別本人／Task／Execution／Contract／Session／Generation、Worktree／Scope逸脱、未承認の追加判断を拒否する
- [x] 独立Validation失敗・Evaluator不合格は再計画／待機として返り、未検証のFinalizerを実行しない
- [x] 実processによる局所結合が成功し、未接続Production OS境界／実AIサービスの未確認を明示する

## 検証

### ペイン5最小補助のCoordinator確認

指定Reportとapproved-plan-context.tsの生成指示／公開parser／承認Repository・Contract／Plan Evidence照合を確認。変更境界9件と保持Artifactからの正常Plan・再送3件、scoped型／diff成功Evidenceを採用した。dist/continuity-intake-p5-artifactの全222payloadをmanifestへhash・bytes照合し一致、manifest SHA-256 bd2f48bf77641450c3a2be1492cc874e0cba16ad80f7858237ab9b6f6605583c。補助Scopeは受入済み。通常承認ContextのMap／意味beforeState欠落は未達として保持し、任意Context／推定Stateで補わない。R1全体・一連DONEの受入と区別する。

- [x] 対象Unit、HTTP Claim／結果投影／Journalと実processのIntegration、Runner型検査、差分チェック

## 実行Context

追加Codexペインが担当するRuntime実装Ticket。唯一のCoordinatorはAWOP Agentsペイン。作業先はTooling所有runner Session Worktreeの `coordination/initial-analysis-progress-20261006`。Ticket・要件・調査文書は読み取り専用。通常Checkoutの既存変更は勝手に上書きしない。P1固定Contractを先行利用し、Protocol artifact配置後の実import／型／結合まで受入しない。R0／X0／V0を根拠として最小接続を選び、内部手順の再承認を利用者へ求めない。

## 追加Scopeと工程Eventの相関

後続工程のCommand operationIdを初回Claim operationIdと同一視しない。上記CLI coordinator/stateの狭い変更を許可する。同じTask／Execution／本人／Runner／Session／Generationと認証済み工程Commandを照合してから、対話Sessionの受領identityへ配送し、元の工程Command／operation identityを保持する。別Task／ExecutionのEventや単なる未知Operationを許可するように照合を弱めない。Resource Gateの実測不能と正規Production OS boundaryの不在は成功に読み替えず、接続部分と実processの成立範囲を正確にReportする。

## 通常Hostへの具体的な配線

workflowHostを任意注入できるinterfaceだけにして通常compositionでは常に未提供とする状態は、接続完了ではない。既存のOwner CLI選択・Task Worktree能力・P1入力を使う具体的なprepareとboundedな構造化結果読取を上記最小adapterで提供し、通常Installed compositionへ接続する。promptだけを付ける、Raw stdoutを無条件にJSON化する、Task入力にHost Pathを選ばせる方式は採らない。Task／Execution／Operation／nonceと許可されたWorktree内の結果channelを照合し、旧ファイル・symlink・サイズ超過・secret／絶対Pathの混入を拒否する。工程実行自体は既存TaskExecutionBoundaryを通し、未提供Production OS／Resource／Credential／Egress Gateは従来通り実行を拒否する。このSource接続はOS隔離の証明や本番有効化とは区別する。

## Coordinator Review:内容識別子の実測

具体的HostのValidation driverはCommandのcontentIdentifierをそのままResultへコピーしており、実際に検証したWorktree内容との一致をまだ確認できない。Implementation出力のAI自己申告digestも実測で照合が必要。基準Commitと対象内容について既存Finalizer／manual-integration-verificationのdigest定義との整合を調査し、R1 scope内のHost／dispatcherで信頼済み読取観測へ接続する。異なる内容・検証中変更・channel metadata混入を拒否する。既存Checkpoint digestが別algorithmなら混同しない。必要な既存Git port拡張は最小Path／関数を先にReportする。自己申告digestだけでSnapshotを進めない。

Read-only工程の追加確認: Codexはread-only引数を設定しているが、ClaudeはpromptだけでSource変更禁止を伝える形になっている。OS／Worktreeの書込能力でEXPLORE／EVALUATION／SUPERVISIONのSource read-onlyを強制できるか既存境界と照合し、未提供ならその工程をfail-closedとする。promptや実行後の自己申告だけを強制境界の証明にしない。結果channelへの限定writeはSource write権限と区別する。

## Result IDの結合不整合

Runner HTTP transportは外側resultIdをresult-<sha256(operationId)先頭48桁>で生成するが、Validation driverはdomain resultId=validation-<commandId>を生成する。C1は外側resultIdとdomain resultIdの一致を必須とするため、現形状では実RunnerのVerifier結果が拒否される。EvaluatorのAI生成IDにも同じ問題がある。R1でHost-ownedな安定Result identityを通常Prompt／driver／domain結果／HTTP envelope／Journal再送へ一貫して適用し、C1の同一identityガードを弱めない。ValidationResultのresend aliasesも矛盾させず、CPの受理済みResult参照を維持する。

## Coordinator Phase 1 2026-10-09

[統合後の結果](../../../archive/handoffs/task-workflow-phase1-delivery-20261009.md)に正常DB1pass／0fail／0skip、公開確認HTTP200／DONE、所有schema cleanup、Protocol依存と次フェーズの範囲を記録した。既存ローカル差分を保持して各Repository本体へ反映した。旧全機能ACと進行中attemptの状態を今回の結果へ偽装しない。
