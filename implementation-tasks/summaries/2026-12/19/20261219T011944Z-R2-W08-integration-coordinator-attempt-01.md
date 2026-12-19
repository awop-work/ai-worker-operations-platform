# R2-W08 結合試験とPRの実行Summary

- Worker: Coordinator
- Attempt: 手動記録 01
- Outcome: completed
- Execution Repository: workflow、runner、control-plane、web、spec
- Updated At: 2026-12-19T01:19:44Z

## 実行結果

[着手順](../../../EXECUTION_ORDER.md#r2-w08)の12件のうち、先行した5件に続いて7件を確認した。PRの取り込みと配布は別に扱う。

| リポジトリ | PR | 対象版 | 変更Path |
| --- | --- | --- | --- |
| awop-workflow | [#11](https://github.com/awop-work/awop-workflow/pull/11) | `acb17ea776a8` | `src/integration_confirmation/` と完了処理 |
| awop-runner | [#88](https://github.com/awop-work/awop-runner/pull/88) | `f340782675e8` | `crates/awop-runner/src/analysis/` と取り込み後の処理 |
| awop-control-plane | [#208](https://github.com/awop-work/awop-control-plane/pull/208) | `05fe66bce6ed` | `crates/awop-control-plane/src/` の自動修正と改善提案、移行2件 |
| awop-web | [#74](https://github.com/awop-work/awop-web/pull/74) | `20ac1c6ede46` | `src/app/admin/inquiries/`、管理ホストの入口、チケットの通知 |

## 変更Path

資料では `implementation-tasks/17-phase-2/tickets/`、同章の計測記録、`implementation-tasks/EXECUTION_ORDER.md` と実行Summaryを更新した。製品側4件のPRは各リポジトリで作成前の差分を記録し、作成後に `git status --short --untracked-files=all` で差分がないことを確認した。GitHubの対象版と変更ファイルも照合した。

## 検証

- **PRの取り込みと完了**　Workflowの単体96件とClippyに合格。専用PostgreSQL 16で変更なし、提出先に `develop` を選んだ変更あり、再選択、認証拒否、再送を試した。変更ありでは検証と取り込みの根拠が一致したときだけ、後続を一度解放した。構成マップの未更新は完了を妨げなかった。Control Plane `c342446db21a` にこのWorkflowを組み込んだ試験では、手動確認の照会はRunner稼働中に409、停止後に200で、保存した提出先を返した。
- **構成マップ**　ローカルGit、合成したマップと実際の解析処理で、変更箇所と直接の依存先、改名と分割、別の利用者が先に確定したときの再照合を確認した。ローカルソケットを使う試験を含め、Runnerのライブラリ試験は499件成功、9件は対象外。
- **自動修正と改善提案**　サーバーの単体130件、HTTP契約11件とClippyに合格。専用DBで移行、再指示の競合、古い結果と権限失効後の再送拒否を確認した。2件の同時報告を1提案にまとめ、重なる出典を除き3件を表示した。手動と開発時で対象キーが異なる場合や修正案が変わった場合も試した。改善を適用した版を使ったと確認できない場合は再発としなかった。
- **管理画面**　Webの本番ビルドとControl Plane `c342446db21a`、専用DB、Chrome 159の仮想認証器を使った。通常用と管理用のホストを分け、登録の中断後に同じタブで再試行し、ログインしてAI提案の一覧から詳細を開いた。両権限でモバイル幅を試し、権限解除後の2タブからの情報消去、古いリンクの拒否、再登録、再認証と変更履歴を確認した。
- **通知と報告**　模擬APIでチケットを開いた時点より後の通知が未読に残ること、別画面の既読、報告ごとの履歴・移動、同時更新、Issue番号の照合を確認した。Webの通常試験93件、UI試験871件、管理ホストの条件32件、型検査と本番ビルドに合格。Lintでは変更前からの警告が14件残った。
- **解析中の負荷**　[各試行の記録](../../../17-phase-2/evidence/AWOP-17-21-C1.md)に初回と再確認の値を分けて保存した。[初回の検証](../../tickets/17-phase-2/AWOP-17-21-C1/20261219T011334Z-slot-1-attempt-01.md)で、生存通知の応答だけでは更新を確認できないとの指摘があった。該当版の `runner_task_liveness.rs` ではDB更新を確定してから204を返す。再確認では12回すべてで、別の照会により最終受信時刻の更新と版が1進んだことを確認した。全54組のサーバー計測の中央値、CPU・メモリとグラフ描画の元データを再照合した。

## Findings

- 古い試験データでは、評価や提出先を確認できず統合確認の照会が404になった。提出先と評価を記録した場合の照会とは分けて扱う。通常のRunnerでは構成マップの認証付き読み取りが未接続のため、今回の試験だけでマップが自動更新されるとは判断できない。
- 負荷試験の対象は解析前の読み取り。再確認した集中時には、1回の安全停止に約1.73秒かかった。通常時にもばらつきがあり、解析負荷による影響だけを切り分けていない。実際のAI実行や長時間運転、本番容量の合否は未確認。

## Follow-up

[受領時の提出先の保存と自動照会](../../../17-phase-2/tickets/AWOP-17-14-C5.md)、[増分の反映と履歴](../../../17-phase-2/tickets/AWOP-17-16-C4.md)、[新しい実行への修正履歴の引き継ぎ](../../../17-phase-2/tickets/AWOP-17-10-C9.md)を通常経路で確認する。通知の実配信、実機の既読同期、報告の移動とIssueの実処理は後続。管理ホストのDNSは[入口の分離試験](../../../17-phase-2/tickets/AWOP-17-19-C17.md)の後で準備を案内する。
