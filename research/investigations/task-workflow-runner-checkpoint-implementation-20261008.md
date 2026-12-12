# AWOP-04-13-R2 Runner Host Checkpoint Receipt

## 実装範囲

Runner Session Worktreeの既存R1差分を保持し、R2の許可Pathだけを追加・変更した。Branchは`coordination/initial-analysis-progress-20261006`。Protocol、CP、他者Fixture、Ticket、Summary、Runtime Task JSON、package／lockは編集していない。Commit／Push、外部接続、VM・Installed service操作は行っていない。

| Path（Runner Repository相対） | 変更 |
| --- | --- |
| `src/runtime/task-checkpoint-host.ts` | Binding／Git／Journal観測、実save・read-back、Host発行Receipt、保存済み停止結果からの復元 |
| `src/runtime/remote-cancel-production-host.ts` | 未知値factoryを具体的Host producerへ置換。既存Owner選択resolver・Session・CheckpointStore・Journalへ通常注入 |
| `src/execution/runner-task-ingress.ts` | 認証済みCommand identityをLease-loss保存へ保持。保存後の同一safe-stop結果への関連付けとdurable復元 |
| `src/execution/runner-task-ingress-contract.ts` | 上記内部portとidentity carrier |
| `src/execution/task-execution-contract.ts` | 公開P4型の専用Receipt carrier |
| `src/execution/runner-task-ingress-durable.ts` | Host発行ReceiptだけをJournalへ保存。公開parserによる候補検査 |
| `src/transport/task-transport-http.ts` | 専用`payload.checkpointReceipt`と停止Envelopeの照合。Receipt追加後に外側payloadDigestを計算 |
| `tests/unit/awop-04-13-host-checkpoint.test.ts` | Task JSON、能力欠落、期限、Runner／Session不一致の拒否 |
| `tests/integration/awop-04-13-host-checkpoint.test.ts` | 実local Git・CheckpointStore・Journal、停止・ACK喪失・再送の変更境界検証 |

## 発行順と信頼根拠

`private$handleLeaseLost`が既存受領を停止し、認証済み工程CommandのcommandId／operationIdを保存contextへ渡す。Hostは既存Owner管理のRepository Binding resolverからWorktree capabilityを取得し、LifecycleのProject／Repository／Task／Runner／Owner／Bindingと実Pathを照合する。Task payloadのPathを選択しない。

既存`observeTaskWorktreeGit`の実観測を保存前に二度比較する。同期Git観測はHostのWorker threadへ分け、期限timerのevent loopを塞がない。UNKNOWN、基準Commit／Branch／Worktree不一致は拒否する。既存Checkpoint formatを維持し、Command履歴を同Task／Execution／Session／Generationの実Journalからcompleted／pending／unconfirmedExternalへ分ける。終端結果が不足するoperation、UNKNOWN、現在実行中のoperationを完了済みと推定しない。Task Contractの追加共有形状は作らず、既存kindと発行済み工程情報をCommand履歴に保持する。

`CheckpointStore.save`の戻り値と物理fileのread-backを`validateCheckpointRecord`でchecksum検査し、予定record・read-back・保存後Gitを照合する。成功入力をHost内部WeakMapで保持する。入力JSONのコピーやTask自己申告は保存成功能力にならない。Lease-lossの既存30秒deadlineと残り停止graceを維持し、遅れた観測・保存を成功へ昇格しない。保存失敗でも既存process停止を試行する。

既存ExecutionBoundaryが返したstartedかつINTERRUPTED／CANCELED／TIMED_OUT、SAFE_STOP、保持resourceなしの結果だけに関連付ける。停止後にも物理recordとGitを照合する。失敗はReceiptなしの停止結果として残す。Receiptを持つResult自体をHost WeakMapへ登録し、durable／HTTP側でその発行能力を検査する。公開parserが受理しただけのDTO、JSON copy、Task output、castには発行能力を与えない。

ReceiptはP4の閉じた形状を使う。checkpointDigestは既存保存record checksum、worktreeStateDigestは既存Checkpoint Git digestであり、R1のImplementation contentIdentifierとは別物。checkpointIdは保存checksumと停止commandId／operationIdから安定生成する。stop.resultIdは既存`runnerTaskResultId(operationId)`を使い、同じHTTP Result Envelopeへ載せる。Receipt自身に停止Result payloadDigestを入れない。completedOperationは実終端JournalのcommandId／operationId、根拠がない場合はnull。同時刻等で最新参照が曖昧な場合もnullとし、sequenceはCP所有とする。

## 再送・破損・安全停止

