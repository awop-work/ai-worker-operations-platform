# decision-review-runner-publication-correlation 実行Summary

- Task: decision-review-runner-publication-correlation
- Worker: slot-1
- Attempt: ad858e03-4a2c-4a34-bfe0-ec0704d965cb
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-10-26T06:28:45.445Z

## 実行結果

通常経路の旧結果の誤帰属と公開時の再照合不足を確認。Workflow経路はKEEP。watch／回答候補のoperation省略は公開入力上の不整合を確認したが、operationだけ異なる履歴の本番生成条件は未確定。

## 変更Path

- なし

## 検証

- 読み取り専用の呼出経路・ロック・永続化・既存テスト本文の確認: ソース変更、実行可能Import、テスト、Build、外部接続は実施していない。制御競合テストの提案は未実行。既存の未Commit差分を保持した。
- shasum -a 256（Runner公開・相関の所有Source）: src/runtime/cli-task-coordinator-state.ts=0077d3ca20b7e4bc58c438170751ce75f0c5272ebe841d092def22d6c2edf22e
  src/runtime/remote-cancel-production-host.ts=f0469a8721316d2556913acb414ed3b017f0461f3268183d65a08c135034c508
  src/runtime/cli-task-coordinator.ts=7f2035ee977211542b0c6e09b0cbea632d5e77ff1129cffc057f3d3fb7d8dc3a
  src/runtime/runner-task-watch.ts=c168a91e78051df3ecd97a72649995d2685db9458ff11edc702126b5670b3dca
  src/runtime/runner-task-command-defaults.ts=a8a51cc2f2dcb2f5ba2c465e04ffeb2db3a8a13242c24ca1284f073b0814a2a1
  src/runtime/task-workflow-results.ts=1705875f2b6afe40abb8ec7c49347dd39132fe37d6e835dccf5660ef7ab7e718
  src/runtime/cli-task-coordinator-lock.ts=d44c147b4a0bbf3856149d6ec64a4bd56ca5ab6ec2a1cc27689fc2f3bd40fb7e
- shasum -a 256（実Caller・実行元Context）: src/runtime/main.ts=63580c2edbb99c4690e898c95af6e7644ed35d42c3be2929462d3f769c5047ad
  src/runtime/runner-cli-bridge.ts=79be33dfc7d0aaf4b518c35379b17813ee4b5113bacce2a460a3a52f1c14068e
  src/runtime/cli-task-transport.ts=887ceb0529f805f515d0fe4caebc96ed330cb76b7e172bbc6ef3119866677d31
  src/execution/runner-task-ingress.ts=f6e86bd32eadf95046768d0778551ad836db33b55bdf9c4fb3b12c3964565033
  src/execution/task-execution.ts=d9b86fd9480dd552b0b428b48b66234b7113388f97d139c10c7777f786333605
  src/execution/task-execution-contract.ts=2f34e5b8db7e99431531000bf0dfb85639ca281c7921359e2a695c0a78d236ab
  src/transport/task-transport-http.ts=3301300c16e3a62c6b9e33ba96b37a36e467e0410591303a07548a9b805bfdab
- shasum -a 256（確認した関連Test）: tests/unit/runner-task-watch.test.ts=04238b4119cdc67551c9426378c60977ed4cef46b9b046cd917516cc18ef30b3
   tests/unit/runner-task-command-defaults.test.ts=9025ac5498c91cff96aa0f4d7997ed80d07fb495071473aae1f3b6e1baad4c0f
   tests/unit/runner-task-interaction.test.ts=1841fad9143d0580491c81e6e4410892c4a29ecec6e6e4ad0dfd95f7984fc955
   tests/unit/awop-04-13-runner-workflow.test.ts=72a6e49f517485deacc22924e3c3e3447014ee17119f6e6c9902c7fb1eeb4901
   tests/integration/cli-task-coordinator-state-process.test.ts=7467cd19d2f49c488b975c69dd452aaa493cf470e0e5cb3573e67cbc75a80a76
   tests/integration/cli-task-coordinator-state/process-fixture.ts=0777e5ac591dbbb3e2b603cb1a3bc1a312b55549c21d31d26e3b99ded097f874
   tests/integration/awop-09-22-c3-runner-cli-coordinator.test.ts=6610b0a777326a17e9afb4a952ce353038282118f855b269ff2deabcab94a518
- shasum -a 256（specの一次根拠）: requirements/05-local-runner.md=07b93d4ae058761ec6cb7b361bf7bbd4f5f113f775774a962c4f6e65e78633c2
  requirements/06-task-assignment.md=9105eeb1508c3ea8a87ff6af0696a554b06c70b3ed1dc4ca93dd502d145deab9
  requirements/09-interface-and-artifacts.md=55d97d4e317d91a6a71052aba4cb347b33af81752bbd5c7cc7cd401f29b8f565
  implementation-tasks/09-interface-and-artifacts/tickets/AWOP-09-22-C3-runner-cli-coordinator.md=10a635f07b159090d4fabb256b26f131d79979eab4c6aa5b6f293e66f4b63e42
  implementation-tasks/09-interface-and-artifacts/tickets/AWOP-09-22-C3-R1-runner-durable-coordinator-review.md=f4aee5ef44340adf99b982018d4d08f28ebd0beb99525416583d153fdb5f4e1c
  implementation-tasks/09-interface-and-artifacts/tickets/AWOP-09-22-C3-D0-runner-worker-decision-source.md=2ee7ce5299ba8b51717f6360f0e75cf56377479791f8a184b2b4245883d12f89

