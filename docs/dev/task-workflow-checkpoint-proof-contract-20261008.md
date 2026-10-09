# AWOP-04-13-P3 Host Checkpoint証拠契約

## 調査Snapshot

2026-10-08に、`awop-runner` HEAD `af63d5e`、`awop-control-plane` HEAD `40055ef`、`awop-protocol` HEAD `94661d2`と各Worktreeの現在差分を読み取った。Sourceは変更していない。以下の参照はこのSnapshotの関数名・modelを指す。Checkpoint要件は `requirements/05-local-runner.md` §8.4、Control Planeの保持modelは `awop-control-plane/prisma/models/operation-events.prisma` の `CheckpointMetadata` で確認した。

## 現行Producer、Verifier、信頼境界

| 項目 | 現行Sourceと確認できること | 欠落／信頼境界 |
| --- | --- | --- |
| Checkpoint record | [`checkpoint.ts`](../../../awop-runner/src/recovery/checkpoint.ts) の `CheckpointRecord` はTask／Execution／Runner／Session／Generation、内部工程、Contract／Evidence、Git状態、Command履歴、判断、保存時刻、checksumを持つ（`CheckpointRecord`, `CheckpointInput`, `parseGitState`）。Project／Repository ID、Checkpoint ID、停止Command／Result参照、completed operation sequenceは持たない。`gitState.contentDigest` はSHA-256形式か `UNKNOWN`。 | Runnerが持つ閉じたlocal record。Taskが出す任意のP1 `workflow.input/output` をcheckpoint sourceとして採用する根拠はない。 |
| Checksumと保存 | `createCheckpoint`／`checkpointChecksum` はrecordをcanonicalizeしてSHA-256を計算する。`CheckpointStore.save` は検査・checksum付与後、mode `0600` の一時fileからrenameして保存し、`read` はJSON decode後に `validateCheckpointRecord` でchecksumを再検査する（同ファイル `createCheckpoint`, `private$write`, `save`, `read`）。 | Checksumは改変検出用で、署名ではない。保存Directoryを変更できる同一Host上の主体はrecordとchecksumを両方作り直せる。Serverにはlocal bytes／checksumを独立に得る経路がない。 |
| 再起動後のローカル復旧 | [`reconnect-reconcile.ts`](../../../awop-runner/src/recovery/reconnect-reconcile.ts) の `private$loadCheckpoint` は保存recordをread／再検査し、`private$reconcileLoaded` はTask／Execution／Runner／Generation、Worktree Binding、Git観測、Journalを照合してから安全な再開判定を行う。`reconnect-reconcile-evidence.ts` の `isKnownGitState`, `worktreeMatchesCheckpoint`, `gitObservationMatches` はUNKNOWN／不一致を拒否またはWAITINGにする。 | これは同じRunner上の再接続判定であり、Control PlaneへのMetadata証明ではない。古いSessionを一致条件にはせず、新しいSessionで再開する仕様と合うが、Metadataに対するserver-side verifierやdurable uploadはない。 |
| Lease loss producer | [`runner-task-ingress.ts`](../../../awop-runner/src/execution/runner-task-ingress.ts) の `private$handleLeaseLost` はidentity一致後に受領をblockし、`private$stopAfterLeaseLoss` が停止期限内の `private$saveCheckpointUntilDeadline` を経てprocess停止を依頼する。`checkpointInputFactory` と `checkpointWriter` はHost adapterから注入される。 [`remote-cancel-production-host.ts`](../../../awop-runner/src/runtime/remote-cancel-production-host.ts) は既定factoryを作るが、現在は`baseCommit`／branch／worktreeを`unknown`、Git statusを`UNKNOWN`、EvidenceとCommand履歴を空にする。writerは `CheckpointStore.save` の戻り値を捨てる。 | Lease-loss保存の接続口はあるが、正式証拠producerではない。Repository ID、Checkpoint ID、Git digest、operation sequence、実際の保存record、停止Result参照を作らずControl Planeへ送らない。保存失敗・期限切れでも停止deadlineは延ばさない。 |
| safe-stop | [`task-execution-lifecycle.ts`](../../../awop-runner/src/execution/task-execution-lifecycle.ts) の停止経路はOS stop、child終了、process group終了を確認して `SAFE_STOP` とする。[`task-transport-http.ts`](../../../awop-runner/src/transport/task-transport-http.ts) の `safeResult`／`resultForIngress` はstatus／exit／stop要約をResult envelopeへ載せる。Control Plane `task-transport.ts` の `safeStopResultSummary` と `acceptResultInProduction` は `START` interrupted または `STOP`／`CHECKPOINT` succeededのsafe-stop Resultを検査・保存できる。 | safe-stopはprocess停止の確認であり、Checkpointの保存成功・内容・identityの証明ではない。Lease-lossのlocal saveと上記transport Resultを結ぶCommand／Result参照は現record／producerにない。Stop statusだけを追加しても証拠にならない。 |
| Result保存と再送 | Runner `createRunnerTaskClaimLoop.run` は受信Commandを実行してResultを送る。Ingressの `private$executeDurableCommand`／Operation Journalの `receiveAndRun`, `recordResult`, `readResult` は同じoperationの実行結果を保存・replayする。Control Plane `task-transport.ts` の `acceptResultInProduction` はClaim／Lease／Session／Generationを認可し、Result payload digest、Command／Result IDと安全停止要約を保存する。`isExactWaitingSafeStopResultReplay` はwaiting safe-stop結果を同一identity・同一digestに限ってreplayし、受領後にLeaseを解放する。 | 既存Journal／Result再送はprocess結果の冪等性を扱う。Checkpoint fileとmetadataの二重書込みを同一operationとしてcommit／replayする契約はない。結果受領だけではmetadata保存を保証しない。 |
| Server Metadata | [`operation-events.prisma`](../../../awop-control-plane/prisma/models/operation-events.prisma) の `CheckpointMetadata` はcheckpointId、Project／Task／Execution／Runner／Session／Generation／Repository identity、baseCommitSha、branchName、checkpointDigest、worktreeStateDigest、completedOperationSequence、status、createdAt、verifiedAtと各identityへのFKを定義する。 | Prismaの`status`はStringだが、初期SQL Migrationの`checkpoint_metadata_status_check`はSAVED／VERIFIED／STALE／INVALIDATEDに制約する。現Sourceにこのmodelを作成・更新・検証するCheckpoint producer／repository／verifierはなく、既存の安全停止Result保存もここへ接続されていない。sequenceの根拠となるControl PlaneのOperation／Execution記録と照合する実装もない。 |

