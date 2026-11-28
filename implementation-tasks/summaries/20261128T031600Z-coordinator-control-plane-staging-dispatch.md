# Control Plane の develop マージ時に Staging を自動配布する

Control Plane PR #171 は `develop` にマージされたが、通知ワークフローが手動のメッセージ表示だけになっていたため、中央の Staging ワークフローは起動しなかった。運用方針に合わせ、マージ済み PR のコミット SHA を中央の `main` に通知して Control Plane だけを配布する。ランタイムは G1-B の切替に合わせて設定する。[通知の修正](https://github.com/awop-work/awop-control-plane/pull/172)・[Staging の配布手順](../../deployment/staging/README.md)

通知ワークフローのイベント・ブランチ・マージ条件を確認し、模擬 GitHub API で通知ステップを実行した。中央のワークフローで旧版・Rust 版の両方が Control Plane のみを選び、イベントに記録されたマージ SHA を配布元に使った。形式の違う SHA とランタイム指定は送信前に拒否された。中央の配布設定検査と差分検査も通過した。実際の通知と配布結果はマージ時の履歴で確認する。