## Findings

- 報告（未検証）: F1／通常経路の正当性欠陥。一次不変条件は「通知は発生元Execution／Sessionへ帰属し、claim差替え後に別Executionの結果として公開しない」（spec requirements/05-local-runner.md:153、06-task-assignment.md:100、C3）。実Callerはrunner src/runtime/remote-cancel-production-host.ts:1665-1668。handlers.receiveCommandの旧結果を待った後、通常結果には元のoperation／execution／session／generation／scopeを渡さずpublishWorkerResultする。src/execution/task-execution-contract.ts:353の通常結果にもその識別情報はない。成立する順序：Aの判断要求でWorkerを停止→Journal保存と正式WAITING送信→停止完了後、旧結果がIngressの耐久保存／返却を待つ間に利用者が回答し同Taskを明示再開→CLIのmain.ts:1213-1230が受理済みB（新Execution）をbind・persist→旧A結果がHostへ戻る。state.ts:622-652はTask IDと現在Sessionの内部整合しか確認せず、Bのclaimで旧結果を通知化する。claim-loopの逐次実行は独立したCLI操作を排他しない。
  加えてstate.ts:363-374のロックは個々のread-modify-writeだけ。通常経路では、公開前read後にclaimが変わってもappendNotification:845-847の再照合が省かれる。旧通知自体は旧claimを保持するが、旧decisionが新documentのdecisionPending／waitingを書き換え得る。publishWaitingEvent:440-474もwaiting.taskId／executionIdとclaimを照合しない。
  最小修正案：認証済みIngressの既存accepted-command→result Context受渡しで通常結果の発生元を保持し、結果・progress・eventのrepository更新と通知追加で、ロック取得後のclaim／session／generation／scopeを再照合する。WAITING送信もwaitingとclaimのTask／Execution一致を要求する。新wire契約や現在claimからの発生元推測は不要。
  WorkflowはKEEP：task-workflow-results.ts:166-177の認証済みreceipt、state.ts:633-637／696-704のsource照合、append:847のロック内source＋九項目照合により、旧Executionと読取後のclaim差替えを拒否する。stage operationをclaim operationへ同一化してはならない。
  既存C3 Integration:524は通常結果の成功、Process Test:64は更新保持、Workflow Unit:174-231は相関拒否を確認するが、この競合は検証していない。必要な公開テストは、A停止後B保存を挟んだ旧結果公開、および公開read後・locked update前の差替えで通知／waiting／repositoryがBを汚さないこと。いずれも未実行。
- 報告（未検証）: F2／operation省略は公開Consumerの不整合を確認、本番到達性は未確定。九項目の意味所有者はsrc/runtime/cli-task-coordinator.ts:449-461のnotificationMatchesClaim。受信・配送・再送はこれを使うが、runner-task-watch.ts:33-38とrunner-task-command-defaults.ts:49-53はoperationIdを省く。HostのtaskContext（remote-cancel-production-host.ts:1961-1968）はclaimと全Journalを直接返す。authorizeTaskWatchは本人・現在Session・読取権限を確認するが通知相関は確認しない。state.ts:241-283のdocument検証も各通知のSchema／serialized一致だけで、履歴と現claimの九項目一致は保証しない。
  公開状態としての具体例は既存Process Test:64-81とprocess-fixture.ts:53-55：同じExecutionのままclaim.operationIdだけをclaim-nextへ変更し、元operationの通知を保持する。この状態をwatchへ渡すと旧operationのWorker結果を採用する。相当する未回答decisionは回答候補になり、回答済みdecisionならwatchのanswered判定からRESUME_REQUIREDになり得る。ただし、このfixtureは受理済みServer claimを取得していない。認可済み本番操作だけで同Execution・別claim operationの履歴を生成できる証拠は今回のScopeでは確定できず、本番欠陥とは断定しない。通常のRESUMEは新Executionを作るため、それだけではこの条件を証明できない。
  operationの区別：Workflow通知のoperationIdは生成時claim.operationId（state.ts:775／807）。stage operationはworkflowSource.trace.operationIdに保存され、answerDecision:844-854でdecisionOperationIdへ使用される。回答操作自身のoperationId／answerOperationIdは第三の識別子。したがってstage対応を理由に通知とclaimのoperation照合を省く必要はない。
  条件付き最小修正案は、上記二Consumerの通知絞込みだけに既存九項目matcherを使うこと。回答済み除外・同operation再試行、waiting.notificationId優先、曖昧候補拒否、既存error優先順を保持する。watchの回答済み判定も絞込み後に行い、240KiB／128件制限、権限確認、WAITINGかつ通知未到着ならpending=nullを維持する。構造整理だけを理由に必須修正とはしない。
  既存Test：watch.test.ts:16はExecution不一致、:66は通知未到着WAITING、:72はbyte上限。command-defaults.test.ts:31はTask／Execution／choice拒否。interaction.test.ts:34は回答保存・別回答operation拒否・非自動再開。operationだけ異なる通知のConsumer拒否や、回答済み旧operationからの誤ったRESUME_REQUIREDを検証するTestは確認できなかった。追加するならこの公開Context入力と、正しいclaim operation／異なるstage operation／回答operationの対照例に限定する。

## Follow-up

- F2を本番欠陥または根拠付きKEEPへ確定するには、同Executionに対する受理済みCLI claim operationの一意性・再送規則の既存所有者Evidenceが必要。今回のread_scopeにControl Plane実装は含まれないため、追加アクセスは行っていない。