結論: 既存Checksum、Runner Device認証、transport envelope digestのどれも単独では「このRunnerがこのCheckpoint bytesを安全保存し、そのWorktree内容が報告digestに一致する」ことをControl Planeへ証明しない。現在のProduction `DISABLED` と未採用Gateを変えず、既存証拠だけで `VERIFIED` へ遷移させない。

## 固定する最小Wire提案

P1のbounded JSONはpayloadの形状・サイズ境界であり、その中身の真実性を保証しない。CheckpointをP1 `input`／`output`、Resultの任意JSON、`verified: true` に埋めて証拠扱いしない。Checkpoint専用のversioned・closed recordをRunner Hostが作り、既存Result envelopeの専用 `checkpointProof` fieldとして運ぶ。受信時は通常のResult envelope identityと専用recordのidentityをすべて一致させる。新しいwire fieldはProtocolの共有parserで厳密に検査する。

```ts
type CheckpointProofV1 = {
  schemaVersion: 1;
  checkpointId: string;
  identity: {
    projectId: string;
    taskId: string;
    executionId: string;
    repositoryId: string;
    runnerId: string;
    runnerSessionId: string;
    restoreGeneration: string; // canonical non-negative integer
  };
  baseCommitSha: string;
  branchName: string;
  checkpointDigest: `sha256:${string}`;
  worktreeStateDigest: `sha256:${string}`;
  completedOperationSequence: string; // canonical non-negative integer
  checkpointSavedAt: string; // canonical UTC timestamp
  stop: {
    commandId: string;
    resultId: string;
    resultPayloadDigest: `sha256:${string}`;
    status: "SAFE_STOP";
  };
};
```

このrecordは `CheckpointMetadata` の欄に対応する最小の候補であり、`checkpointDigest`は保存済みCheckpoint record全体のcanonical SHA-256、`worktreeStateDigest`はCheckpointの `gitState.contentDigest` と定義する。`UNKNOWN` は許可せず、`baseCommitSha`／`branchName`も空値・placeholderを許可しない。Runner HostはCheckpointStoreのsave成功後に返った検査済みrecordから値を作り、Runner transport identityと既存Worktree BindingからProject／Repositoryを補う。`completedOperationSequence`はHostが明示的な完了記録を持つ連番だけを提示する。

