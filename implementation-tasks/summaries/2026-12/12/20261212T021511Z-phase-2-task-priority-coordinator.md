# 第2リリースで提案するタスクの優先度と受領

- Worker: Coordinator
- Attempt: 手動記録
- Outcome: completed
- Execution Repository: spec
- Updated At: 2026-12-12T02:21:26Z

## 実行結果

新しいTaskチケットの優先度は「中」。WebではProject AdminはそのProjectの全Task、Memberは本人が担当するTaskだけ優先度を変更できる。保存時点の参加状況、Role、担当者を確認し、次のWebとAI CLIの提案に反映する。現在の優先度のみを保存し、優先度の変更履歴や最終変更者・変更日時は残さない。第2リリース前のデータの移行は扱っていない。

[検討ドラフト](../../../../archive/requirements/requirements-phase-2-draft.md#次に着手できるチケットの提案)では、普段使っているCodex CLIまたはClaude Codeの対話欄で候補を尋ね、本人が指定したチケットの受領指示をRunnerが受け取る流れを整理した。連携方式の選定や実装は行っていない。

## 変更Path

- [第15章](../../../../requirements/17-second-release.md#次に着手するチケットの提案)
- [検討ドラフト](../../../../archive/requirements/requirements-phase-2-draft.md#次に着手できるチケットの提案)
- このSummary

## 検証

- 既定値と優先度を複数回変更した後の保存内容、担当変更後の操作、未割当・他人のTask、同順位の提案順を確認例で照合した。ローカル参照・表・空白と `git diff --check` は問題なし。要件のみの変更で実機の動作試験は行っていない。
- awop-ops の `check-traceability`、`check-decision-mapping`、`check-open-decisions` は[既存のIDと依存関係の不一致](../11/20261211T233428Z-phase-2-system-requirements-review-coordinator.md#10-文書検査が想定する範囲と現在のid)などで失敗した。今回の要件2文書を名指しした指摘はなかった。

## Findings

[Project全体の優先順位を管理する権限](../../../../requirements/07-conflict-and-gates.md#106-仕様競合の判断者)はProject Adminに限る。各チケットの優先度は着手できる候補の順番にのみ使い、競合や依存関係を解除しない。

## Follow-up

AI CLIで本人の意図を確認する方法と受領の確定時点は保留。本人の別のRunnerだけが条件を満たす場合の扱いも未決。正式要件への統合時に、02章のRole、07章の競合判定、09章の操作画面と12章の受け入れ条件を揃える。
