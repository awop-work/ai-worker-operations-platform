# AWOP-17-10-C17 実行Summary

- Worker: Coordinator
- Attempt: Control Plane #213のレビュー対応
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-12-22T16:38:30Z

## 実行結果

[レビュー指摘](https://github.com/awop-work/awop-control-plane/pull/213#pullrequestreview-6463393910)を43ad8ad9a3b3で再現した。同じTaskの2番目の評価が手動・自動ともHTTP 409になり、該当する検証が成功していても評価は保存されなかった。[修正版 b96b87d4dae6](https://github.com/awop-work/awop-control-plane/commit/b96b87d4dae6fdc0f739ce6206ff27f4c971fe92)では各報告を発行済みの命令、受理済みの結果と照合し、リポジトリごとに履歴を検証する。再指示は参照する報告と同じ履歴に含める。

## 変更Path

- `crates/awop-control-plane/src/task_repair.rs`、`task_repair/resume.rs` で検証・評価・再開時の参照先を統一した。
- 同じクレートの `src/task_submission/pair_test.rs`、`receipt_test.rs` に回帰試験を追加した。`.github/workflows/ci.yml` で専用DBを作り、手動・自動の両試験の合格を確認する。

## 検証

- [試験追加時の記録](../AWOP-17-10-C17-pair/20261222T160553Z-slot-1-attempt-01.md)を引き継ぎ、未達側は変更ファイルが1件ある例にして修正後の再検証まで進めた。未確認側は変更なしで、追加の観測を得て再評価した。
- PostgreSQL 16.15で2リポジトリの7ケースを実行した。変更が0・1・2件の場合と手動・自動の提出、提出先の再選択、未達・未確認を確認した。別リポジトリの検証報告が未着でも、自分の検証を記録できた。各評価が参照する検証結果IDは、再送後も該当する対象の記録と一致した。
- 片方だけが合格した時点でタスクの完了と後続の開始を認めず、再計画の命令、Runnerへの応答、担当者の画面には未解決側の結果を返した。未達の修正後は検証2回目、未確認の追加調査後は検証1回目に合格を記録し、旧報告を再送しても判定は戻らなかった。
- 整形、Clippyの警告拒否、通常のライブラリ試験173件、専用DBのHTTP試験8件が成功した。Runnerの再接続試験とWorkflowの修正上限・再開試験3件も成功した。
- 一時複製で[Runner #93](https://github.com/awop-work/awop-runner/pull/93)（f318da86a847）が検証と評価の報告を生成し、Control Planeから取得した未達・未確認の履歴と照合した。どちらも一致し、別の対象や余分な履歴を含む応答は拒否した。
- 片方が合格済みの状態で、他方が初回と修正後の3回とも未達となるケースも隔離環境で実行した。Task全体の自動修正が3回で止まり、合格済みの判定を1件保持したまま、判断待ちが1件だけ作られた。

- [Control PlaneのCI](https://github.com/awop-work/awop-control-plane/actions/runs/51107023461)は2件とも成功した。手動・自動の2リポジトリ試験、修正上限と復旧、検査再利用の競合が実際に実行され、合格した。

## Findings

- 既存の画面用APIは1系列を返す。判断待ちと未解決の履歴を合格済みの履歴より優先した。別の対象への差し替え、保存済みの報告と発行時の命令の不一致は拒否した。

## Follow-up

- 実サービスの利用、マージ、配布は今回の確認に含めていない。