Proof配送は停止Resultとは別のResultとする。順序は (1) HostがCheckpointを保存し、(2) 停止Commandが存在する経路ではそのCommandの停止ResultをControl Planeが保存し、(3) Hostがその保存済み停止ResultのIDとpayload digestを参照するCheckpoint proofを、別の配送Command／Resultとして送る。`stop.resultPayloadDigest`は(2)のResult payloadだけを指し、proofを含む(3)のResult digestはproofの外側で計算する。したがってproofは自分自身の配送Result digestを含まず、循環しない。Control Planeは(2)のResultを正本として保存・照合した後でのみ(3)を受け入れる。ACKが失われた(3)は同じcheckpointId／同じproofを再送し、Control Planeは保存済み状態を返す。

Lease-lossのローカル停止では、RunnerがControl Plane発行の停止Commandを持たず、停止Resultも未保存の場合がある。その場合HostはCommand ID／Result ID／digestを捏造せず、保存Checkpointとproof候補をローカルJournalへ保留する。再接続後に既存の停止Command／Resultへ正当に結び付けられない候補は、停止証拠として受理・VERIFIEDにしない。実際の停止とCheckpoint保存は要件上のRunner動作だが、要件はオフライン中にServer宛て停止Resultを生成できるとは規定していない。

停止結果の既存contractにはsignal／reason等のsafe-stop要約があり、`stop.status`だけをwireに追加しても証拠にならない。Server側は参照先Resultの保存済みpayloadから `SAFE_STOP` を再計算し、Envelopeのcommand／result／operation、Task／Execution／Runner／Session／Generation、payload digestを照合する。Commandが先行しないLease-loss local stopは、停止済みというローカル観測を直ちにControl PlaneのResult証拠へ変換できない。後続の配送では、Serverが発行・保存した停止Command／Resultへの参照が得られるまでproofを保留する必要があるが、その対応付けを行う現行経路はない。`checkpointId`は再送時に不変で一意、同じIDに異なるproof／digestはConflictとして拒否する。再送は同じID・同じwire digestのDUPLICATEだけを成功扱いし、別内容の上書きは禁止する。

## Host producerとServer verifierの最小動作

1. **Host側保存:** Lease-loss時は現在のidentity、Runner所有Worktreeのbase commit／branch／canonical content digest、Operation Journal上の完了済み操作列を採取する。Task発行CommandやTaskの任意JSONからこれらをコピーしない。既存 `CheckpointStore.save` が返したrecordを使い、保存後にread-backしてchecksumとidentityを再確認する。いずれかが未知、Worktree状態が採取不能、保存期限超過ならproofを作らずWAITING／未検証のまま停止し、成功を宣言しない。
2. **停止連結:** HostはCheckpoint保存後、存在する停止Commandへの応答として停止Resultを送り、そのControl Plane保存ACKを得てから、保存済み停止Result ID／payload digestを参照する別のproof配送Resultを送る。順番が逆転したり停止Result ACKが未着ならproofを保留する。Lease-loss時のローカル停止に対応するCommand／Resultがなければ、Hostは参照を作らず、既存Command／Resultと結び付けられるまでproofを保留する。`SAFE_STOP`が成立しない場合は `RELEASE_BLOCKER` を保ち、Checkpoint metadataを再開許可に使わない。proof配送Resultのpayload digestはproofを含む封筒外のdigestであり、proof内には格納しない。
3. **Server受領:** 現在の認証Sessionだけで信頼せず、principal Runner、Session、Restore Generation、Claim／Lease、Project／Repository Binding、Task／Executionとwire identityを照合する。停止Command／Resultの保存済み行、safe-stop parser、Result digest、operation IDとの一致を確認する。Result envelopeとproof内の異なるidentityや旧Generationは拒否する。
4. **Server照合:** Serverが照合できるOperation／Result記録がある場合、`completedOperationSequence`が既知の完了済み連番と一致するかを検査する。記録がなくSequenceを独立照合できなければ、その事実を検証結果として残し、完了済みと推定しない。Checkpoint bytesをServerが取得しない現構成ではcheckpointDigestを再計算できず、Runnerの自己申告worktreeStateDigestもWorktree内容と独立比較できない。これらの未照合値を独立検証済みと扱わない。RequirementはServerによるCheckpoint bytes取得やWorktree全体の再構成を要求していないため、これは本提案の保守的な証拠ポリシーであり、要件から導かれる新しい必須条件ではない。独立照合をstatus `VERIFIED`の条件に採用するなら、必要な検証材料と状態意味を別途合意・実装する。
5. **状態遷移:** 新規recordをtransactionで`PENDING_VERIFICATION`として作成し、同一ID／同一digest replayは既存状態を返す。独立照合がすべて成功したときのみ `PENDING_VERIFICATION -> VERIFIED` と `verifiedAt` を同transactionで記録する。不一致、旧identity、同ID別digestは拒否し、`REJECTED`として監査可能にする。現在のSQLには既存4状態のCHECKがあり、提案のPENDING_VERIFICATION／REJECTEDは許可されない。新たな状態の作成経路はないので、これらは後続Control Plane実装とSchema／Migrationの明示Scopeを要する。

