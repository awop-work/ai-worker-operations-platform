# AWOP-04-13-C3: Checkpoint ReceiptのServer正本照合と保存

- 状態：DONE
- 優先度：P0
- 見積もり：2人日
- 対応要件：requirements/05-local-runner.md 8.4、8.6〜8.7
- 対応AC：AC-08、AC-19
- 親チケット：AWOP-04-13
- 依存：AWOP-04-13-P4
- 所有Repository：awop-control-plane

## 目的

### Coordinator確認済みEvidenceを採用する最終Report

attempt-04を回収した。Workerは局所5 Unit／型／Lint／専用compile成功を追加確認したが、Coordinatorが実DB6ケース成功を確認済みである点を採用せずpartialを返した。保存APIのcompiled hashは最終f3713d57とWorker Snapshotで同じ7b006a79ebc8e62596416e1f9468e7f50a9b9e61a135196479f3fdb91d75c2a2である。これはSource欠落やDB未達ではない。正式AC／検証チェックを確認済みとして更新した。

次のattemptは変更なしの読取り受入Reportだけを返す。実装・Test・標準compile・DBを再実行しない。上記hashとCoordinatorの6成功Evidence、確認済みACを採用し、実際の未達を見つけない限りcompletedとする。Snapshot更新、Unit追加、既存共有Source変更は不要。疑問は具体的なSource行／ACへ絞り、C1の結合検証やProduction OSを本局所ACへ追加しない。

### 最終局所受入の読取り確認

追加ペインのSourceと最終独立SnapshotをCoordinatorがレビューした。c70a256eで5ケース成功、Sourceを変えずVIEWER Role setupだけ修正したf3713d57の残る認可一件は1 pass／0 fail／0 skip。計6 DBケースすべて成功、skipなし。保存・並行・rollback・同ID異内容・Viewer／承認失効／Branch変化・Session等拒否が確認できた。全回の専用schema cleanup成功。4 Unit／型／限定Lint成功Evidenceは追加ペインの同変更境界を採用する。

次の固定Worker割当は受入用の読取り確認だけ。3 Pathの実差分、公開parser、Snapshot、上記DB EvidenceとACを確認しcompleted Reportを返す。Sourceや専用Testを変更しない。成功済みDB／Unit／全体検証を反復しない。C1通常hookの結合は親/C1が別途検証するため、局所Ticketの受入へ未証明OS条件を追加しない。

### attempt-03のCoordinator受入検証

ロック返値修正後 dist/c3-checkpoint-receipt-c70a256e507e092eで6件5 pass／1 fail／0 skip。保存・冪等／同ID異内容Conflict、並行保存、rollback、不明操作、別Project／Session／Generation等拒否が成功した。残るViewerケースはcompiled187行のmembership.update前提で失敗。追加診断でmemberships_project_id_role_key_fkeyと確認した。共有seedはPROJECT_ADMIN Roleしか作らないため、専用Test内でVIEWER Roleの正規参照をsetupしてから変更する。共有Fixture／Schema／API認可を変更しない。成功済み5件を反復せず残る一件を含む独立Snapshotを返す。

WAITING／時刻修正後の独立Snapshot dist/c3-checkpoint-receipt-1aa979bb9fc05b63で6件0 pass／6 fail／0 skip、保存APIへ到達した。最初の一件だけを固定分類で追加診断し、compiled Repository107行（Source156行）のpg_advisory_xact_lock直接SELECTからvoid型を読み取ろうとして失敗することを確認した。既存integration-confirmation-evidence-repository.ts 318行は同じ制約をCTEと読取可能scalar投影で解決している。ロック自体とtransactionを維持して既存方式へ揃える。生SQL例外は記録・表示しない。前回修正Fixtureの状態とSource変更を含む新しい独立Snapshotを返す。

