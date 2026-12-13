# 第2リリースのRunner選択と次に着手するTaskの提案

- Worker: Coordinator
- Attempt: 手動記録
- Outcome: partial
- Execution Repository: spec
- Updated At: 2026-12-10T15:00:01Z

## 実行結果

同じProjectで今着手できるTaskを、本人の担当、担当者未設定の順に提案する。未割当Taskは本人がWebで「自分に割り当てて受領」を選んだときに担当が決まる。

Mac上のdevコンテナには、開発者個人でRunnerを導入できる。チームで導入設定を共有する場合も、各開発者が自分のアカウントでペアリングする。WebでTaskを受領するとき、本人が使えるRunnerが複数あれば、Taskごとに実行先を選ぶ。

[前回の記録](./20261210T144355Z-phase-2-improvement-analysis-coordinator.md)で未決だった再発の扱いも確定した。改善を適用した版で同じ原因の差し戻しが起きたことを実行記録で確認できれば、改善チケットに「改善後に再発」と表示する。

## 変更Path

- `requirements/15-second-release.md`
- `requirements-phase-2-draft.md`
- `requirements-draft.md`

## 検証

Task提案から自己割当・受領までの条件を第1リリースの手動受領・待機中Taskの要件と照合した。章索引および関連文書のリンク先、差分の空白を確認した。

## Findings

候補の表示と受領の間にRunnerが切断される場合がある。Webは受領時点で選択したRunnerを再確認し、切断されていれば理由を表示して利用者が選び直せるようにする。

## Follow-up

同じ担当区分に着手可能なTaskが複数ある場合の並び順は検討中。Runnerの再接続後に中断したTaskがどう扱われるかはStagingで検証する。
