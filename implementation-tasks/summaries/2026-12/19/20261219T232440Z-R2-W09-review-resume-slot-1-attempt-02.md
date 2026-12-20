# R2-W09-review-resume 実行Summary

- Task: R2-W09-review-resume
- Worker: slot-1
- Attempt: b81ff52c-fe12-4451-8fe1-6c0cc46e5972
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-12-19T23:24:40.337Z

## 実行結果

指定範囲の静的レビューを完了した。前回7件に対する修正を確認したが、応答消失、セッション交代、再承認と通常復旧の組み合わせなどに残る不具合を8件確認した。停止結果の照合、旧受領の範囲更新、失効前の計画訂正、再開処理の排他制御には改善を確認した。実行試験は行っておらず、統合差分全体の受入判定は対象外。

## 変更Path

- なし

## 検証

- git rev-parse --abbrev-ref HEAD / git rev-parse --short=8 HEAD: 対象4リポジトリのphase-2/r2-w09を確認。Runner c3bba8f0、Control Plane 87581847、Protocol 40ec9cd5、Spec 62b33e5b。
- git diff --no-ext-diff --stat HEAD -- <指定範囲> / git ls-files --others --exclude-standard -- <指定範囲>: 指定範囲の統合差分と未追跡ファイルを確認。Control Planeに同梱されたWorkflowも確認した。
- git diff --no-ext-diff --check HEAD -- <指定範囲>: 対象4リポジトリの追跡済み差分に空白エラーなし。未追跡ファイルは別途静的に確認した。
- rg -n --heading / nl -ba -w1 による要件・実装・試験コードの照合: 前回Summary、正式Ticket 5件、AC-26・AC-28、再接続要件、ProtocolのRust・TypeScript規則と適合例、Runnerの受領・停止・履歴・再開、Control Planeの認可・計画採用・提出先保存を照合した。Runnerの固定依存は40ec9cd5と一致。契約に従い実装、ビルド、テスト、外部接続は実施していない。Coordinatorの動作確認結果は提供情報として扱った。

## Findings

