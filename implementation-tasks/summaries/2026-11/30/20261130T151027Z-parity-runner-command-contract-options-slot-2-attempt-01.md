# parity-runner-command-contract-options 実行Summary

- Task: parity-runner-command-contract-options
- Worker: slot-2
- Attempt: afac12ea-d4cd-4ceb-af28-30c82b037c67
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-11-30T15:10:27.891Z

## 実行結果

旧ヘルプに列挙された task コマンドと引数を指定された2版のパーサー、dispatcher、自動補完経路で照合した。旧ヘルプに示された有効形式を拒否する新しい必須引数や既定値変更は、静的調査では確認されなかった。

## 変更Path

- なし

## 検証

- git rev-parse 84ab9b8 f25d5bc: 旧版 84ab9b88b281af2aac237c1239f0b1e0951f273a、新版 f25d5bc32fd83dde3bb13ed544780883924e7ff4 を確認。
- git show / git grep による指定コミットの静的照合: 旧ヘルプ、旧補完処理、新パーサー、dispatcher、補完処理を確認。実行テストは行っていない。

## Findings

- 報告（未検証）: 照合対象は旧 84ab9b88b281af2aac237c1239f0b1e0951f273a の src/runtime/runner-local-control.ts:27–45。新版 f25d5bc32fd83dde3bb13ed544780883924e7ff4 の crates/awop-runner/src/main.rs:334–346, 428–455 は、列挙された list、receive、resume、watch、answer を task dispatcher に渡す。
- 報告（未検証）: list: 必須 --project-id、任意 --operation-id／--runner-binding-id／--client は新 task_cli.rs:47–99 で受理される。未指定の操作ID、接続ID、AIの補完も task_cli.rs:145–185 にあり、旧 runner-task-read-defaults.ts:46–75 と対応する。
- 報告（未検証）: receive と resume: 必須 --project-id／--task-id は新 task_cli.rs:47–99 で受理される。resume の前回実行IDの省略と補完は task_cli.rs:303–318 にあり、旧 runner-task-command-defaults.ts:109–124 と対応する。共通の操作ID、接続ID、AIの補完は新 task_cli.rs:145–185。
- 報告（未検証）: watch: --project-id／--task-id は新 task_decision_cli.rs:36–55 で両順序を受理し、status.rs:46–52 と task_terminal.rs:262–265 が監視へ振り分ける。旧 runner-task-watch.ts:15–32 の形式と対応する。
- 報告（未検証）: answer: --project-id／--task-id の対話形式、--choice 指定形式、再試行用 --operation-id は新 task_decision_cli.rs:65–103 で受理される。status.rs:46–62 は choice なしを対話処理へ、choice ありを通常処理へ振り分け、task_decision_cli.rs:333–369 は通知と操作IDを補完する。旧ヘルプおよび runner-task-command-defaults.ts:98–107 と対応する。
- 報告（未検証）: 識別子の許容形式は旧 runner-task-read-defaults.ts:14 と新 transport/cli_task_read.rs:47–55 で一致する。上記はコマンド契約の静的照合であり、実際の接続、受領、判断処理の成功を検証したものではない。

## Follow-up

- なし
