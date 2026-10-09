# AWOP-04-13-P4: Host Checkpoint観測Receiptの共有契約

- 状態：DONE
- 優先度：P0
- 見積もり：1人日
- 対応要件：requirements/05-local-runner.md 8.4、8.6〜8.7
- 対応AC：AC-08、AC-19
- 親チケット：AWOP-04-13
- 依存：AWOP-04-13-P3、AWOP-04-13-P2
- 所有Repository：awop-protocol

## 目的

Runner Hostが保存・read-back・Worktree／Journal照合で得たCheckpoint観測値を、停止Resultの専用fieldへ運べる閉じた共有Receiptとして定める。

## Write Scope

- runner-api/task-checkpoint-receipt.ts
- runner-api/index.ts
- tests/task-checkpoint-receipt.test.ts

## 対象

- [x] 公開RunnerTaskCheckpointReceipt型とparseRunnerTaskCheckpointReceiptを提供する
- [x] RootはschemaVersion=1、checkpointId、identity、baseCommitSha、branchName、checkpointDigest、worktreeStateDigest、checkpointSavedAt、stop、completedOperationだけとする
- [x] identityはprojectId／taskId／executionId／repositoryId／runnerId／runnerSessionId／restoreGenerationだけ。Generationはcanonical非負整数stringとし、既存型と上限を再利用する
- [x] stopはcommandId／operationId／resultIdだけ。Receiptを含む停止Result自身のEnvelopeと一致させる参照であり、同ResultのpayloadDigestを内包せず循環させない
- [x] completedOperationはcommandId／operationIdの閉じた組、またはnull。Hostが実際に終端状態を確認した操作だけを指し、不明を0や推定Sequenceへ変換しない。Serverが正本Outbox／OperationResultからSequenceを照合する
- [x] digestは既存sha256形式、baseCommitShaは既存Git基準Commit制約、checkpointSavedAtはcanonical UTC timestamp。UNKNOWN／placeholder、空identity、control文字、不正Branchを拒否する
- [x] accessor／未知field／非plain prototype／巨大入力を副作用なく拒否し、immutable snapshotを返す。Browser public importへNode builtinや依存を追加しない

## 対象外

- Runtime Consumer Source、Schema／Migration、既存Checkpoint format変更、package／lock、外部サービス、VM操作、Commit／Push
- Receiptの形状検査だけでHost保存成功、Worktree内容、停止、認可、VERIFIED状態を証明すること
- 署名鍵、Server側Worktree全内容再構成、P3提案の強い独立検証方式を追加すること

## 受け入れ条件

- [x] 正常Receiptとnull completionが公開importから検査でき、不正・未知・旧形式入力を拒否する
- [x] Generation／digest／時刻／Branch／上限・accessor拒否の対象Test、型検査、build、Browser import境界が成功する
- [x] 実生成ArtifactのChecksumと公開exportを引き渡し、C1／R1が同じ型とparserを利用できる

## 検証

- [x] 対象Unit、型検査／build、public import、diff check

## 実装メモ

P3のSource調査を使い、要件§8.4の同じRunner内の照合と、§8.6のServer認証・認可・冪等性を分ける。Receiptは署名証明ではなく、Hostの観測を伝える専用DTOである。checksumは保存Checkpoint recordの既存checksum、worktreeStateDigestは既存Checkpoint Git content digestとし、Implementation contentIdentifierやchangeSetDigestへ流用しない。

後続R1はTaskのworkflow outputや任意JSONからReceiptをコピーせず、Host管理のsave／read-back・Git／Journal観測と実際の停止結果から作る。C1は現在認証、Binding、Task／Execution／Session／Generation、基準Commit／Branch、保存済みsafe-stop Resultと操作参照をtransactionで照合する。Metadataの状態意味はこのparserでは決めない。完全性の独立検証済みという主張や、未採用OS境界の有効化を行わない。Producer／Consumerの未接続は親の未達として保持する。

## Coordinator受入Evidence

Source3Pathと公開closed parserを確認し、Workerの型／build／179 Test／公開境界7件成功Evidenceを再利用する。追加の上限確認では100万文字Project IDを拒否した。既存dist snapshotを同梱するWorker tarballは引渡しに使わず、tsconfigの正規emitted60fileだけをdist/workflow-protocol-artifacts/p4-cb67ce0d/packageへ保持した。receipt module SHA-256はcb67ce0d2d811a851e5461a20434ef7ffabfbed6fae77d818cf9dc7faa0d31f3。P1／P2 module hashは不変。両Consumerへ同じ60fileを配置し全file hash一致と各Repositoryからの実public import／正常Receipt parsingが成功した。Artifactと配置前backupは全Consumer受入まで保持する。package／lock変更や外部配布はなく、Host producer／CP保存は後続の未達である。
