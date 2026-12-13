# 第2リリースの「AWOPに報告」と改善提案

- Worker: Coordinator
- Attempt: 手動記録
- Outcome: completed
- Execution Repository: spec
- Updated At: 2026-12-12T01:13:36Z

## 実行結果

[要件レビューの3件目](../11/20261211T233428Z-phase-2-system-requirements-review-coordinator.md#3-顧客の報告からawopの改善提案までの境界が曖昧)について、報告用に別の文面を作らず、顧客情報の混入があれば元のチケットを修正して再確認する。報告の確定時に元の改善提案チケットの本文4項目を固定する。報告状況、再発、関連Taskの記録は継続できる。収集する情報は手順名、症状、改善案、報告時点のProject名に限る。収集前の取消しで本文を再び修正できるようにし、再報告を認める。受付は同じチケットにつき1回とする。

報告後に管理者が代わっても、報告時の承認を維持する。収集前の取消しは現在のProject Adminが行う。顧客への連絡は受付通知と「受付済み」の表示に限り、個別返信や進捗表示は設けない。Projectから外れた報告者には通知しない。Project削除時とバックアップ復元時は収集待ちの報告を除き、受付済みのお問い合わせは報告元を「削除済みのProject」に置き換えて残す。

[管理画面のお問い合わせ](../../../../requirements/17-second-release.md#お問い合わせの閲覧)はAWOP自身の開発Projectの現在のProject Admin全員が閲覧できる。顧客Projectへの権限は与えず、閲覧を監査する。

収集後に似たお問い合わせを自動でまとめ、AWOPの開発Projectで提案を作成するか既存の提案に紐付ける。開発Projectの管理者が振り分けを直せる。顧客のチケットやProject名は提案に載せない。新規提案では確認方法を空欄にし、採用前に管理者本人のRunnerでAIが案を作り、管理者が確認する。既存の確認方法は維持する。

AWOP本体の問題では顧客のProject Adminが報告の要否と収集前の取消しを判断する。採用・見送り、修正内容、優先順位はAWOPの開発ProjectのProject Adminが決める。顧客の指示書や設定の改善判断は顧客側に残す。

## 変更Path

- [第15章](../../../../requirements/17-second-release.md#awopに報告)
- [検討ドラフト](../../../../archive/requirements/requirements-phase-2-draft.md#awop本体の自己改善)
- このSummary

## 検証

- 確認中の更新、収集前と受付後の本文変更、報告後のProject名変更と関連Taskの追加、取消しと収集の競合、取消し後の再報告、修正先に応じた判断権限、受付後の表示を受け入れ例で照合した。文書のローカル参照・表・空白と `git diff --check` は問題なし。要件のみの変更で、製品の動作試験は行っていない。
- awop-ops の `check-traceability`、`check-decision-mapping`、`check-open-decisions` は[既存のIDと依存関係の不一致](../11/20261211T233428Z-phase-2-system-requirements-review-coordinator.md#10-文書検査が想定する範囲と現在のid)などで失敗した。今回の要件2文書を名指しした指摘はなかった。

## Findings

現行の[Project間の分離](../../../../requirements/02-project-access.md#45-project-scopeの強制)と[A-11](../../../../requirements/13-decisions.md#L27)は、参加していないProjectへのアクセスを認めない。顧客の改善提案をそのまま他のProjectへ渡すと、元のTaskや顧客情報が伝わるおそれがある。[前回の検討記録](../11/20261211T151500Z-phase-2-second-review-decisions-coordinator.md#L15-L17)の運用者指定案は、今回の決定で開発Projectの管理者を確認する方式に変わった。

## Follow-up

正式要件に統合する際は、02・09・10・12・13のProject間の分離、閲覧の監査と受け入れ条件を揃える。