Receiptを停止Resultと一緒にOperation Journalへ保存する。ACK喪失後やIngress／Host producer再作成後は保存結果を再実行せず、P4 parser、元Command identity、Journalの停止結果本文全体、保存record checksum／時刻／基準Commit／Branch、現在Binding／Gitを再照合して同じDTOを再発行する。completedOperationも保存Checkpoint履歴と実終端Journalへ戻って照合する。停止operationのUNKNOWNをSUCCEEDEDへ変更しない。

Receipt付きJournalが破損・不一致・復元不能なら受領を拒否する。同じResult IDで異なるDISABLED本文を生成して送らない。Checkpoint保存だけで停止ResultのJournal保存前に落ちた場合は、そのfileからReceiptや完了operationを捏造しない。既存Journalの未確定状態を維持する。

復元は元の認証済みSession／Generation identityとの一致に限定する。新SessionへのReceipt付け替えや再開許可は本実装に含めず、既存再接続reconcile／CPの認可判定へ委ねる。ChecksumとHost内部能力は同Host内の観測・改変検出であり、署名やServerによる全Worktree独立再構成を意味しない。

## 公開Artifactと検証

公開importは`@awop/protocol/runner-api`の`parseRunnerTaskCheckpointReceipt`／`RunnerTaskCheckpointReceipt`を使う。実配置module SHA-256は以下を確認した。

- P4: `cb67ce0d2d811a851e5461a20434ef7ffabfbed6fae77d818cf9dc7faa0d31f3`
- P1: `883fc4eb1a5fdeee8d585cc933a68d05783cffacb1662e786ad7ef05f19cf450`（不変）
- P2: `d439db0295daefb9403cf6abbb112b2d8a113b47ad95446264c257d389d50e49`（不変）

検証結果:

- `npm run typecheck`: 成功。
- `npm run test:compile`および最終差分の`tsc -p tsconfig.test.json`: 成功。手書きTestも型検査対象。
- 専用Unit 5件と実local Binding／Git／CheckpointStore／Journal Integration 1件: 成功。正常Receipt、JSON copy／Task提供Receipt、read-back改竄、停止結果本文差し替え、Command不一致、保持resource、不一致Gitを検査した。
- 最後の変更境界では`node --test --test-name-pattern='lease loss safe stop' .test-dist/tests/integration/awop-04-13-host-checkpoint.test.js`: 2件成功、失敗・skipなし。前段の6件に影響するSource変更はなく、成功済み境界を繰り返していない。
- 正常保存のcaseは実childを一度だけ起動し、開始通知待ちでLease-loss、実process groupのSAFE_STOP、503によるACK喪失、Ingress／Host producer再作成、同一HTTP本文・Result ID・Receipt・payloadDigestの再送を確認した。保存後のGit変更は受領拒否となり、別のResult本文を送らずTask再実行もしない。
- 保存失敗のcaseも実child一回だけでINTERRUPTED／SAFE_STOPを確認し、Receiptなしの同じ停止結果を再送した。両caseの停止JournalはUNKNOWNのまま。
- Resource Gateは既存Policyの実CPU／memory／timeout probeを使いENABLEDを確認した。初回はCPU probe未確認でDISABLEDとなり、成功に読み替えなかった。既存許可範囲の`cpuObservationMs=5000`へTest観測時間を変更した。CPU limit等の安全条件とProduction Sourceは変更していない。
- process fixtureは既存の開始待ちportを使い、実child終了まで開始通知を待つ。Guest結果／resource解放を架空に返すportやtest-only VMを導入していない。開始通知完了後の長時間Guest実行はこのTestの証拠に含めない。
- Runnerと仕様Repositoryの`git diff --check`、新規3 TypeScriptとReportの末尾空白確認: 成功。package／lock差分なし。

既存R1の成功済み全体検証は繰り返していない。package.jsonにLint scriptはないため、別Lintを導入していない。CIはUnitのglobと`test:integration:compiled`で今回の専用Testを収集する。

## 未確認と適用限界

通常Installed compositionのSource注入は追加したが、Installed serviceや実Guestを起動していない。Production OSのfile／credential／egress／descendant境界、Guest終了、Worktree share・Host control resource解放は未証明である。ADR 0003のProduction DISABLED／Release RELEASE_BLOCKERを維持し、test-only境界の本番昇格や隔離なしspawn fallbackを追加していない。

CPの実DB transaction、CheckpointMetadata保存、C2復旧、Finalizer／DONEまでの実結合は本Workerでは実行していない。HTTP fixtureは外部接続せず配送形状・冪等性を検査する。実Task用のHost保存経路が接続されたことと、未提供のProduction OS能力やCP受入完了を区別する。
