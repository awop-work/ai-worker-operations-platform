# AWOP-04-13-P3: Host Checkpoint証拠の最小契約確定

- 状態：DONE
- 優先度：P0
- 見積もり：1人日
- 対応要件：requirements/05-local-runner.md 8.4、8.6〜8.7。永続modelはControl Planeのprisma/models/operation-events.prismaを参照する
- 対応AC：AC-08、AC-19
- 親チケット：AWOP-04-13
- 依存：AWOP-04-13-P1、AWOP-04-13-P2
- 所有Repository：spec

## 目的

既存Host Checkpoint保存・完全性検査・Journalとsafe-stop transportを読み、C1がCheckpointMetadataを正規保存しC2が停止確認へ使える最小契約とproducer／verifierを確定する。

## Write Scope

- docs/dev/task-workflow-checkpoint-proof-contract-20261008.md

## 対象

- [x] 現Checkpoint format／writer／verify／Lease-loss／再送経路、Protocol task transport、CP safe-stop保存とcheckpointMetadata modelを必要範囲だけ読む
- [x] checkpointId、Project／Task／Execution／Repository／Runner／Session／Generation、baseCommitSha、branchName、checkpointDigest／worktreeStateDigest、completedOperationSequence、停止Command／Result参照と完全性証拠の実sourceを関数単位で示す
- [x] 正式wire形状とHost-only producer、Server検証、metadata status遷移、Result再送／process再起動時の再構成を最小案へ固定する。P1 workflow input/outputの任意JSONやverified=trueを証拠としない
- [x] Task自身が偽造できる位置とHost保護領域を区別し、認証だけでVERIFIEDへ変換しない。Serverが何を独立照合できるか、既存材料で不足するものを具体化する
- [x] P1／R1／C1の必要最小Source Scopeと順序、正常・改竄・旧identity・古い内容・保存後停止／再送の検証を定める

## 対象外

- 製品Source、Ticket／Summary、秘密値やLocal絶対Path／Raw Logの文書化、外部サービス、VM操作、Schema／Migration、Commit／Push
- 仮のsignatureやOpaqueReceipt cast、自己申告の完全性を採用済みとすること

## 受け入れ条件

- [x] 現producer／署名・checksum・private Journalの信頼境界と欠落を実Source参照で説明できる
- [x] C1／R1が同じ形状・検証条件・最小Pathへ実装でき、任意JSONを信頼する曖昧な案がない
- [x] 再送／restartと完全性／identity拒否の必須ケースが特定される
- [x] 参照とgit diff --checkが成功する

## 実行Context

文書だけの非重複調査。Runtime SourceはTooling所有Worktreeの現在dirty差分を読み、Source変更やVM／Provider操作はしない。C1／R1は並行実装中なのでSnapshotと関数名を明記する。Scope不足は具体的に返し、署名方式や新しいCredential管理を推測して作らない。現在のProduction DISABLEDと未採用Gateを維持する。

## 初回Reportの設計レビュー

要件参照の不存在はCoordinatorの記載誤りであり、上記へ訂正した。文書内のwire提案は採用済み契約と区別する。checkpointProofを含むResult自身のpayloadDigestを同じproofへ埋めると循環するため、参照先の別の保存済み停止Resultと配送Envelopeを明確に分け、ACK喪失・再送・Lease-lossローカル停止時の発行主体／順序を具体化する。存在しない停止Commandや完了sequenceを推定しない。

ServerによるWorktree全内容の独立再構成が必須とする根拠を、要件・採用済みADRの信頼境界と照合する。チェックサム照合、HostとTaskの分離、認証済みHostの観測値、署名やServer側全内容検証を区別し、追加のセキュリティ方式を暗黙に必須化しない。既存材料で成立する最小経路と、採用済み要件から本当に不足する条件を明記する。外部サービスやVM Gateを変更せず、文書だけ修正する。

## Coordinator受入

Report attempt-02と指定文書のみの成果、Source参照、要件§8.4／8.6／8.7、digest循環を避ける別Result参照と再送条件を確認した。Workerの参照・空白検証Evidenceを再利用する。現行保存・停止・Metadataの欠落の調査を受け入れる。wire案と強いServer独立検証statusは提案であり、採用済み要件やRuntime実装完了を意味しない。新規署名方式・VM採用・Runtime Source変更を承認しない。Checkpoint実装は別Scopeで継続する。
