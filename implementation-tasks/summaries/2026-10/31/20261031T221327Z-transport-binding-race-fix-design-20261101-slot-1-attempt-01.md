# transport-binding-race-fix-design-20261101 実行Summary

- Task: transport-binding-race-fix-design-20261101
- Worker: slot-1
- Attempt: b57c3e24-46b1-47f4-889d-d756c48ab6bd
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-10-31T22:13:27.035Z

## 実行結果

Event、標準暗号化Artifact、直接・queued Git reportの受領トランザクションで、対象Repository Runner Bindingを行ロックし、状態を検証してから永続化する案を推奨します。注入されたartifactIngressの永続化契約と、受理済みqueued reportを失効後に処理する意味は未確定のため、設計は部分完了です。ファイル変更、テスト、DB接続は行っていません。

## 変更Path

- なし

## 検証

- 未実行（検証結果の報告なし）

## Findings

- 報告（未検証）: 観察: authorizeScopedMessageはRepository Runner Bindingを通常のfindUniqueで読み、ALLOWEDを確認するが、呼び出し元はそのトランザクションを終了してからEvent、Artifact、Git reportを処理する。したがって認可結果は後続書き込みを保護しない（src/control-server/runner-transport/task-transport.ts:2017、:2172、:2240、:3350）。
- 報告（未検証）: 観察: 個別失効は同じprojectId・repositoryId・runnerIdの行をstatus=REVOKEDへupdateManyし、Serializableトランザクションでコミットする。Project単位失効もRunner Bindingの後にRepository Runner Bindingを更新する（src/control-server/persistence/repository-runner-binding.ts:817、:839、:867、:552、:591）。対象の三つ組は一意である（prisma/models/runner.prisma:47、:66）。
- 報告（未検証）: 提案: task-transport.tsに、Prisma.TransactionClientと認可済みprojectId・repositoryId・principal.runnerIdを受け、パラメータ化されたSELECT status FROM repository_runner_bindings WHERE project_id = ... AND repository_id = ... AND runner_id = ... FOR SHAREを実行する小さなガードを設ける。存在しない、またはALLOWED以外なら既存のrejectIngressを使う。対象メッセージの永続化トランザクション内で、重複判定や副作用より先に呼ぶ。FOR SHAREは通常のstatus更新と競合するため、失効が先にコミットすれば失効状態を見て拒否し、ガードが先なら失効更新は書き込みトランザクションの終了まで待つ。Serializableで先行スナップショットとの競合が生じた場合は安全に中止される必要があり、競合を成功扱いしない。単なる再読込やSerializableだけの片側読込では、このコミット順の保証にならない。
- 報告（未検証）: 提案: Eventではsrc/control-server/runner-transport/task-transport.ts:2923のトランザクション開始直後にガードを置く。重複判定、WAITING遷移、通知およびExecutionEvent作成が同じロックの下に入る（:2940、:2993、:3013、:3046）。Result経路やその証跡の挙動は変更しない。
- 報告（未検証）: 提案: Git reportではqueued側のトランザクション（src/control-server/runner-transport/task-transport.ts:3101）と直接Audit側（:3137）の両方で、それぞれenqueueまたは重複判定より前にガードする。queued reportの後続処理は既に受理済みのキュー項目からAuditを作る（src/control-server/task-assignment/queue/queue-repository.ts:486、:530）。requirements/05-local-runner.md:90は受理済み操作を暗黙に破棄しないと定めるため、後続処理で失効を理由に破棄する変更は推奨しない。失効後のAudit作成まで禁止する要件かどうかは確認が必要。
- 報告（未検証）: 提案: 標準Artifactではsrc/control-server/runner-transport/task-transport.ts:1622のmetadata・Auditトランザクション内で、create前に同じガードを行う。既存の事前MATCH早期return（:1612）も、失効後の再送を成功扱いしないよう、ガード後の同一トランザクション内で判定する設計にする。catch後のMATCH回復（:1656）は失効拒否を握りつぶさないよう区別する。実装ではartifactPersistenceStatusにTransactionClientを受けられる型を用意し、PrismaClientのネストした$transactionをTransactionClientに要求しない。
- 報告（未検証）: Artifactのリスク: bodyのstaging所有権は別のcleanupトランザクションで永続化され、暗号化bodyのputはmetadata作成前に行われる（src/control-server/persistence/artifact-lifecycle/storage.ts:196、:203、:114、:151、:164）。既存の外側catchはcreate後のトランザクション失敗を補償する（task-transport.ts:1627、:1648）。ロックを取得してからcreateし、コミット失敗時も既存補償を維持する。補償は既存metadataがあればbodyを保護し、削除不能なら回復を予約する（src/control-server/persistence/artifact-lifecycle/staging.ts:503、:524、:551）。長いbody I/O中は失効が待つこと、cleanup側の別トランザクションとロック順・タイムアウトを実DBで確認することが必要。
- 報告（未検証）: 未解決: 注入されたartifactIngressはcontextとprojectContextだけを受け、独自の永続化先やトランザクションを使える（src/control-server/runner-transport/task-transport.ts:414、:1596）。標準経路の修正だけでは注入実装の競合安全性は保証できない。互換性を保つなら、ガードを保持する外側トランザクション中に既存callbackをawaitする方法はあるが、callbackの独立コミット、再入・デッドロック、外側トランザクション失敗後の部分成功を原子的に扱えない。厳密な同一トランザクション保証にはTransactionClientを渡してcallbackがそれを使用する契約変更と利用側更新が必要であり、旧callbackを無条件に安全と見なせない。
- 報告（未検証）: 必要な実DBケース: Coordinatorが再現した認可トランザクション完了のインターセプトを使い、各Event、標準Artifact、直接Git、queued Gitについて失効コミット後に永続化を再開し、拒否と新規行・副作用なしを確認する。逆順はガード取得後に失効を開始し、失効がコミットできないことを同期バリアまたはDBのロック待ち観測で確認してから書き込みをコミットし、失効完了後の新規受領が拒否されることを確認する。process sleepは使わない。EventのWAITING副作用、各経路の一致・不一致リプレイ、Artifactのcommit失敗後のbody・cleanup回復と既存body保護、並行同一Artifact、注入callbackの互換性と失敗を対象とする。既存fixtureの入口はtests/integration/awop-05-11-c1-task-transport.test.ts:765、:870およびtests/integration/awop-05-11-c3-artifact-production-wiring.test.ts:701。
- 報告（未検証）: 要件根拠と限界: requirements/05-local-runner.md:143は失効済みRunnerの更新を反映せず、再送を重複処理しないとする。今回の特定Repository Binding失効とqueued report処理時点の厳密な意味は、この記述だけでは確定できない。今回のガードはRepository Binding失効に限定し、他の認可要素の並行失効への保証を推測して拡張しない。

## Follow-up

- Coordinatorは注入artifactIngressの利用側と互換性要件を確認し、transaction-bound契約への移行または限定的な外側ロック方式を選択してください。
- 受理済みqueued Git reportのAuditが失効後に記録されることを許すか、対象の正式要件・Ticketで確認してください。
