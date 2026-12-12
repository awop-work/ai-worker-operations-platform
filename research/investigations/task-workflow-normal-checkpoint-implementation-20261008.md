# AWOP-04-13-R3 通常Checkpoint CommandのRunner接続

## Outcomeと変更範囲

R1/R2の差分を保持して、認証済み通常CHECKPOINT／再開可能STOPをHost保存・read-back・P4 Receipt・Journal・HTTP配送へ接続した。既存Production compositionが注入する同じCheckpoint HostにnormalSource／associateNormalResultを追加したため、新しい選択経路やサービス起動は不要。Production OS DISABLEDは維持する。正式受入はCoordinatorが所有する。

Runner WorktreeのBranchは `coordination/initial-analysis-progress-20261006`。今回変更したPathは以下のみ。表にない既存差分を編集・削除していない。

| Runner相対Path | R3変更 |
| --- | --- |
| `src/runtime/task-checkpoint-command.ts` | 閉じた内部carrier、既存Task Contract validator、bounded Host IO |
| `src/runtime/task-checkpoint-host.ts` | 発行済み元工程／正規ContractのJournal照合、通常保存・自然終了根拠・P4発行と復元 |
| `src/runtime/task-workflow-dispatch.ts` | 新工程受領資格と発行済み工程の結果報告資格を分離 |
| `src/execution/runner-task-ingress.ts` | 通常Commandの認証、実保存、既存process停止、同一Result durable復元 |
| `src/execution/runner-task-ingress-contract.ts` | 既存Checkpoint Host portの通常操作context |
| `src/execution/runner-task-ingress-durable.ts` | Host終了観測／通常停止操作／P4 Receiptの保存・閉じた読取 |
| `src/execution/task-execution-contract.ts` | Host発行の自然終了観測と内部結果carrier |
| `src/execution/task-execution-lifecycle.ts` | 実終了確認後の自然終了観測発行 |
| `src/transport/task-transport-http.ts` | 通常carrierの受領、専用Receipt field、通常操作成功のHTTP投影 |
| `tests/unit/awop-04-13-normal-checkpoint.test.ts` | 閉じた入力・偽装・期限の否定系 |
| `tests/integration/awop-04-13-normal-checkpoint.test.ts` | 実local Git／Store／Journal／processとfake HTTPによる変更境界 |
| `tests/integration/awop-04-13-host-checkpoint.test.ts` | 旧R2 Fixtureの正規P1／Contract投影と有効な内容改変再送 |

`remote-cancel-production-host.ts` のR2注入はそのまま利用し、R3として追加編集していない。Protocol／CP／他者Fixture／Ticket／Summary／Task JSON／package／lockを編集していない。Commit／Push／外部接続／DB／Guest／VM／Installed service／署名操作をしていない。

## CPへ渡す閉じたcarrierと最小caller

公開Envelopeと既存Outbox commandKindは変更しない。EnvelopeのTask／Execution／Runner／Session／Generation／commandId／operationIdは通常の認証・digest検査を通す。payloadは次の閉じた形状だけを許す。

```typescript
{
  repositoryId,
  operation: "CHECKPOINT" | "STOP",
  source: { commandId, operationId },
  taskContractVersion: {
    contractVersionId, versionNumber, contentDigest,
    contract // 公開validateTaskContractが受理する正規本文
  }
}
```

Host Path／Owner選択／独自proofをpayloadに含めない。未知field・accessor・kindだけのContractは拒否する。公開 `@awop/protocol/runner-api` の既存Task Contract／P1／P4を利用し、Protocol共有型を複製していない。内部parserは `parseTaskCheckpointCommand`、HTTP側最小callerは既存 `commandForIngress`、Ingress側は `private$executeNormalCheckpoint`。

C1の最小接続は、元P1のSTOP_PROPOSALを正式受理してWAITINGへ進め、同じContract版・Task／Execution／Owner／Runner／Session／Generationに束ねたSTOPまたはCHECKPOINT Outboxを発行すること。sourceは受理済み元工程のcommandId／operationId、通常操作自身には別の発行commandId／operationIdを使う。CPの任意Path選択や未発行operation許可は不要。

HTTP成功形状は既存 `payload.result` のstatusを `SUCCEEDED`、stopをSAFE_STOPとし、専用 `payload.checkpointReceipt` に公開P4を載せる。Native通常操作結果は started=falseのCOMPLETEDであり、P1のCOMPLETED文字列自体をSAFE_STOPへ変更していない。STOP／CHECKPOINT自身のoperationIdから `runnerTaskResultId` を生成し、P4 stop.resultId、Envelope resultId、Journal再送を一致させる。Receipt追加後にpayloadDigestを計算し、停止Result payloadDigestをReceiptへ埋め込まない。