追加ペイン修正の独立Snapshot dist/c3-checkpoint-receipt-bcf5cfd3281dc578で6ケースを実DBに実行し0 pass／6 fail／0 skip。Contract不整合は解消し、SQLSTATE 23514、compiled Integration 79行のTask.createで停止した。WAITING TaskにwaitingInfoを渡していないことをSourceで確認した。既存tasks_waiting_info_state_consistency_checkに沿って待機理由／解除条件を正規化する。Migration／専用schema cleanupは成功した。後続OutboxのACK時刻も既存制約に沿うか確認し、部分修正で全Fixtureを未確認のまま返さない。

Reportと実Sourceを確認済み。Unit／型／Lint成功は保持するが、build:control-plane-tests:compiledの出力には専用Integrationが含まれておらず、その生成物でDBを検証できない。型検査済みSourceをJITIで隔離schemaに実行し、6件0 pass／6 fail／0 skip、FixtureのINVALID_FIELDで停止した。Migration／schema cleanupは成功した。

Coordinatorが公開validateTaskContractで同じFixture Contractを局所比較し、validationRequirements空配列はINVALID_FIELD／validationRequirements、TEST指定ありは受理されることを確認した。既存Contract parserを緩めずFixtureの検証要件を正規化する。後続にもCommand Outbox payloadDigestがraw64hexのままで00000000000029のsha256-prefix制約に不一致、停止safeSummaryがstatus／resultStatusを欠き自分のacceptedSafeStopResult条件に不一致である。Reportの修正済みという記載だけで受入せず、実Fixtureと通常形状を揃える。専用Integration本体を含む独立compiled Snapshotを返す。DBはCoordinatorが実行する。安全条件の追加／緩和で成功を作らない。

認証済みRunner HostのCheckpoint観測Receiptを、保存済みsafe-stop Resultと現在の認可・Binding・操作に照合し、再開判定に使うMetadataをtransactionで保存する。

## Write Scope

- src/control-server/persistence/task-checkpoint-receipt-repository.ts
- tests/unit/awop-04-13-checkpoint-receipt.test.ts
- tests/integration/awop-04-13-checkpoint-receipt.test.ts

## 継続割当

固定Workerのattempt-03は回収しrequest-changes済み。固定Workerの本Ticket active attemptはない。利用者が追加したCodexペインへ、本Ticketの3 Pathだけを排他的に引き渡す。C1のTransport／Factory、C2復旧、C4 Plan接続は別Workerが実行中なので変更しない。追加ペインは専用Integrationを含む独立compiled Snapshotとsanitizedな結果をCoordinatorへ返す。正式Ticketを正本とし、重複Task JSON、Ticket／Summaryの直接編集はしない。

## 対象

- [x] P4公開parserを実importし、呼出し元Server contextとReceipt全identity、停止Command／Operation／Resultを厳密に照合するtransaction-bound APIを作る
- [x] 現在Runner Owner、Session／Generation、Project membership／TASK_RECEIVE、Repository Binding、Task Assignee／最新Execution／Contract、基準CommitとP2導出BranchをDB正本から照合する
- [x] 同じtransactionに保存されたsafe-stop Resultと対応Command・解放Leaseを既存parserで確認する。停止未確認・旧結果・別本人・別RepositoryからMetadataを作らない
- [x] completedOperationはDB Commandと終端Resultへ対応させ、SequenceをServerが解決する。null／不明／別Executionは未確認として返し、0や推定Sequenceで埋めない
- [x] MetadataとReceiptの限定Evidenceを同じtransactionで保存し、同一checkpointId／同内容は冪等、同ID別内容はConflictとする。Digest照合と保存後readに矛盾があれば拒否する
- [x] rollback、並行保存、別Project／Session／Generation／Branch／操作、停止不足、null completionの拒否を専用DB Testで検査する

## 対象外

- C1のTransport／通常hook、C2復帰Source、他者Fixture、Runner／Protocol、Schema／Migration、Commit／Push、外部接続
- Task outputの任意JSONやverified=trueの信用、新しい署名鍵・暗号学的証明、Server側Worktree全内容再構成

## 受け入れ条件

