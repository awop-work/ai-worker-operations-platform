# test-case-audit2-cp-replay-outbox 実行Summary

- Task: test-case-audit2-cp-replay-outbox
- Worker: slot-2
- Attempt: 075aefa8-efb1-4d11-aa80-6a3f3369b519
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-18T17:02:14.688Z

## 実行結果

指定された25宣言を1回ずつ報告した。固定コミットと作業ツリーの状態を確認した。Result受領とOutboxの主要な保護は残す判断とした一方、Replay専用経路の本番呼び出しと一部の代替テストを確認できず、削除可否が未判定のケースが残る。

## 変更Path

- なし

## 検証

- git rev-parse HEAD; git status --short: HEADはe093d39b45979b5e05303a6bb7f6600b8e4b0c6f。statusの出力は空。
- 読み取り専用で指定テスト、関連する実装とrequirementsを照合: 25宣言を数えた。テスト実行、DB接続、外部接続、ファイル変更は行っていない。
- CASE|tests/integration/awop-09-02-C1-result-replay-stale-guard.test.ts|523|未判定|transaction内のstale replay拒否で先行書込みがrollbackされないと部分更新が残る。ただしReplay repositoryの本番利用経路を確認できない|src/control-server/persistence/command-outbox/command-replay-repository.ts:480; tests/integration/awop-09-02-C1-result-replay-stale-guard.test.ts:523: 本番利用経路と、利用がない場合の保守対象判断が必要。
- CASE|tests/integration/awop-09-02-C1-result-replay-stale-guard.test.ts|551|残す|永続Resultの再読込時にExecution、世代、Session、認可や順序が変わると古い結果を適用する危険がある。実DBの状態変更を伴う|src/control-server/persistence/command-outbox/command-result-repository.ts:419; requirements/05-local-runner.md:143; tests/integration/awop-09-02-C1-result-replay-stale-guard.test.ts:551: 本テストにはReplay専用部分も含むが、Result再読込の実DB検証を維持する判断。
- CASE|tests/integration/awop-09-02-C1-result-replay-stale-guard.test.ts|846|残す|新しい試行が終了した後に古いWAITING試行へ戻ると古いResultを適用し得る|src/control-server/persistence/command-outbox/command-result-authorization.ts:496; requirements/03-request-contract.md:60; tests/integration/awop-09-02-C1-result-replay-stale-guard.test.ts:846: 実DBの試行順と状態を検証する。
- CASE|tests/integration/awop-09-02-C1-result-replay-stale-guard.test.ts|938|残す|古いClaimのattempt番号が大きい場合に現在ClaimのExecutionを選べないと旧Resultの誤適用または現Resultの拒否が起きる|src/control-server/persistence/command-outbox/command-result-authorization.ts:430; tests/integration/awop-09-02-C1-result-replay-stale-guard.test.ts:938; tests/unit/awop-09-02-C1-result-replay-stale-guard.test.ts:963: unitの偽DBとは異なり実DBのClaim・Execution選択を検証する。
- CASE|tests/unit/awop-09-02-C1-result-replay-stale-guard.test.ts|541|残す|別Projectの行や送信・ACK時刻が不整合な行をOutboxから読み出すと配送状態を誤認し得る|src/control-server/persistence/command-outbox/command-outbox-repository-mapping.ts:113; src/control-server/persistence/command-outbox/command-outbox-repository.ts:294; tests/unit/awop-09-02-C1-result-replay-stale-guard.test.ts:541: Project境界と永続行の不整合の検証を維持する。
- CASE|tests/unit/awop-09-02-C1-result-replay-stale-guard.test.ts|648|未判定|同一operationで識別子やpayloadが変化した場合に別内容を同一操作と誤認し得る。670も同じ比較を通るが、全入力と本番利用箇所の代替関係は未確認|src/control-server/persistence/command-outbox/command-replay-identity.ts:65; tests/unit/awop-09-02-C1-result-replay-stale-guard.test.ts:670: 670が全変更と優先順位を同じ製品経路で代替するかの照合が必要。
- CASE|tests/unit/awop-09-02-C1-result-replay-stale-guard.test.ts|670|未判定|任意識別子の相違や競合優先順位が崩れると別Commandを同一視し得るが、Replay repositoryの本番呼び出しが未確認|src/control-server/persistence/command-outbox/command-replay-repository.ts:168; tests/unit/awop-09-02-C1-result-replay-stale-guard.test.ts:648: 本番呼び出しと648の代替範囲の確認が必要。
- CASE|tests/unit/awop-09-02-C1-result-replay-stale-guard.test.ts|697|残す|保存済みResultと再送のidentity、状態、sequenceが異なるのに同一と判定すると結果を誤って重複扱いし得る|src/control-server/persistence/command-outbox/command-replay-identity.ts:57; src/control-server/persistence/command-outbox/command-result-repository-support.ts:202; src/control-server/runner-transport/task-transport.ts:2910: Result受領の比較処理につながる。
- CASE|tests/unit/awop-09-02-C1-result-replay-stale-guard.test.ts|725|未判定|未通知操作の再送時に重複書込み、内容相違や古いcontextの受理が起き得るが、Replay repositoryの本番利用が未確認|src/control-server/persistence/command-outbox/command-replay-repository.ts:255; tests/integration/awop-09-02-C1-result-replay-stale-guard.test.ts:551: 本番経路と統合テストが各分岐を代替するかの確認が必要。
- CASE|tests/unit/awop-09-02-C1-result-replay-stale-guard.test.ts|792|未判定|ストレージ例外がReplay拒否を偽装すると障害分類や安全なエラー出力が崩れ得るが、本番呼び出しが未確認|src/control-server/persistence/command-outbox/command-replay-repository.ts:152; tests/unit/awop-09-02-C1-result-replay-stale-guard.test.ts:792: 呼び出し元のエラー処理と代替テストの確認が必要。
- CASE|tests/unit/awop-09-02-C1-result-replay-stale-guard.test.ts|813|未判定|内容相違の監査記録に失敗した際に拒否処理が誤って成功すると監査不能な操作になるが、Replay repositoryの本番利用が未確認|src/control-server/persistence/command-outbox/command-replay-repository.ts:206; tests/unit/awop-09-02-C1-result-replay-stale-guard.test.ts:813: 本番利用と監査失敗時の上位挙動の確認が必要。
- CASE|tests/unit/awop-09-02-C1-result-replay-stale-guard.test.ts|832|未判定|世代・Execution・Sessionの変更、期限境界、重複やsequence欠落を誤判定すると古い結果を適用し得る。551は近いが期限ちょうど等の代替は未確認|src/control-server/persistence/command-outbox/command-result-repository.ts:419; tests/integration/awop-09-02-C1-result-replay-stale-guard.test.ts:551; tests/unit/awop-09-02-C1-result-replay-stale-guard.test.ts:832: readForReplayの本番呼び出しと境界条件の代替が必要。
- CASE|tests/unit/awop-09-02-C1-result-replay-stale-guard.test.ts|963|未判定|Claim世代をまたいでattempt番号だけでExecutionを選ぶと旧Resultを適用し得る。938が実DBで類似条件を検証するが、unit内の全分岐との一致は未確認|src/control-server/persistence/command-outbox/command-result-authorization.ts:430; tests/integration/awop-09-02-C1-result-replay-stale-guard.test.ts:938: 938が本ケースの全条件を代替するか確認が必要。
- CASE|tests/unit/awop-09-02-C1-result-replay-stale-guard.test.ts|1084|残す|受信時刻が古くても現在のLeaseが期限切れならResultの新規受領と再読込を拒否しないと失効後の結果を受け入れる|src/control-server/persistence/command-outbox/command-result-authorization.ts:547; src/control-server/persistence/command-outbox/command-result-repository.ts:268; requirements/05-local-runner.md:143: Outboxに保存された期限より現在Leaseの期限が早い条件を検証する。
- CASE|tests/unit/awop-09-02-C1-result-replay-stale-guard.test.ts|1128|残す|Result再送時に二重保存や二重ACK、内容相違の見逃し、別Projectからの参照が起きると状態と認可境界が壊れる|src/control-server/persistence/command-outbox/command-result-repository.ts:246; src/control-server/runner-transport/task-transport.ts:2910; requirements/12-acceptance-scenarios.md:313: 受領経路の冪等性、ACK、Project分離を検証する。
- CASE|tests/unit/awop-09-02-C1-result-replay-stale-guard.test.ts|1185|未判定|未発行の例外をrepository固有例外と誤認すると例外処理が誤る可能性があるが、native Errorのmetadataや属性を含む各assertionの利用側要件と代替が未確認|src/control-server/persistence/command-outbox/command-result-repository-support.ts:106; tests/unit/awop-09-02-C1-result-replay-stale-guard.test.ts:1185: 例外guardの実利用と意味のあるassertionを分け、代替を照合する必要がある。
- CASE|tests/unit/awop-09-02-C1-result-replay-stale-guard.test.ts|1237|未判定|別transactionや時計で監査すると拒否の監査先や時刻が誤るが、Replay repositoryの本番利用が未確認。receiverやobject形状のassertionも含む|src/control-server/persistence/command-outbox/command-replay-repository.ts:255; tests/unit/awop-09-02-C1-result-replay-stale-guard.test.ts:1237: 利用経路と監査に必要な条件を確認したうえでassertion単位の整理が必要。
- CASE|tests/unit/awop-09-02-C1-result-replay-stale-guard.test.ts|1285|未判定|複数repositoryでDBや時計が共有されると別transactionの行や監査時刻が混ざり得るが、Replay repositoryの本番利用が未確認|src/control-server/persistence/command-outbox/command-replay-repository.ts:255; tests/unit/awop-09-02-C1-result-replay-stale-guard.test.ts:1285: 複数インスタンスを使う本番経路と1237の代替範囲の確認が必要。
- CASE|tests/unit/awop-09-02-C1-result-replay-stale-guard.test.ts|1315|未判定|不正時計で監査を記録できない場合の拒否と初期化時の検証順を扱うが、利用側の契約と本番到達性が未確認|src/control-server/persistence/command-outbox/command-replay-repository.ts:255; tests/unit/awop-09-02-C1-result-replay-stale-guard.test.ts:1315: 本番での注入オプションと監査失敗の代替検証が必要。
- CASE|tests/unit/awop-09-02-C1-result-replay-stale-guard.test.ts|1332|残す|異なるProject、Claim、Runner、Session、世代のLeaseや期限切れLeaseを受け入れると失効後のResultを適用し得る。Cancelでは解放済みLeaseを扱う|src/control-server/persistence/command-outbox/command-result-authorization.ts:259; src/control-server/persistence/command-outbox/command-result-repository.ts:268; requirements/05-local-runner.md:143: 通常受領とCancel時のLease条件を検証する。
- CASE|tests/unit/awop-09-02-C1-result-replay-stale-guard.test.ts|1375|未判定|認可状態をインスタンス間やtransaction間で再利用すると権限失効後も受領し得る。一方、object形状のassertionはその影響と別である|src/control-server/persistence/command-outbox/command-result-authorization.ts:399; tests/integration/awop-09-02-C1-result-replay-stale-guard.test.ts:551; tests/unit/awop-09-02-C1-result-replay-stale-guard.test.ts:1375: 551がtransaction間の再読込と各失効条件を十分代替するかの確認が必要。
- CASE|tests/unit/awop-09-02-C1-result-replay-stale-guard.test.ts|1394|未判定|不正なMembershipで権限検索に進み誤認可すると失効後のResultを受け入れ得るが、プロパティ読取順のassertionが必要かは未確認|src/control-server/persistence/command-outbox/command-result-authorization.ts:399; tests/unit/awop-09-02-C1-result-replay-stale-guard.test.ts:1394: 拒否の実効条件と詳細な読取順を分離し、近い失効テストとの代替を確認する必要がある。
- CASE|tests/unit/awop-09-02-C1-result-replay-stale-guard.test.ts|1426|残す|外側transaction内のResult受領でACKや重複判定が崩れると結果と配送状態が食い違う。偽DBテスト自体はrollbackの原子性を証明しない|src/control-server/persistence/command-outbox/command-result-repository.ts:332; src/control-server/persistence/command-outbox/command-result-repository.ts:382; src/control-server/runner-transport/task-transport.ts:2910: transaction-boundの作成・重複・ACKを検証する。実DB rollbackは別途確認が必要。
- CASE|tests/integration/awop-06-02-C1-command-outbox-transaction.test.ts|188|残す|Claim成立時にLease、Reservation、Execution、Outboxが揃わない、またはoperationとExecutionが不一致だと実行予約が配送されないか別操作として扱われる|src/control-server/task-assignment/claim-reservation/claim-reservation-transaction.ts:1; tests/integration/awop-06-02-C1-command-outbox-transaction.test.ts:188; requirements/06-task-assignment.md:43: 次のC0テストは再読出しを検証するが、全関連行の件数とidentityの検証は同一ではない。
- CASE|tests/integration/awop-09-02-C0-durable-command-outbox.test.ts|226|残す|Claim確定後に新しいOutbox repositoryから未通知Commandを回収できないと再起動後に配送が失われる。同一identityでpayload変更を許すと別内容を誤配送し得る|src/control-server/persistence/command-outbox/command-outbox-repository.ts:294; tests/integration/awop-09-02-C0-durable-command-outbox.test.ts:226; tests/integration/awop-06-02-C1-command-outbox-transaction.test.ts:188: 06側は再読出しrepositoryによる回収とpayload相違拒否を代替しない。

## Findings

- 報告（未検証）: 観測: src内の検索ではcreateCommandReplayRepository、createTransactionBoundCommandReplayRepository、readForReplayの定義以外の本番呼び出しを確認できなかった。公開APIや動的利用の不存在までは証明していない。
- 報告（未検証）: 観測: Result repositoryのtransaction-bound利用はRunner transportなどにあり、Result作成とACKの実装に接続している。
- 報告（未検証）: 提案: 未判定のReplay関連ケースは、所有者に利用予定と契約を確認し、近接テストの具体的な代替範囲を照合してから削除を判断する。

## Follow-up

- 未判定ケースについてReplay repositoryとreadForReplayの本番利用予定、必要な契約、および候補テスト間の全分岐の代替関係を確認する。