## Host観測・保存・停止

元工程は保護済みJournalから読む。元commandId／operationId、Task／Execution／Session／Generation、P1 traceのRunner／Project／Repository、Contract版・number・digestを照合する。HostのOwner選択Binding／Lifecycle capabilityを保存・再送の両方で再確認する。Task出力や入力Pathから保存先を選ばない。

Contract本文は同じTask／Execution／Session／Generation、Runner／Project／Repository、同じContract版・number・digestを持つJournal工程から公開validatorで取得する。Validation／Evaluator等の参照だけの工程にも対応する。同じ版に異なる本文があれば拒否し、別版・別Sessionへのfallbackやkindだけの代用をしない。通常Commandの本文とも一致させる。

CheckpointのtaskContractには正規Contract本文と版情報を保存する。工程履歴は既存commands.completed／pending／unconfirmedExternalへ、元Command、P1 workflow、保存済みresultWorkflow、notificationStatusを投影する。ローカルSUCCEEDEDはCPの正式受理と同義ではないため、通知状態を残す。UNKNOWN／実行中／未確定操作は完了へ昇格しない。

実Gitを保存前に二度、保存・read-back後と停止後にも照合する。既存Checkpoint checksum、Binding、baseCommit、branch、worktreeStateDigest、保存時刻とJournal結果本文を再送時にも確認する。旧Branch／Worktree／Checkpointの構造は変更しない。通常Host IOにも既存停止deadlineの上限を適用し、期限切れの遅延成功からReceiptを発行しない。

進行中のP1は保存後に既存ExecutionBoundaryで停止し、そのprocess結果と元操作のJournal完了を待つ。保存失敗でも停止を試行する。終了済みTaskは再起動せず、Lifecycleが実process tree終了と既存OS結果のresource解放を確認した後のHost観測を使う。この観測はTask JSON／stdout／コピーしたDTOから発行できない。解放未確認、保持resource、不一致Git、保存失敗は正常Receipt成功にならない。

発行済みP1の中断結果は、新工程のadmission停止中でも元tracked operation／commandと現Session／Generationの一致を要求して報告できる。新工程受領の停止ガードは維持する。CANCELは既存CANCEL経路のまま、新Checkpointを作らない。

## P4・durableとCP側の限界

Host発行能力を持つ同じResultだけをJournal／HTTPへ渡す。再起動・ACK喪失時は保存Resultを再実行せず、P4 parserと実Store／Binding／Git／Journalを照合して同じResult ID・Receipt・HTTP本文を再送する。不一致から別の成功本文へ切り替えない。

completedOperationは保存時点の実終端工程だけを参照し、工程が存在しない場合や最新が曖昧ならnullを維持する。進行中元工程が停止後に終端したことを、保存前のCheckpoint履歴へ遡って書き換えない。C3 `saveRunnerTaskCheckpointReceiptInTransaction` はnullをUNCONFIRMEDにするため、その場合のRunner保存成功はCPのVERIFIED metadata成功を意味しない。通常STOP_PROPOSAL後のcallerは正式受理済み元工程を持つことが前提。DB受入を通すためのguard緩和はしていない。

P1／P2／P4の実配置Module SHA-256は不変。

- P1: `883fc4eb1a5fdeee8d585cc933a68d05783cffacb1662e786ad7ef05f19cf450`
- P2: `d439db0295daefb9403cf6abbb112b2d8a113b47ad95446264c257d389d50e49`
- P4: `cb67ce0d2d811a851e5461a20434ef7ffabfbed6fae77d818cf9dc7faa0d31f3`

## 変更境界の検証

