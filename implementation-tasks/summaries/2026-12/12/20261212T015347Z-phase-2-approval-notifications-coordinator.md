# 第2リリースの追加修正通知と未読の管理

- Worker: Coordinator
- Attempt: 手動記録
- Outcome: completed
- Execution Repository: spec
- Updated At: 2026-12-12T01:55:37Z

## 実行結果

[前回の範囲変更の整理](./20261212T011704Z-phase-2-scope-approval-coordinator.md)に続き、追加修正の承認依頼と仕様変更の再承認の通知は担当者ごとに未読・既読を管理する。本人がどの端末でチケットを開いても、その時点までの通知が本人の全端末で既読になる。他の人が閲覧したり、前の通知の既読が遅れて反映されたりしても、新着の印は消えない。

トーストはWebを開いている間に届いた分に限る。Webを閉じていた端末では、次に開いたときに未読の印だけを表示する。別の端末で読んだ通知には印も付けない。 依頼者が仕様を再承認すると、計画を見直せるようになったことを担当者に新たに知らせる。通知の既読と作業の再開を分けた。

## 変更Path

- [第15章](../../../../requirements/17-second-release.md#追加修正のコメントと承認)
- [検討ドラフト](../../../../archive/requirements/requirements-phase-2-draft.md#追加修正の承認依頼をtaskのコメントに残す)
- このSummary

## 検証

- PCとスマートフォンでの既読の同期、別の利用者、再通知、再承認後の見直し、Webを閉じている間の新着、遅れて反映される既読、承認判断、Projectから外れた場合を文書で照合した。ローカル参照・表・空白と `git diff --check` は問題なし。要件のみの変更で実機の動作試験は行っていない。
- awop-ops の `check-traceability`、`check-decision-mapping`、`check-open-decisions` は[既存のIDと依存関係の不一致](../11/20261211T233428Z-phase-2-system-requirements-review-coordinator.md#10-文書検査が想定する範囲と現在のid)などで失敗した。今回の要件2文書を名指しした指摘はなかった。

## Findings

[第1リリースのTask詳細](../../../../requirements/09-interface-and-artifacts.md#142-project-dashboard)はコメントを保存するが通知は対象外。端末間の同期に必要な既読位置をControl Serverに記録する。担当者と依頼者が別人の場合、本人が担当するTaskに限るDashboardの概要に頼らず、依頼者はProjectのTask Boardで再承認待ちを確認できる。

[担当者が自分のTaskの計画を見直す要件](../../../../requirements/03-request-contract.md#61-request作成)と[CLIで受領した後の操作](../../../../requirements/04-workflow.md#73-supervisor)に沿い、WebのTask詳細と受領時のAI CLIを見直しの入口とした。再承認から再開までの実装はC5とC2で引き続き確認が必要。

## Follow-up

正式要件へ統合するときは、09章と12章の通知・既読の条件を揃える。
