# AWOP-13-05: DB排他と内容同一性の技術スパイク

- 状態：DONE
- 優先度：P0
- 見積もり：5人日
- 対応要件：`requirements/03-request-contract.md` 5.1、`requirements/04-workflow.md` 7.7〜7.9、`requirements/06-task-assignment.md` 9.1〜9.2、`requirements/10-deployment-and-quality.md` 18.2
- 対応AC：AC-03、AC-08、AC-13、AC-14、AC-17、20.1
- 依存：AWOP-13-01

## 目的

PostgreSQLを正本として、占有、重複拒否、stale拒否、Git内容同一性を過度な分散基盤なしで成立させられるか確認する。

## 対象

- [x] Claim、Lease、Reservation、Task Groupの競合Transactionを試作する
- [x] Operation IDとVersionによる重複、逆順、stale Event拒否を試作する
- [x] 検証Snapshot、Commit、Remote、Map更新の内容同一性判定を試作する
- [x] Isolation Level、Lock範囲、再試行条件、失敗時状態を記録する

## 対象外

- 独自Consensus、分散Lock Service、Event Sourcing基盤
- 本番Migrationと全状態遷移の実装

## 受け入れ条件

- [x] 競合実行で占有とReservationの不変条件が破れない
- [x] 同じOperationの再送が二重変更を起こさない
- [x] 異なる内容をDONEへ進められない
- [x] 本番実装へ必要なDB制約とTransaction境界が明文化される

## 検証

- [x] 並行Transaction試験
- [x] stale、重複、逆順Event試験
- [x] Git内容不一致と再送試験

## 実装メモ

まずPostgreSQLの制約と短いTransactionで解く。別の基盤は、この方式で要件を満たせない証拠がある場合だけ検討する。

## Coordinator Review

AWOP-13-05のSpike Script、Integration Test、方式文書、Summary、Migration制約を確認した。初回の実DBEvidenceではFixture値のCHECK制約不一致、変更要求後の再検証では`command_outbox`のExecution Sequence一意制約競合が判明したため、FixtureとOperation競合処理を修正した。

`w2-awop-13-05-fixture-repair` attempt 2の実差分を確認し、Coordinator側で専用`awop_test`をresetして再実行した。Claim／Lease、Task Group、Operation Identity、Content Identityの4件がすべてPassし、同一Operationは`accepted/replay`、異なるOperationのSequence占有は明示拒否、Eventの逆順・stale・重複と`SUCCEEDED`からTask表示`DONE`への遷移も確認した。Fixture cleanupも完了した。`node --check`、安全なSkip実行、対象Lint、Runner Build、`db:validate`、`git diff --check`も成功したため、AWOP-13-05を`DONE`とする。Deadlock／Serialization Failureの本番Retry、Controller全状態遷移、外部Git／Provider連携は後続対象とする。