- [x] 正規Receiptが保存済み停止Resultと現在DB正本の全境界に一致する場合だけMetadataを保存できる
- [x] 不足条件・同ID異内容・staleは拒否し、部分Metadata／Evidenceを残さない。再送／並行処理は一つの保存へ収束する
- [x] 型／対象Lint／Unit／必要な実DB Evidenceが成功する

## 検証

- [x] 対象Unit、独立compiled Snapshot、隔離schema DB検証、diff check

## 実装メモ

### attempt-02の受入レビュー修正

Sourceを確認した。EvidenceのevidenceKind=RUNNER_CHECKPOINT_RECEIPT、status=VERIFIEDは既存SQL CHECKの許容値ではない。CHECKPOINT／RUNNER／CONFIRMED／TASKと閉じた識別wrapperを使い、Schemaは変更しない。Command FixtureのpayloadDigestも既存sha256:64hex制約に合わせcomputePayloadDigestを使う。

Receiptを同じ停止Resultへ添付するP4契約に対し、checkpointSavedAt >= Server stopResult.receivedAtを要求すると要件§8.4の保存→停止→送信を拒否する。Host保存時刻とServer受信時刻の単純比較を認可根拠にせず、Host保存成功／read-backはR2、停止・identity・operationの正本照合は本APIとして分離する。Fixtureの保存時刻を停止受信後へずらして成功させない。

現在承認済みContractのfence、正式Planの状態、Viewer／権限撤回、Repository／TaskRepository／ContractRepositoryの基準Branch一致を既存validatorで再検査する。Planが同じContract IDを持つだけでは現在承認の証拠にならない。Fixtureも正規Approvalを持たせる。

read-back不一致時はthrowして全transactionをrollbackし、部分MetadataをUNCONFIRMED成功として残さない。専用compile出力を明示し、Unitと必要DBケースを返す。これら明確なSQL／契約不整合を先に修正し、既知の失敗状態でDB全件を反復しない。

### attempt-01の入力解決訂正

ReportはP4 parser不足としたが、Coordinatorはexecution_target.worktreeのControl Planeから@awop/protocol/runner-apiのparseRunnerTaskCheckpointReceiptの実importがfunctionであることを再確認した。配置済みmodule hashはcb67ce0d2d811a851e5461a20434ef7ffabfbed6fae77d818cf9dc7faa0d31f3。割当先はexecution_target.worktreeのcoordination/initial-analysis-progress-20261006であり、repository_rootの通常Checkoutではない。Artifactのdist/workflow-protocol-artifactsは仕様Repositoryからの相対Pathであり、Control Plane直下にあるという意味ではない。通常Checkoutへ移動・Installせず、割当worktreeと公開moduleの配置を使う。これは解決可能な実行Contextの誤認で、外部Blockerへ変更せず継続する。

既存SQLのCheckpointMetadata statusはSAVED／VERIFIED／STALE／INVALIDATEDに制約される。P3文書のPENDING_VERIFICATIONは提案であり現Schemaへ保存しない。VERIFIEDを保存する場合、その意味は「認証・認可されたHostの保存／read-back／ローカル再照合観測とServer正本の停止・identity・操作照合が成立した再開用Metadata」とし、Serverがlocal bytesを再構成した、署名を確認した、という主張にしない。DTO shapeの受理や認証だけでは成立させず、上記照合をすべて実行する。UNKNOWNや完了参照不足はMetadataを作らず未確認結果を返す。

公開P4のclean Artifactはdist/workflow-protocol-artifacts/p4-cb67ce0d/package。両Consumerの実public import確認済み。ProducerはR2が担当する。C1が既存safe-stop受理transactionの中で本APIを呼ぶ通常hookを担当し、Source Pathの同時所有を避ける。本子は正本照合・保存に限定し、通常hookの最終結合はC1／親の未達として残す。Testは既存loopback awop_testに独立schemaを作り、最新Migration後に実行し所有schemaだけcleanupする。WorkerのTCP EPERM時は型／Unitを進め、compiled出力をCoordinatorへ返す。秘密値・Raw Log・Local絶対PathをReportへ載せない。
