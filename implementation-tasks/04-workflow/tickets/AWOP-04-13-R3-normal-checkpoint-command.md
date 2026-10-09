# AWOP-04-13-R3: 通常Checkpoint CommandとP1中断結果のHost接続

- 状態：DONE
- 優先度：P0
- 見積もり：3人日
- 対応要件：requirements/05-local-runner.md 8.4、8.6〜8.7、requirements/04-workflow.md 7.3〜7.9
- 対応AC：AC-08、AC-19
- 親チケット：AWOP-04-13
- 依存：AWOP-04-13-R2、AWOP-04-13-P4、AWOP-04-13-X1
- 所有Repository：runner

## 目的

Lease-lossだけでなく、通常の再開可能停止を認証済みSTOP／CHECKPOINT CommandからHost保存とP4 Receiptへ接続する。自然終了のSTOP_PROPOSALを、文字列だけで停止証拠に変換しない。

## Write Scope

- src/runtime/task-checkpoint-host.ts
- src/runtime/task-checkpoint-command.ts
- src/runtime/remote-cancel-production-host.ts
- src/runtime/task-workflow-dispatch.ts
- src/execution/runner-task-ingress.ts
- src/execution/runner-task-ingress-contract.ts
- src/execution/runner-task-ingress-durable.ts
- src/execution/task-execution-contract.ts
- src/execution/task-execution-lifecycle.ts
- src/transport/task-transport-http.ts
- tests/unit/awop-04-13-normal-checkpoint.test.ts
- tests/integration/awop-04-13-normal-checkpoint.test.ts
- tests/integration/awop-04-13-host-checkpoint.test.ts（R3変更に影響する既存R2 Fixtureの正規化と再送否定のみ）
- docs/dev/task-workflow-normal-checkpoint-implementation-20261008.md

## 対象

- [x] 公開Envelope／既存Outbox commandKindを保持し、CANCELと通常Checkpointを区別した閉じた内部carrierを定め、CPへ最小field／関数／Result形状を先に返す。公開Protocol変更が必要なら独自型を複製せず具体的な追加Scopeを返す
- [x] 現在Owner／Project／Repository／Task／Execution／Session／Generation／発行Commandに結ぶHost capabilityからsave／read-back／Git／Journalを照合する。Task Pathや任意JSONを信用しない
- [x] 実停止またはHostが持つ自然終了・resource解放根拠からのみ正常Checkpoint成功を発行する。終了済みTaskを再実行せずCOMPLETEDだけからSAFE_STOPを推定しない
- [x] Task Contractと受理済み工程履歴を既存Checkpoint formatへ正規投影し、kindだけでContract保存を代用しない。未確定／UNKNOWN operationを成功や既定Sequenceへ変換しない
- [x] 受領停止中の元P1工程の停止結果報告資格を新Command受領資格から区別し、Session／Generation／未発行operationの拒否を維持する
- [x] Native結果・P4 Receiptの同一Result identity、Journal永続化、ACK喪失／再起動／再送、改変拒否を通常配送へ接続する

## 対象外

- CP／Protocol Source、Schema、他者Fixture、VM／Installed service操作、署名／外部接続、Commit／Push、Production OS DISABLED有効化
- CANCEL時の新Checkpoint作成、架空Guest終了・resource解放、Task stdoutをHost証拠にすること

## 受け入れ条件

- [x] 通常Checkpointの実local Git／Store／Journal／process根拠で正常・保存失敗・未解放・不一致を検証できる
- [x] P1工程の中断、自然終了後のCheckpoint、CANCELによる非生成、未知operation／別本人・Session拒否、ACK喪失の同一配送が確認できる
- [x] 型／対象Unit・Integration／diffが成功し、CP caller用の閉じた形状と未証明OS GateをReportする

## 実行Context

X1の指定Report §1を根拠にする。利用者が追加したCodexペインがR2を引き継ぎ、Runner Sourceだけを担当する。C1はCP Outbox／受理hookを所有し、R3がcarrierを確定した後に通常Checkpoint callerを接続する。P4 Artifactは保持済み。新しいTask JSONは作らない。成功済みR2境界は変更が影響する場合だけ検証する。

## Coordinator受入Evidence

指定Reportと実Sourceを照合した。閉じたCommand、現在Session／Runner／Project／Repository／Task／Execution／Contractと保護Journal照合、実Store read-back／Git再確認、自然終了のHost観測、CANCEL非生成、P4専用field・同一Result ID・durable復元を確認した。メモリ内再送もprivate$restoreCheckpointResultから現在Binding／Store／Git／Journalを再確認する修正がある。担当者の型／scoped compile／Unit10件／Integration8境界／旧R2 Integration3件と、再送改変の赤・緑一件の成功Evidenceを再利用し、同Snapshotの成功済み全体検証を反復しない。CoordinatorのRunner／仕様diff check成功。

C1は閉じたcarrierと最小Outbox callerの接続を割当済み（attempt20）。これは別Ticketであり、R3単体の受入はC1／C3 DB／C2再開／一連DONEの全結合を意味しない。HTTPはfake fetch、実processはtest boundaryでありProduction OSはDISABLEDのまま。新機能・VM／サービス／外部操作を追加しない。

受入SourceのSHA-256：

- src/runtime/task-checkpoint-command.ts: c4e3e333e47f600cb8180fb322afd59311d6fb3459378a693c6054316c57acab
- src/runtime/task-checkpoint-host.ts: bc7741d06dbf7271fcd7aed936d0826f4e8ff0a8e90425edc941af7582f79f3f
- src/execution/runner-task-ingress.ts: d8fba8650983bc3d7e895333ed5b7db9e1b3f0180abd7798e390bb829203174f
- src/execution/runner-task-ingress-durable.ts: 9ed9257f54b05448f0cbbcdc1239c3c6f14a8574e5d4aba363c7dba3bbae14ed
- src/execution/task-execution-lifecycle.ts: 80c956c21a7cf45248aff49fff52f5cc5cf717d0a3c9049524d563e420c1c00e
- src/transport/task-transport-http.ts: b6cde74f6a2c948c567c9ae2974cc2a12efd7e5a1e31cbbd808b30452b9f9279
