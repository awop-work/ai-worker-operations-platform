# R2-W09-review-resume 実行Summary

- Task: R2-W09-review-resume
- Worker: slot-1
- Attempt: 64e9044a-c41b-447d-9f40-b35e9dbd0c05
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-12-19T18:43:56.320Z

## 実行結果

指定範囲の静的レビューで、再開不能または履歴の不整合につながる問題を7件確認した。特に停止応答の消失、再承認後の再指示、手動再開への移行に問題がある。Control Planeの再開処理は停止記録をロックし、新規Executionと提出先を同一トランザクションで保存している。Web本体、Workflow原本、Opsは読み取り範囲外のため、統合差分全体の受入判定は保留する。

## 変更Path

- なし

## 検証

- git branch --show-current / git rev-parse --short HEAD: 対象4リポジトリのphase-2/r2-w09を確認。Runner c3bba8f、Control Plane 8758184、Protocol 40ec9cd5、Spec 62b33e5b。
- git diff --numstat HEAD -- <指定範囲> / git ls-files --others --exclude-standard -- <指定範囲>: 指定範囲の変更と未追跡ファイルを確認。Control Planeに同梱されたWorkflow差分も確認した。
- rg / nl -ba -w1 による要件・実装・試験コードの静的照合: 正式Ticket 5件、AC-26・AC-28、再承認と再開の要件、ProtocolのRust・TypeScript規則、Runnerの受領・停止・履歴・再送、Control Planeの認可・計画採用・再開・提出先保存を照合した。契約に従い実装、テスト、ビルド、外部接続は実行していない。

## Findings

- 報告（未検証）: [高] 自動修正の停止応答を失うと次の実行を受領できない。Runner crates/awop-runner/src/runtime/repair_handoff.rs:960-967 は停止結果を一度送信し、Retryを破棄する。runtime/commands.rs:778 も戻り値を破棄する。サーバーが保存後に応答だけ失うと、Control Plane vendor/workflow/awop-workflow/src/stop_result.rs:354-359 ではACKNOWLEDGEDとなり、task_command_claim.rs:73-77 の再配信対象から外れる。一方、Runnerのrepair_handoff.rs:138,416,568 はNOTIFIEDを必須とする。本人が再指示しても新Executionを開始できない。AWOP-17-10-C9の再起動・再送要件に対し、同一停止結果の照合と通知状態の回復が必要。
- 報告（未検証）: [高] 再承認後に自動修正の上限へ達すると、本人の再指示による新Executionを拒否する。Runner crates/awop-runner/src/runtime/task_change.rs:439-447 は再開後もtaskChangeをinstalled=trueで保持する。runtime/repair_handoff.rs:115-122 と state/cli_task.rs:863-879 はtaskChangeが存在するだけで照会と受領更新を拒否する。tests/stages/repair.rs:745 は一律拒否を試験しているが、正常に採用済みの契約変更との組み合わせを区別していない。AC-26とAWOP-17-10-C9に従い、採用済みの実行・計画・契約が停止履歴と一致する場合の引き継ぎを検証する必要がある。
- 報告（未検証）: [高] 手動再開が通常のRunnerから到達できない。Runner crates/awop-runner/src/runtime/task_change/supervisor.rs:201-218 はRECONCILEに常にAUTOMATICを設定し、START_UNKNOWNでは照会だけを続ける。Control Plane crates/awop-control-plane/src/request_contract_reapproval/change.rs:221-230,727-743 はNOT_STARTEDの観測だけを手動再開の根拠とする。Protocol crates/awop-protocol/src/rules/runner/task_change.rs:575-578 もAUTOMATICへのNOT_STARTED応答を拒否する。Runnerのruntime/task_cli/tests/change.rs:256-263 は模擬サーバーで未開始状態を直接設定し、Control Planeのrunner_task_receipt/reapproval_test.rs:673-692 は観測を直接送信している。AC-28の未開始確認から手動再開までを実際の送受信で接続する必要がある。
- 報告（未検証）: [高] CLIの計画版が拒否された後に訂正できない。Runner crates/awop-runner/src/runtime/task_change.rs:55-68 は旧版より大きい版を許可し、488-520でREVIEWと計画を先に保存する。Control Plane crates/awop-control-plane/src/request_contract_reapproval/change.rs:385-396,459-470 はREVIEWを確定した後のCHECKで要求全体の最大版＋1を求める。例えば旧版と最大版が1のときに3を指定するとCHECKが拒否され、Runnerの495-497が正しい版2への訂正を拒否し、サーバーも別のREVIEWを受け付けない。確定拒否と応答不明を区別し、未採用計画を訂正できる経路が必要。
- 報告（未検証）: [高] CLIの見直し依頼後に認証が失効すると、本人がWebからも見直しを再開できない。Control Plane crates/awop-control-plane/src/request_contract_reapproval/change.rs:385-396 は既存reviewの置換を禁止し、670-686 はCLI起点の場合に元のセッションと認証の有効性を毎回要求する。cli_authorization.rs:136,174-191 では認証に期限がある。REVIEW保存後、RESULT受理前に失効すると元の指示は実行できず、新しいWeb指示も拒否される。runner_task_receipt/reapproval_test.rs:870-878 は開始後の失効しか確認していない。旧認証の拒否を維持しながら、未採用の依頼を本人が失効させて再依頼できるようにする必要がある。
- 報告（未検証）: [高] 確認済みの旧CLI受領が再承認の入口で除外される。Control Plane crates/awop-control-plane/src/task_submission/legacy.rs:140-148 は提出先確認時にlegacy-で始まる操作IDと確認内容のダイジェストを保存する。task_submission/resume.sql:63-73 は旧受領の出所と確認版を明示的に照合するが、request_contract_reapproval/change.sql:58-65 はCLIの元STARTと確認後の受領の操作ID・ダイジェスト一致を要求する。旧CLI受領ではこの一致が成立せず、Webからも停止記録を取得できない。AWOP-17-14-C16とAWOP-17-11-C4に従い、確認済み旧受領の照合条件を入口と保存処理で揃える必要がある。
- 報告（未検証）: [高] 通常のCheckpoint再開にも修正履歴専用の開始条件が適用される。Runner crates/awop-runner/src/runtime/commands.rs:807-833,880-886 は通常の実装工程すべてに履歴照合を適用する。runtime/repair_handoff.rs:345-351 は履歴が空なら初回実行だけを許可し、449-454 は再承認・修正上限以外の実行切替に同一受領と直前工程からの連続性を要求する。通常再開はstate/cli_task.rs:969-992 でresumeRequestと新しいclaimを保存し、Control Plane crates/awop-control-plane/src/task_submission/resume.rs:119-144 は新しい実装STARTを発行するため、この条件を通過できない。requirements/05-local-runner.md:125 の通常復旧を維持し、通常再開の受領証明と修正上限の再指示を区別する必要がある。

## Follow-up

- 停止結果のDB確定直後にHTTP応答を失わせ、Runner再起動後に同じ停止を照合して本人の再指示を一度だけ実行できることを確認する。
- 再承認後の新Executionから修正上限到達・本人再指示・再停止までと、通常のCheckpoint再開後の最初の実装工程を、実際のRunner受領経路で確認する。
- 実際のRunnerとControl Planeを接続し、未開始確認、CLI計画版の訂正、計画採用前の認証失効後のWeb再依頼、確認済み旧CLI受領の再承認を検証する。
- 統合差分全体の判定には、今回の読み取り範囲外であるWeb、Workflow原本、Opsの対応箇所のレビュー結果が必要。
