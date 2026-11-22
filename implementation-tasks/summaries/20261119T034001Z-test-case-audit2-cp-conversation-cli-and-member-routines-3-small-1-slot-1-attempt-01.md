# test-case-audit2-cp-conversation-cli-and-member-routines-3-small-1 実行Summary

- Task: test-case-audit2-cp-conversation-cli-and-member-routines-3-small-1
- Worker: slot-1
- Attempt: 8e343235-0404-46f4-9666-2c82fcae8ba5
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-19T03:40:01.860Z

## 実行結果

固定リビジョン e093d39b45979b5e05303a6bb7f6600b8e4b0c6f の23宣言を読み取り専用で判定した。21宣言は残し、1宣言は削除可能、1宣言は有効な検証へ統合後に削除可能と判断した。テストや実アプリ、DBは実行していない。

## 変更Path

- なし

## 検証

- CASE|tests/unit/awop-09-21-c8-integration-confirmation-evidence-repository.test.ts|175|残す|有効な実行から確認結果を再送した際、Evidenceが重複作成されると統合記録の冪等性が壊れる。STARTINGとRUNNINGを含む。|src/control-server/persistence/integration-confirmation-evidence-repository.ts:398、src/control-server/runner-transport/task-transport.ts:2887、requirements/04-workflow.md:228: 確認
- CASE|tests/unit/awop-09-21-c8-integration-confirmation-evidence-repository.test.ts|205|残す|Runnerが不一致を返した場合に確認済みEvidenceを作成すると、未統合の変更を統合済みと誤認し得る。|src/control-server/persistence/integration-confirmation-evidence-repository.ts:385、requirements/04-workflow.md:228: 確認
- CASE|tests/unit/awop-09-21-c8-integration-confirmation-evidence-repository.test.ts|226|残す|無効化済みExecutionから遅延結果が届いた場合、Evidenceを保存すると古い実行の結果が現行状態に混入する。|src/control-server/persistence/integration-confirmation-evidence-repository.ts:327、src/control-server/runner-transport/task-transport.ts:2884: 確認
- CASE|tests/unit/awop-09-21-c8-integration-confirmation-evidence-repository.test.ts|235|残す|異なるExecutionの既存Evidenceと同じ識別子を受けた際に上書きや新規作成を許すと、結果の帰属が壊れる。|src/control-server/persistence/integration-confirmation-evidence-repository.ts:398、src/control-server/persistence/integration-confirmation-evidence-repository.ts:423: 確認
- CASE|tests/unit/awop-09-21-c8-integration-confirmation-evidence-repository.test.ts|246|残す|保存中の例外を固定エラーに変換し、呼出側に失敗を返す境界を確認する。モックの手動ロールバックは実DBの原子性の証明にはならない。|src/control-server/persistence/integration-confirmation-evidence-repository.ts:515、src/control-server/persistence/integration-confirmation-evidence-repository.ts:550: 確認
- CASE|tests/unit/awop-09-21-c8-integration-confirmation-evidence-repository.test.ts|270|残す|結果受付側のTransactionを使わず独立保存すると、後続の結果保存失敗時にEvidenceだけが残り得る。このモックはTransactionの利用を確認するが実DB rollbackを証明しない。|src/control-server/runner-transport/task-transport.ts:2882、src/control-server/persistence/integration-confirmation-evidence-repository.ts:534、tests/unit/awop-05-11-c1-task-transport.test.ts:1317: 確認
- CASE|tests/unit/awop-09-21-c8-integration-confirmation-runner-result.test.ts|93|残す|SnapshotとRunnerの内容表現の照合、保存後の再読込、内容改変やRepository不一致の拒否が壊れると正しい確認が失敗するか異なる変更を確認済みとし得る。|src/control-server/workflow/integration-confirmation-contract.ts:964、requirements/04-workflow.md:228: 確認
- CASE|tests/unit/awop-09-21-c8-integration-confirmation-runner-result.test.ts|110|残す|内容不一致時はWAITINGを維持し、Runnerの生メッセージの代わりに定型理由を返す必要がある。132行は定型文の具体的な内容までは確認しない。|src/control-server/workflow/integration-confirmation-contract.ts:919、tests/unit/awop-09-21-c8-integration-confirmation-runner-result.test.ts:132、requirements/04-workflow.md:228: 確認
- CASE|tests/unit/awop-09-21-c8-integration-confirmation-runner-result.test.ts|132|残す|対応する複数の未確認理由を含むRunner結果が届いたとき、いずれかの理由が拒否・欠落すると待機理由を正しく伝えられない。110行は1種類のみを確認する。|src/control-server/workflow/integration-confirmation-contract.ts:919、tests/unit/awop-09-21-c8-integration-confirmation-runner-result.test.ts:110、requirements/04-workflow.md:228: 確認
- CASE|tests/unit/awop-09-21-c8-integration-confirmation-runner-result.test.ts|149|残す|外部Runnerがprototype由来の文字列を理由コードとして送るとき、辞書の継承プロパティを許容コードと誤認すれば不正な理由が受理される。|src/control-server/workflow/integration-confirmation-contract.ts:924、src/control-server/runner-transport/task-transport.ts:2875: 確認
- CASE|tests/unit/awop-09-21-c8-integration-confirmation-runner-result.test.ts|161|削除可|疎配列、配列要素getter、配列独自のmapプロパティはJSON経由のRunner入力では生成されず、この宣言は実際の境界で届く不正配列を確認しない。JSONで表現できる不正理由コードは149行で確認する。|src/control-server/runner-transport/task-transport.ts:2875、src/control-server/workflow/integration-confirmation-contract.ts:919、tests/unit/awop-09-21-c8-integration-confirmation-runner-result.test.ts:149: 確認
- CASE|tests/unit/awop-09-21-c8-integration-confirmation-runner-result.test.ts|179|残す|CONFIRMEDとintegrationConfirmed=falseが矛盾するRunner結果を受理すると、確認されていない結果をEvidenceとして扱うおそれがある。|src/control-server/workflow/integration-confirmation-contract.ts:995、requirements/04-workflow.md:226: 確認
- CASE|tests/unit/awop-09-21-c8-integration-confirmation-runner-result.test.ts|191|残す|手動指定Commitを受けたWeb操作がサーバー側の要求ポートへ対象Repositoryを渡せないと、利用者は統合確認を開始できない。|src/control-server/workflow/integration-confirmation-web-operation.ts:665、src/control-server/workflow/integration-confirmation-web-operation.ts:732、requirements/04-workflow.md:226: 確認
- CASE|tests/unit/awop-09-22-c1/command-result-waiting-safe-stop.test.ts|86|残す|CLIの判断待ちによるTask versionの1回の進行後に、同じSTARTの安全停止結果が届くとき、通常のversion一致だけを適用すると正当な結果を棄却する。|src/control-server/persistence/command-outbox/command-result-waiting-safe-stop.ts:65、src/control-server/persistence/command-outbox/command-result-applicability.ts:237、requirements/04-workflow.md:116: 確認
- CASE|tests/unit/awop-09-22-c1/command-result-waiting-safe-stop.test.ts|91|残す|versionがさらに進んだ結果、別種コマンド、started=falseの結果を例外的に適用すると、古い結果で現行状態を更新し得る。|src/control-server/persistence/command-outbox/command-result-waiting-safe-stop.ts:71、src/control-server/persistence/command-outbox/command-result-applicability.ts:237: 確認
- CASE|tests/unit/awop-09-22-c1/command-result-waiting-safe-stop.test.ts|125|残す|TaskがWAITINGでもQueue versionが変化した場合やExecutionがWAITINGでない場合に例外を適用すると、異なる状態の結果を受理し得る。|src/control-server/persistence/command-outbox/command-result-waiting-safe-stop.ts:79、src/control-server/persistence/command-outbox/command-result-applicability.ts:237: 確認
- CASE|tests/unit/awop-09-22-c1/command-result-waiting-safe-stop.test.ts|155|残す|結果versionが未設定の既存レコードではexpected versionへフォールバックし、1増分のみ認める必要がある。数値境界の異常値は補助的な防御であり、この宣言には到達可能なフォールバックの検証も含まれる。|src/control-server/persistence/command-outbox/command-result-waiting-safe-stop.ts:74、src/control-server/persistence/command-outbox/command-result-waiting-safe-stop.ts:81: 確認
- CASE|tests/unit/awop-09-22-c1/command-result-waiting-safe-stop.test.ts|173|統合後削除可|各入力のsafeSummaryにresultStatusがなく、safeStopResultの検査より前に全件falseになるため、改変された停止証拠の拒否を実証していない。91行へresultStatus=FAILEDを含む入力を追加し、signal・reason・余分なフィールド・statusの各変更を個別に検証してから削除する。|tests/unit/awop-09-22-c1/command-result-waiting-safe-stop.test.ts:91、tests/unit/awop-09-22-c1/command-result-waiting-safe-stop.test.ts:182、src/control-server/persistence/command-outbox/command-result-waiting-safe-stop.ts:57: 確認
- CASE|tests/unit/awop-09-22-c1/control-command-claim.test.ts|92|残す|CLI受領の保存済みメタデータから正式なSTART payloadとdigestを組み立てられないとRunnerがTaskを開始できない。近いWeb受領のテストは別のprovenanceを使う。|src/control-server/runner-transport/task-transport.ts:963、tests/unit/awop-05-11-c1-task-transport.test.ts:1280、requirements/12-acceptance-scenarios.md:37: 確認
- CASE|tests/unit/awop-09-22-c1/control-command-claim.test.ts|133|残す|CLI受領メタデータに想定外フィールドがある場合、変換を許すと変更された保存内容からコマンドが生成され得る。Web受領のprovenance検証は別経路である。|src/control-server/runner-transport/task-transport.ts:982、tests/unit/awop-05-11-c1-task-transport.test.ts:1280: 確認
- CASE|tests/unit/awop-09-22-c3-d1/cli-task-waiting-state.test.ts|8|残す|CLIから判断要求が届いた場合、正式な待機理由・担当者・解除操作を設定できず、判断内容を安全な待機情報に混入させる回帰を検出する。|src/control-server/runner-transport/task-transport.ts:2995、src/control-server/task-assignment/cli-task-waiting-state.ts:132、requirements/04-workflow.md:116: 確認
- CASE|tests/unit/awop-09-22-c3-d1/cli-task-waiting-state.test.ts|33|残す|CLI Sessionが利用不能または古い場合、再接続を要するWAITINGとして扱えないと担当者が解除方法を判断できず、生詳細を保存する回帰も起こり得る。|src/control-server/task-assignment/cli-task-waiting-state.ts:138、src/control-server/runner-transport/task-transport.ts:2995、requirements/04-workflow.md:116: 確認
- CASE|tests/unit/awop-09-22-c3-d1/cli-task-waiting-state.test.ts|52|残す|理由の欠落や矛盾したWAITING通知を受理すると、不正な入力から誤った正式待機状態を作り得る。PROGRESSの直接入力は補助的な検証である。|src/control-server/task-assignment/cli-task-waiting-state.ts:74、src/control-server/task-assignment/cli-task-waiting-state.ts:114、src/control-server/runner-transport/task-transport.ts:2995: 確認

## Findings

- 報告（未検証）: 173行のテストは停止証拠の各変種を検査する前に共通の必須条件で失敗している。
- 報告（未検証）: 246行と270行のモックは実DBのrollbackを証明しない。保持の判断はそれぞれエラー境界と既存Transactionの利用に基づく。

## Follow-up

- なし