- 報告（未検証）: [高] 実装結果の保存直後に応答を失うと、次の検証を開始できない。Runner crates/awop-runner/src/runtime/result.rs:405-433 はHTTP成功後に通知済みを記録する。Control Plane vendor/workflow/awop-workflow/src/execution_result.rs:419-420,486 と workflow_evidence.rs:44-54 は検証命令と元命令のACKを確定し、task_command_claim.rs:73-77 はACK済み命令を再配信しない。Runner runtime/repair_handoff.rs:299-319 は未通知の実装結果を拒否するため、次の検証で履歴を再構築できない。今回の停止応答消失への対策はこの経路に適用されない。AWOP-17-10-C9の再送安全性を満たすには、確定済みの親結果を照合して通知状態を回復する必要がある。
- 報告（未検証）: [高] 手動再開待ちで再接続すると、Web起点の計画でも再開不能になる。Control Plane vendor/workflow/awop-workflow/src/contract_reapproval/readiness.rs:183-187,213-220 は観測を接続セッションに固定する。接続交代後は旧観測が無効になり、request_contract_reapproval/change.rs:242-252,338-370 はBLOCKEDを返す。Runner crates/awop-runner/src/runtime/task_change/supervisor.rs:261-279 は直前のNOT_STARTEDが既に受理されていると新しい観測を送らない。現セッションで再照合する経路が必要。requirements/05-local-runner.md:125-129、07-conflict-and-gates.md:258-264に抵触する。
- 報告（未検証）: [高] 手動再開可能になった後の作業ツリー変更をWeb側で検出できない。Runner crates/awop-runner/src/runtime/task_change/supervisor.rs:201-202,248-252 はローカル照合の失敗をサーバーへ通知せず、Control Plane crates/awop-control-plane/src/request_contract_reapproval/change.rs:242-251,298-308,444-453 は保存済みの観測から作業ツリー一致を推定してWebのRESUMEを受理する。vendor/workflow/awop-workflow/src/contract_reapproval/readiness.rs:198-219 が比較するのも保存済みのCheckpointである。手動操作直前に作業ツリーが変わると、Runnerがinstallを拒否してもサーバーでは新Executionが確定し得る。AC-28に従い、手動開始時の最新のローカル照合とサーバー確定を対応させる必要がある。
- 報告（未検証）: [高] 再承認済みの実行が通常の通信断で停止すると、CLIからのCheckpoint再開が拒否される。Runner crates/awop-runner/src/runtime/task_change.rs:448-456 は採用済みのtaskChangeを保持するが、runtime/task_cli.rs:682-692 はwork.modeがEXPANDEDでない同一TaskのRESUMEを一律に拒否する。契約変更の応答にはこのmodeがないため、800-852行の通常復旧に到達しない。tests/stages/repair.rs:1158-1288 はtaskChangeのない受領から直接claim_documentを作るため、この組み合わせを検出できない。AWOP-17-10-C9の通常復旧要件に従い、採用済みの実行と未解決の変更を区別する必要がある。
- 報告（未検証）: [高] 通常復旧または修正上限後の再指示で発行された実行が契約変更を求めると、Webからの計画見直しをRunnerが受け取れない。Runner crates/awop-runner/src/state/cli_task.rs:927-943,986-1009 は新しいclaimとresumeRequestを保存し、元のlastReceiptを維持する。一方、runtime/task_change.rs:148-173 はclaimのoperationIdと元受領のoperationIdの一致を要求する。runtime/task_change/supervisor.rs:82-95 も同じ条件を通る。Control Plane crates/awop-control-plane/src/request_contract_reapproval/change.sql:75-79 はRESUME由来の受領を認めており、両者の条件が一致しない。AC-28に従い、元受領と再開証明を合わせて現在の停止を検証する必要がある。
- 報告（未検証）: [高] CLI起点の計画が確定した直後、開始観測の送信前に認証が失効すると再開できない。Control Plane crates/awop-control-plane/src/request_contract_reapproval/change.rs:717-732 はREADとRECONCILEにも元のCLI認証を要求し、255-270,427-430行は確定済み計画のWeb置換を禁止する。観測前は手動再開も成立しない。runner_task_receipt/reapproval_test.rs:805-824 は確定後の置換拒否を確認してから失効をロールバックしており、そのまま復旧する経路を確認していない。AWOP-17-11-C4の確定済み計画の保護とProtocol spec/rules/runner-task.md:270-276の認証条件を維持し、本人が既存計画を再認証して再照合できる経路が必要。
- 報告（未検証）: [高] 通常再開直後にもう一度中断すると、次の再開で履歴検証が失敗する。Runner crates/awop-runner/src/runtime/repair_handoff.rs:241-260 は中断済みの行を一つだけ保持し、二つ目が現れると履歴全体を拒否する。中断状態を解除するのは次の実装結果が正常に記録された場合の387-425行だけである。初回実装と再開後の実装が連続して中断された場合、両方の安全停止と新しいCheckpointがあっても三つ目の実行を開始できない。tests/stages/repair.rs:1158-1288 の一度の中断に加え、連続する復旧の証明を順番に検証する必要がある。
- 報告（未検証）: [中] 計画版以外のCHECK競合も版の確定拒否として保存される。Control Plane crates/awop-control-plane/src/runner_task_read.rs:136-146 は一部を除くすべてのConflictをVERSION_CONFLICTに変換する。request_contract_reapproval/change.rs:505-516 は既存の計画IDとの衝突でも同じエラーを返し、task_submission.rs:52-58 ではDB競合もConflictになる。Runner crates/awop-runner/src/runtime/task_change.rs:509-527,596-599 はこの応答でcheckRejectedを保存し、同じ計画の再試行と計画IDの変更を拒否する。例えば新しい版番号が正しくても別の既存計画IDを指定すると、版だけ訂正しても成功しない。AWOP-17-11-C9に従い、版の確定拒否とID衝突・一時競合を区別する必要がある。

## Follow-up

- 実装結果のDB確定直後に応答を失わせ、再起動後に実装を再実行せず検証へ進めることを確認する。
- Webで手動再開可能になった後の接続交代と作業ツリー変更を別々に再現し、新しい観測が成立するまでExecutionが作成されないことを確認する。
- 再承認後の通常中断、通常復旧・再指示後の契約変更、連続する二度の中断を、CLI受付と通常の命令受領を通して検証する。
- CLI計画の確定直後に認証を失効させた場合の復旧条件を確定し、既存計画の置換や旧認証の再利用を許さずに再開できることを確認する。
- 正しい計画版でのID衝突と一時的なDB競合を区別し、確定済みの内容を変更せず適切に再試行できることを確認する。
