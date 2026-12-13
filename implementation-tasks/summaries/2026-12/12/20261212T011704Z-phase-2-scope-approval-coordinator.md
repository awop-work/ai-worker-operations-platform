# 第2リリースの追加承認待ちと作業の継続

- Worker: Coordinator
- Attempt: 手動記録
- Outcome: completed
- Execution Repository: spec
- Updated At: 2026-12-12T01:24:14Z

## 実行結果

[要件レビューの4件目](../11/20261211T233428Z-phase-2-system-requirements-review-coordinator.md#4-同じtaskを続ける場合と判断を待つ場合に異なる規則がある)を検討した。承認済みの契約内で受領済みTaskの書き込み範囲の追加が必要になったら、追加の変更と判断に依存する作業を止める。既に許可され、判断に依存しない作業は同じTask内で続ける。一覧の状態は作業を継続している間は「作業中」のみとし、承認を待つ作業だけが残った時点で「待機中」にする。追加範囲への変更は承認と競合の再確認、範囲の確保が済むまで行わない。

目的、受け入れ条件、許可範囲を変更して[依頼者による再承認](../../../../requirements/03-request-contract.md#65-承認とtask分割)が必要になった場合は、手戻りを避けるため、独立した作業が残っていてもそのTask全体を停止する。

[再承認後の再開](../../../../requirements/17-second-release.md#仕様の再承認後の再開)は、担当者の計画見直しと再開条件の確認後に自動で行う。自動で開始できず、未開始と手動再開の条件を確認できたときだけ「再開可能」とする。開始の成否が不明なら先に実行記録を照合する。

## 変更Path

- [第15章](../../../../requirements/17-second-release.md#追加修正のコメントと承認)
- [検討ドラフト](../../../../archive/requirements/requirements-phase-2-draft.md#追加修正の承認依頼をtaskのコメントに残す)
- このSummary

## 検証

- 会員登録画面の文言変更と入力チェックの修正を例に、一部継続、全体停止、作業中の承認、却下、承認後の競合、電話番号を必須にする仕様変更時の全体停止を文書上で照合した。再承認後の計画見直し、Runnerでの作業状態の照合、サーバーでの権限・競合の確認、再開操作の重複も確認例と照合した。参照・表・空白と `git diff --check` は問題なし。要件だけの変更で、製品の実行試験は行っていない。
- awop-ops の `check-traceability`、`check-decision-mapping`、`check-open-decisions` は[既存のIDと依存関係の不一致](../11/20261211T233428Z-phase-2-system-requirements-review-coordinator.md#10-文書検査が想定する範囲と現在のid)などで失敗した。今回の要件2文書を名指しした指摘はなかった。

## Findings

[07 §11.1](../../../../requirements/07-conflict-and-gates.md#111-同じ責務内の範囲変更)と[AC-11](../../../../requirements/12-acceptance-scenarios.md#ac-11-human-gateのエスカレーション)は一部継続を認める。Control Plane `82266bea7c` の `vendor/workflow/awop-workflow/src/execution_result/scope_gate.rs` は現在のTaskの範囲を停止対象とし、継続範囲を空にする。[前回の方針記録](../11/20261211T151500Z-phase-2-second-review-decisions-coordinator.md#L106-L109)では全体停止としていたが、利用者は今回、契約内の追加に限って独立した作業の継続を選んだ。

同じControl Planeの `receipt_waiting_admission.rs` と `resume_persistence.rs` に再開候補選択と新規実行の保存処理がある。一方、停止時と最新の契約版の一致が必要で、`runner_task_resume.rs` も同一セッションで再開できる条件を限っている。新しい契約・計画への引き継ぎと再開をつなぐ[C5](../../../../implementation-tasks/04-workflow/tickets/AWOP-04-13-C5-reapproved-task-plan-handoff.md)と[C2](../../../../implementation-tasks/04-workflow/tickets/AWOP-04-13-C2-recovery-controller.md)はともに進行中。第2リリースで自動化できる見込みと判断した。現行版での自動再開は未検証。

## Follow-up

正式要件への統合時に、03・04・06・07・09・12の承認待ち、作業の継続、停止・再開条件を照合する。