本提案の強い意味で `VERIFIED` と呼ぶ場合の条件: (a) Serverが検証可能なCheckpoint bytesまたはそれと等価なHost保護された完全性rootを取得できる、(b) そのrootからCheckpoint digestと保存identityを再計算できる、(c) Worktree digestを独立に再構成できる、(d) stop Resultとcompleted operation sequenceをServer正本記録に照合できる、(e) すべて同じProject／Task／Execution／Repository／Runner／Session／Generationへ結び付く。現在は(c)の実装を含む(a)-(d)の完全な経路がない。これはCheckpointの完全性をServer自身が確認した、というstatus定義を採る場合の条件であり、要件本文がこのstatusや独立検証方式を要求しているという意味ではない。新しい秘密鍵／署名鍵の保管方式はこの提案で推測しない。

## Source Scopeと実装順

各Consumerは下記順に接続し、前段が確定しないまま独自形状の証拠を送らない。

| 順 | Owner / 最小Source Scope | 必須動作 |
| --- | --- | --- |
| 1 | P1 / `awop-protocol/runner-api/task-workflow-contract.ts` と公開barrel。Checkpoint専用module／Result payload接続は追加Scopeとして明示する。 | 上記V1をclosed parser、field／digest／sequence制約、通常Result envelope identity照合とともに公開する。P1任意JSON parserの信頼レベルを上げない。 |
| 2 | R1 / `awop-runner/src/recovery/checkpoint.ts`、`src/execution/runner-task-ingress.ts`、`src/runtime/remote-cancel-production-host.ts`、`src/transport/task-transport-http.ts`、Task Operation Journal／Worktree read adapter。 | 1つのHost producerに保存後Checkpoint、既存identity、real Git／Worktree digest、completed operation cursor、実停止Result参照を集約し、同じproofをdurable再送する。Task提供値から作らない。保存と停止Resultの間でcrashした場合にPENDINGを復元できるjournalを持つ。 |
| 3 | C1 / `awop-control-plane/src/control-server/runner-transport/task-transport.ts` とcheckpoint専用persistence。 | authenticated claim/resultのscope認可を再利用して、上記Server検査、ID／digest冪等性、metadata作成・状態遷移をtransaction化する。modelの既存FKだけでは独立検証を代替しない。 |
| 4 | Schema／Migration owner (現Ticket scope外) / `prisma/models/operation-events.prisma` とmigration。 | `status`の許容値・必要なproof参照／保存根拠を制約し、metadata作成時の一意性と検証済み状態の整合を永続化する。C1の受入に必須な場合は追加Ticket／Scopeを先に切る。 |

P1／R1／C1が同一Snapshotで共有するwire schemaと意味を固定してから、P1 parser → R1 producer／replay → C1 verifier／transaction → Schema制約の順で実装する。P3はこの順序とpathを案として定めるのみで、各Runtime Sourceの変更を許可しない。

## 必須検証ケース

| Case | 期待結果 |
| --- | --- |
| 正常なCheckpoint・real Git digest・連続済operation cursor・保存済SAFE_STOP Result | 同一identityでPENDINGを作成。独立検査が全条件を満たす場合だけVERIFIED。 |
| checkpoint bytesの改竄、checksum不一致、保存後read-back差分 | Host再送前にreject／WAITING。Server受信後も再計算差異を拒否し、verifiedAtを設定しない。 |
| Project／Task／Execution／Repository／Runner／Session／Generationのいずれかが旧値・別値 | envelope／claim／保存済停止Resultとの不一致で拒否。旧Session・旧GenerationのResult再送は受理しない。 |
| 古いCheckpointまたは同じcheckpointIdで別digest | 古いidentity／Generationは拒否。同ID・同digestのみduplicate。異なるdigestによる上書き禁止。 |
| Checkpoint保存済み後、停止前またはResult保存前にprocess再起動 | Operation Journalから同一proof／Commandを復元。停止Result到着まではPENDING、停止されていないprocessを再開しない。 |
| Server保存後、ACK喪失・Runner restart・Result再送 | 同一checkpointId／digestは既存状態を返し二重metadata／sequenceを作らない。異なる内容のreplayはreject。 |
| safe-stop欠落、RELEASE_BLOCKER、Command未完了、Result digest不一致 | metadataをVERIFIEDへ進めず、Lease／停止の安全性を既存契約どおり扱う。 |
| `contentDigest=UNKNOWN`、placeholder base／branch、operation cursor欠落／sequence gap | proofを作成しないかPENDINGに保持し、再開を許可しない。 |

