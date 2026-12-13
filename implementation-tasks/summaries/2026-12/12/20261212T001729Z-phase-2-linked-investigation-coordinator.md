# 第2リリースの初期計画と調査チケット

- Worker: Coordinator
- Attempt: 手動記録
- Outcome: completed
- Execution Repository: spec
- Updated At: 2026-12-12T00:29:18Z

## 実行結果

[要件レビューの1件目](../11/20261211T233428Z-phase-2-system-requirements-review-coordinator.md#1-初期計画で調査を始められない場合がある)について、利用者が指定した作成順と受領条件を[第15章](../../../../requirements/17-second-release.md#追加調査が必要な場合)に反映した。実装や競合を判断できる場合は実装チケットだけを作成する。テスト記録の有無だけで調査を必須にしない。仕様承認後の初期計画で追加調査が必要と分かったら、実装チケットと調査チケットを同時に作成し、相互にたどれるようにする。依頼者のRunnerで調査先を読み取れない場合も両方作成し、両方を依頼者に割り当てる。調査の受領時に担当者とRunnerの権限を確認する。調査完了後、実装が必要なら同じIDのチケットを更新し、すでに要件を満たしていれば内容を変えず、通常の条件で受領できるようにする。自動的に中止・完了・受領することはない。追加調査や人の判断が必要な間は受領を保留する。

## 変更Path

- `requirements/15-second-release.md`
- `requirements-phase-2-draft.md`
- このSummary

## 検証

- [検討ドラフト](../../../../archive/requirements/requirements-phase-2-draft.md#現在のmapを使った計画生成第1フェーズからの確認事項)で、既存機能と新設時の調査の要否、結果の未反映、同じIDでの更新、実装不要の場合の受領、判断の保留、再承認、調査箇所が不明な場合、読取不可時の割当と権限回復後の受領を照合した。目次と両文書のローカル参照・表・空白、`git diff --check` を確認した。
- awop-ops の `check-traceability`、`check-decision-mapping`、`check-open-decisions` は、[変更前からあるIDのずれとTicketの対応・依存関係](../11/20261211T233428Z-phase-2-system-requirements-review-coordinator.md#10-文書検査が想定する範囲と現在のid)などで失敗した。要件整理のため、製品の実装変更と動作試験は行っていない。

## Findings

現行仕様では[仕様案と影響範囲を一緒に作成](../../../../requirements/03-request-contract.md#64-task-contractの内容)する。依頼者の仕様承認後に[依頼者のRunnerが初期計画を作成](../../../../requirements/12-acceptance-scenarios.md#ac-19-supervisorの実行先)する。現行要件は変更範囲が確定するまで実装Taskの作成を待つ。今回は第2リリースで待つ対象を実装Taskの受領へ変更した。承認済みの契約範囲と明示受領は維持する。

control-plane `82266bea7c` の `vendor/workflow/awop-workflow/src/` では、`request_initial_plan_store.rs` が開始前に完了すべきTaskを保存し、`runner_task_read.rs` と `runner_receipt.rs` が依存先の完了を確認する。完了だけでは実装チケットの修正が済んだかは分からない。修正が必要な場合は、調査完了直後の受領を防ぎ、修正後に同じIDで受領できることを両方の入口で検証する。

runner `9e82198a9e` の `crates/awop-runner/src/conversation/host.rs` では、依頼者のRunnerで承認仕様の全対象リポジトリを利用できないと初期計画の準備が止まる。control-plane の `crates/awop-control-plane/src/runner_conversation_delivery.rs` は計画の検証、Task保存、競合判定、Queue登録を同じトランザクションで扱う。これとは別に `runner_receipt.rs` が受領者の権限とRunnerの実行許可を確認する。

## Follow-up

正式要件へ統合する際は、[03 §6.2](../../../../requirements/03-request-contract.md#62-requestの状態)、[03 §6.5](../../../../requirements/03-request-contract.md#65-承認とtask分割)、[06 §9.1](../../../../requirements/06-task-assignment.md#91-手動受領)、[07 §10.2](../../../../requirements/07-conflict-and-gates.md#102-判定までの流れ)と§10.3、[AC-15](../../../../requirements/12-acceptance-scenarios.md#ac-15-conflict-engineの判定境界)と[AC-16](../../../../requirements/12-acceptance-scenarios.md#ac-16-explore-taskの正常終了)の作成順、依頼者への初期割当、受領条件を揃える。
