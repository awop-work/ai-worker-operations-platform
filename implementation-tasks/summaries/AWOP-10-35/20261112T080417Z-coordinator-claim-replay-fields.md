# 受領再送の必須項目整理

- Task: AWOP-10-35
- Worker: coordinator
- Outcome: 局所変更済み、実DB検証待ち
- Execution Repository: control-plane

## 実行結果

保存済み受領の再送で必要なExecution、version、Claim、Lease、Change Reservationの30項目を一つの一覧にまとめ、検証済みの型を同じ一覧から導出した。NULLを拒否する順序、エラー優先順位、Session／Generationと識別子の照合、任意のrangeの扱いは維持した。

## 変更Path

- `src/control-server/task-assignment/claim-reservation/claim-reservation-replay.ts`
- `tests/unit/awop-06-03-claim-reservation-faults.test.ts`

## 検証

- 変更前後の必須項目30件と読込順の比較、型検査、Lint、対象単体17件: 成功。
- 読込短絡を追加テストし、独立レビューで具体的な回帰は確認されなかった。反映内容の一致と`git diff --check`も成功。
- 実DBの正常再送・競合は既存の`awop-06-03-same-task-concurrency.test.ts`にあり、最終段階に実行する。今回の実DB成功は未確認。

## 受入

共通CLIに指定されたレビュー完全性評価がないため、独立レビュー報告は正式受入とは扱っていない。
