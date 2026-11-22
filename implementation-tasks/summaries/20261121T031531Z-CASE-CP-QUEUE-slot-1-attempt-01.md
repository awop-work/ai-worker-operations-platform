# CASE-CP-QUEUE 実行Summary

- Task: CASE-CP-QUEUE
- Worker: slot-1
- Attempt: 7c0e43db-438c-40cc-861e-75bc1394aadd
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-21T03:15:31.163Z

## 実行結果

g109、g112、g113の重複登録を3件削減し、競合とoutboxの観測を既存ケースへ集約しました。対象の型検査とunit検証は通過しました。実DB検証はCoordinatorによる実行待ちです。

## 変更Path

- tests/integration/awop-06-03-same-task-concurrency.test.ts
- tests/integration/awop-06-02-C1-command-outbox-transaction.test.ts
- tests/integration/awop-06-02-claim-reservation-transaction.test.ts

## 検証

- git diff --check: 通過。
- ./node_modules/.bin/tsc -p [local path omitted] 対象3ファイルと関連unitを含む一時設定で型検査・コンパイル成功。初回の型エラーは修正後に再実行して解消。
- 対象3ファイルと関連unitの一時コンパイル成果物を node --test で実行: 27件成功、失敗0件、DB必須17件はskip。skipは実DB検証の成功として扱っていません。
- ./node_modules/.bin/eslint tests/integration/awop-06-03-same-task-concurrency.test.ts tests/integration/awop-06-02-C1-command-outbox-transaction.test.ts tests/integration/awop-06-02-claim-reservation-transaction.test.ts: 通過。
- npm run typecheck:control-plane-tests: 全体設定の処理が長時間終了しなかったため中断。対象を絞った型検査で代替しました。

## Findings

- 報告（未検証）: g109: 同一AssigneeのDB barrierケースにwinnerの全receipt identityとloserのclaim、lease、reservation、execution、command、operationの不在確認を集約し、重複するfailed concurrent receipt登録を削減。別User競合とresponse lossのケースは維持。
- 報告（未検証）: g112: fake $queryRawの登録を削減。既存unitがP2034、P2010/40001、P2010/40P01の3回試行とversion conflict、無関係エラーの1回試行とsanitized persistence errorを検証。
- 報告（未検証）: g113: outboxの各identity、generation、status、時刻とreplay lookupを既存のreceipt成功ケースへ移動し、独立したoutbox成功登録を削減。caller-owned transactionのrollbackケースは維持。
- 報告（未検証）: 計画第7節と付録g109、g112、g113の本文は提供された読取範囲内では確認できず、タスク契約の受入条件を根拠に作業しました。

## Follow-up

- Coordinatorが新規の専用loopback Postgresで対象integrationを実行し、DB barrier、競合、rollback、response lossおよびoutboxの観測を確認してください。
