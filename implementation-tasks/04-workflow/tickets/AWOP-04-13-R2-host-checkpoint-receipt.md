# AWOP-04-13-R2: Runner HostのCheckpoint保存と停止Resultへの接続

- 状態：DONE
- 優先度：P0
- 見積もり：3人日
- 対応要件：requirements/05-local-runner.md 8.4、8.6〜8.7
- 対応AC：AC-08、AC-19
- 親チケット：AWOP-04-13
- 依存：AWOP-04-13-P3。公開wireと受入ArtifactはAWOP-04-13-P4の固定成果を使う
- 所有Repository：awop-runner

## 目的

Hostが実際に保存・read-back・照合したCheckpointを停止結果へ関連付け、同じReceiptの再送と再起動後の再構成を可能にする。

## Write Scope

- src/runtime/task-checkpoint-host.ts（新規一つのHost producer）
- src/runtime/remote-cancel-production-host.ts（既存Checkpoint factory／writerの通常注入だけ）
- src/execution/runner-task-ingress.ts（Lease-loss保存／停止結果の関連付けだけ）
- src/execution/runner-task-ingress-contract.ts（同関連付けの型だけ）
- src/execution/runner-task-ingress-durable.ts（Host Receiptの永続化と検査済み再構成だけ）
- src/execution/task-execution-contract.ts（停止結果carrierの型だけ）
- src/transport/task-transport-http.ts（Host Receiptの専用field配送／再送だけ）
- tests/unit/awop-04-13-host-checkpoint.test.ts
- tests/integration/awop-04-13-host-checkpoint.test.ts
- docs/dev/task-workflow-runner-checkpoint-implementation-20261008.md

## 対象

- [x] 現CheckpointStore、実Worktree Binding、既存Git observation、Operation Journal、safe-stop Resultの発行順を確認し、既存未知値factoryをHostの正規観測へ接続する
- [x] saveの戻り値とread-back検証済みrecordを使い、P4 Receiptのidentity／baseCommit／Branch／digest／savedAtを構成する。Checkpoint Git digestとImplementation contentIdentifierを混同しない
- [x] P4の停止Command／operation／Result identityは既存Host発行値だけを使う。同じResultへReceiptを添付し、Result payloadDigestはその後外側で計算する
- [x] Taskのoutputや任意JSONからReceiptを受理しない。Host保護領域の発行能力または既存内部Receipt機構でTask output経由の偽造を拒否する
- [x] Lease-lossの保存・停止期限を延ばさず、不明Git／未保存／read-back不一致／停止不明はReceipt成功や再開許可へ変換しない
- [x] Journal／保存recordから同一checkpointIdとReceiptを復元し、ACK喪失と再送で別内容の再生成やTask再実行をしない。未完了のoperationを完了済みと推定しない

## 対象外

- CP／Protocol Source、他者Fixture、Schema／Migration、VM方式やProduction受領の有効化、外部接続、Commit／Push
- 新規署名鍵やServer独立Worktree再構成、Taskのverified=trueを信頼すること
- R1のWorkflow／Impact Review仕様変更、既存Checkpoint／Branchの互換形式変更

## 受け入れ条件

- [x] 実local Git／WorktreeとCheckpointStoreのsave／read-back／checksumを使う対象検証で正常Receiptを作れ、未保存・改竄・不一致・Task提供Receiptを拒否する
- [x] 同じ停止Result identity、ACK喪失／再起動／再送の冪等性と保存失敗時の安全停止を検証できる
- [x] 型検査／compile／対象Lint／diff checkが成功し、通常runtime Hostへ注入される
- [x] 公開P4 Artifactの実importとChecksumを確認し、CPへの結合と未証明OS GateをReportで区別する

## 検証

- [x] 変更境界Unit、実local Checkpoint／Git／Journal Integration、型／compile／diff

## 実行Context

R1のP2 consumerとIMPACT_REVIEW差分を保持する。追加Codexペインが本Ticketを担当し、固定WorkerはProtocol P4とCPを担当する。P4のwire形状はTicketで固定済みなので先に既存Host観測・Journal・保存順序を調べて実装を準備できるが、独自公開型を複製せず、公開parserへの接続と受入はP4 Artifact後とする。Scopeにない実行結果carrier／Journal Pathが不可欠なら、最小Pathと理由を編集前に返す。証拠のない接続を架空の成功portで埋めず、該当部分を未達として返す。Source・局所Testだけを進め、Guest・署名済みRuntime・実サービスは操作しない。

## 割当

## Coordinator受入

指定Report、Host producer、Ingressの復元、durable carrier、HTTPのidentity／digest順序をレビューした。Task JSONにはHost WeakMap発行能力がなく、実保存record／Git／Journalに戻って照合する。ReportのUnit5・実Git／Store／Journal1・実child Lease-loss2、型／compile／diffの成功Evidenceを採用し、同じSnapshotで成功済み検証は反復しない。P4公開Artifactは保持済み。R2の局所ACを受け入れるが、CP保存／C2復旧／通常OS／作成からDONEの親ACは未完了のまま保持する。Commit／Pushなし。

利用者が追加したCodexペインへCoordinatorが正式Ticketを渡した。固定3 WorkerのScopeと分離し、Runtime Task JSONは作成しない。P4公開Artifact到着までは既存Host側の観測・保存経路を先行し、正式wireの接続・受入はArtifact後とする。成果の正本は本Ticketと指定Reportである。