- `npm run typecheck`、`tsc -p tsconfig.test.json`: 成功。最終Unit追加後もcompileした。
- 専用Unit: 10件成功、失敗・skipなし。carrier閉鎖、CANCEL区別、kind-only、accessor、偽Host観測、Receiptなし通常marker、Host IO期限を検査。
- 専用Integration: 8種類の変更境界で成功を確認。自然終了後CHECKPOINT、進行中STOP、Lease-loss P1中断、CANCEL非生成、保存失敗、解放根拠不一致、本文を持たない後続工程から同版Contract投影、別Owner Binding拒否。
- 自然終了／進行中STOP／参照Contractでは実childの起動一回、503によるACK喪失、IngressとHostの再作成、同一HTTP本文／Result ID／P4／payloadDigestの再送を確認。未知operation、別Session／Generation／Runner、Contract不一致、保存後内容変更を拒否。
- Lease-lossは新工程admission停止後も元P1のINTERRUPTED／SAFE_STOP／Host Receiptを保持。保存失敗は実process停止を確認し、Receipt成功を作らない。CANCELはStore未生成。
- Contract参照ケースの初回FixtureはJournalに不正なSTARTED初期状態を指定して失敗した。正規RECEIVEDへ修正し、その一件だけ再検証して成功。Guard／Schemaは変更していない。
- 成功済み境界は同Snapshotで一括反復せず、Contract投影変更後は自然終了・Lease-loss・解放不一致・参照Contractを限定検証。Journal trace照合の追加後は参照Contractと別Ownerの変更境界を検証。Unit追加後は専用Unit10件を実行。
- Resource Gateは既存実CPU／memory／timeout probeを使いENABLEDを確認。test-only process boundaryを使った実child終了の証拠であり、Production OS隔離能力の証明ではない。架空Guest結果・VM昇格・隔離なしProduction fallbackは追加していない。
- Runner／Reportのdiff・参照整合を確認。R1／R2の成功済み全体検証、DB、サービス、VMは再実行していない。

## 残る未確認とCP引継ぎ

Productionのfile／credential／egress／descendant境界、Guest終了、Worktree共有・Host control resource解放は未証明で、ADR 0003のDISABLEDを維持する。C1の通常Outbox caller／正式受理／C3実DB／C2再開／DONEの全結合は未実行。HTTP配送はfake fetchを使い、外部へ接続していない。

旧R2 Integrationの直接Command Fixtureを正規P1／Contract本文へ移管した。公開parser／validatorで構築した同版Contractを元工程JournalとHTTP Claimに与え、Checkpoint保存本文の一致を検査する。実processのLease-loss／保存失敗／ACK喪失を同じFixtureで検証する。Source／Protocol／guardを緩めていない。

内容改変の否定系は、有効なIngress形状・digestで同一停止結果とReceiptを再送できることを先に確認し、その後にWorktreeを書き換えて同じ認証済み再送が拒否されることを確認する。HTTP Claimの値をIngressへ直接渡した形式不一致による拒否を、内容検証成功の根拠にしない。

この検証で、Ingressの同一operationのメモリ内再送がHost Receiptの再照合を省略し、内容改変後も同じ保存結果を返す不具合を再現した。`private$restoreCheckpointResult` に既存の保存結果復元を集約し、メモリ内結果とdurable結果の両方で現在Session、Binding／Store／Git／Journalを再確認する。正常Result本文やResult IDを差し替えず、改変時は受領を拒否する。

残作業の検証結果:

- 正規P1／Contractへ更新した旧R2専用Integrationは3件成功、失敗・skipなし。
- 有効な再送に強めた内容改変caseは修正前に拒否されない失敗を再現。Source修正後は `--test-name-pattern='saveFails=false'` の一件が成功、失敗・skipなし。保存失敗と直接Host保存の成功済み二件は、この再送限定修正後に反復していない。
- 更新Testを含む `tsc -p tsconfig.test.json` とSource修正後の `npm run typecheck` は成功。Runner／Reportのdiff確認も成功。
- R3 Unit10件・Integration8種の既存Evidenceを保持し、今回の旧R2 Fixture移管とメモリ内Receipt再照合の変更境界だけを追加検証した。

C1への残るSource接続は CP `src/control-server/workflow/task-workflow-production-continuation.ts` の `openWorkflowScopeGate`。現SourceはSTOP_PROPOSALのWAITING遷移とHuman Gate保存までで、通常STOP／CHECKPOINT Outboxを発行しない。最小callerはこのtransactionから既存 `createTransactionBoundCommandOutboxRepository(...).appendPendingCommand` を呼び、受理済み元工程source、現Contract本文、現在Task／Execution／Owner／Runner／Session／Generation、安定した別commandId／operationId、通常payloadDigestとSession内sequenceを閉じたcarrierへ束ねること。新しいP1 stageや任意Pathは不要。このFileはC1所有のため読取りのみとし、今回変更していない。CP callerと実DB受入が接続されるまで通常停止の全結合完了とは扱わない。
