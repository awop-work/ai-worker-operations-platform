# control-cli-read-applied-review-20261106 実行Summary

- Task: control-cli-read-applied-review-20261106
- Worker: slot-1
- Attempt: 5fde6ffa-b622-43b8-9053-01eeaff0450c
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-06T01:33:44.104Z

## 実行結果

指定範囲の現行差分、HEADの旧実装、正式Ticket、対象テストを読み取り専用で照合した。明確な挙動・認可の退行は確認できなかった。実DBの挙動は制約により未検証。

## 変更Path

- なし

## 検証

- git diff -- <指定されたproduction sourceとテスト>: CLI Task readに関係する差分を確認。テストは実行していない。
- git show HEAD:src/control-server/task-assignment/cli-task-read-production.ts: 旧実装のtransaction境界とエラー分類を比較した。

## Findings

- 報告（未検証）: 観測: src/control-server/task-assignment/cli-task-read-production.ts:399-484では、Session、Runner identity、Binding、Membership、Permissionの5拒否が旧実装と同じ順序で判定され、拒否後にTask取得へ進まない。tests/unit/awop-09-22-c2-d1-control-cli-task-read.test.ts:282-327は各拒否と優先順位をモックで確認している。
- 報告（未検証）: 観測: production sourceの同:795-813では、各read呼び出しに局所的なpendingDenialを持ち、装飾したError factoryを使わず通常のErrorをthrowしてrollbackを促す。同一Errorの再送出時だけ保留した拒否を返す。既存のreasonCode付き外部Errorの分類は維持され、通常のtransactionエラーはTASK_READ_UNAVAILABLEになる。無効principalは従来どおりtransaction内でIDENTITY_UNAVAILABLEを返す。
- 報告（未検証）: 提案: tests/unit/awop-09-22-c2-d1-control-cli-task-read.test.ts:330-401に、並行する2呼び出しで異なる拒否を返すケースと、成功側のcommit失敗、拒否側のrollbackが別Errorで失敗するケースを追加すると、呼び出し間の分離と失敗時の分類を回帰検証できる。現状のcommitテストは拒否時にcommitへ進まないことを確認するが、実際のcommit失敗やrollback失敗は再現していない。
- 報告（未検証）: 未検証: tests/integration/awop-09-22-c2-d1/task-read.test.ts:482-583は本人・越境・権限喪失・Session失効と非Mutationを検査するが、実DBを使用していないため、今回の変更後のPrisma rollback時のError同一性やPostgreSQLでの結果は確認できていない。Ticketに過去のDB成功記録はあるが、今回の未コミット差分の実行証拠ではない。

## Follow-up

- なし