## 受入判断

現Source参照、Producer／Verifierの欠落、HostとTaskの信頼境界、wire shape、P1／R1／C1の順序、必要な否定・再送ケースを本書に固定した。現在の実装だけではCheckpointMetadataの作成も独立した完全性検証もできないため、`VERIFIED`遷移は後続Runtime／Schema Scopeの実装完了まで未達とする。参照の相対解決と`git diff --check`を確認する。

## 要件根拠と境界（Ticket再提出時の補足）

- `requirements/05-local-runner.md` §8.4は、60秒Lease更新不能後の停止開始、30秒以内のCheckpoint保存と正常停止の試行、再接続後の同一Runner上でのCheckpoint／Worktree／操作履歴照合、新しいExecutionでの再開、Runner ID維持と新Session発行を定める。よってRunner内での保存・停止・再照合・identity継続は要件である。一方、Checkpoint bytesをControl Serverへ送ること、ServerがWorktree全内容を独立再構成すること、Checkpoint署名鍵を持つことは同節にない。
- §8.6は、HTTPS／WSS、各指示・結果受領時のユーザー／Project／Repository／Task／Executionと最新権限の確認、切断前Executionまたは失効Runnerからの更新拒否、同一指示・結果の重複処理防止を定める。したがってServerの認可・現行binding照合・stale拒否・冪等性は要件根拠がある。認証済みRunnerのdigest申告だけで保存済bytesやWorktree内容まで真である、と見なす根拠はない。
- §8.7はProject AdminによるRepository登録、Runner OwnerによるローカルRepository選択・明示許可、Task用Worktreeへの変更限定を定める。このHost／Owner管理境界とTask実行境界は、HostがTask由来の任意JSONをCheckpointの真実のsourceにできない理由となる。ただし要件はHostの端末・保存先全体を暗号学的に保護された領域とは定義していない。現行checksumは同じ保存主体が作り直せるため、Host観測値は署名証明と区別する。
- §8.4のWorktree照合は再接続する同じRunner内の手順である。これをServer独立検証へ読み替えない。既存要件が明示するServer側の信頼根拠は§8.6の認証・認可・stale拒否等であり、任意のHost申告を受け取れることと、その申告を独立に証明できることも区別する。本書の `PENDING_VERIFICATION`／強い `VERIFIED` 条件は提案上の状態意味で、既存要件の採用済みstatus contractではない。
- `checkpointProof`を載せる配送Resultと、そのproofが参照する停止CommandのResultは別物である。停止Resultの保存を先に確認し、その保存済みResult digestをproofで参照し、proofを含む配送Result自身のdigestは外側で計算するため循環しない。Lease-lossのローカル停止で対応Command／Resultが発行・保存されていないときは、その参照を捏造せず保留する。ACK喪失時は不変な同一proofを再送し、Serverの重複防止に委ねる。

## 後続実装への引渡し

共有wireは[P4](../../implementation-tasks/04-workflow/tickets/AWOP-04-13-P4-checkpoint-receipt-contract.md)のHost観測Receiptとして固定した。Receiptを停止Result自身へ添付し、同じCommand／Operation／Result IDへ結び、payloadDigestは外側で計算する。別の配送Commandや推定Sequenceを新設しない。Hostの保存・read-back／Worktree・Journal照合はR2、Serverの認証・現在状態・保存済み停止Result・操作参照との照合とMetadata保存はC3、通常hookはC1が担当する。

この方式は強いServer独立Worktree再構成や署名検証を採用したものではない。既存VERIFIED Metadataを保存する際も、Host観測とServer正本の再開条件の照合という意味を明記し、DTOのshapeや認証だけで成立させない。既存SQLの許容状態を維持し、未知値や完了参照不足は推定値で補わない。
