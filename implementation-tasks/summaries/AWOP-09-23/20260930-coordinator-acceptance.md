# AWOP-09-23 親受入Summary

- Outcome: accepted
- 状態: DONE
- 子Ticket: AWOP-09-23-C0（DONE）
- 所有Repository: awop-web
- Integration target: develop
- Delivery Branch: delivery/awop-09-23-task-creation

## 変更

タスク一覧に「タスクを作成」と「作成途中の相談」を追加した。既存Request画面へ同じProjectの新規／本人の非公開相談一覧を指定して移動する。Project Navigationの独立した「相談・依頼」を外し、Request一覧・詳細もタスクの現在地として表示する。相談画面にはタスク一覧へ戻るリンクがある。

Requestから回答・契約承認・Task作成へ進む既存処理、本人認可、Project境界、API、DB、Runnerは変更していない。

## 検証

- レビュー修正後のWeb PR #24 Head `084992b40c50941069ac8d1e5075adb4233dc7ca`で通常Test 18/18、[Web CI check #77（run 36729086579）](https://github.com/awop-work/awop-web/actions/runs/36729086579)成功。
- 初回実装時のWorker Test 14/14、対象Request／Navigation 7/7。初期タブ、不正値、本人・Project境界、承認済み依頼の非表示、相談再開リンクを確認
- 対象Task一覧・Request Navigation render 2/2
- Typecheck、変更Path Lint、Build、差分検査成功
- 最新developへの統合後、既存Mapと今回のRequest Navigation Testが2/2成功、Skip 0
- Control Plane PR #120の最終Head `3e62adc9117b6eff7d70d07c83c9881818b419b1`は[CI run 36742563202](https://github.com/awop-work/awop-control-plane/actions/runs/36742563202)で`check`とCritical DB Gateが成功。Gateは24 pass／0 fail／0 skip。merge commit `d513d206e070a7f09d356200e9901c5997d3e729`で`develop`へ統合済み。

新しいTestは内容変更なく`tests/task-creation-navigation.test.ts`へ配置し、developの既存`tests/project-navigation-label.test.ts`を保持した。最終SourceはWorker検証済みと同じ。狭い画面の折り返し、実リンク、focus-visibleを差分と対象Testで確認した。

## 未実施・対象外

実Browserでの目視確認とStaging Deployは未実施。通常CI対象外のconsole-navigation全体には、今回と無関係なhome-route期待値矛盾1件が残る。今回の対象Request renderは成功している。全体回帰は最終PR CIが所有する。

## ID訂正

利用者の指示で正式IDをAWOP-09-23へ変更した。元のWorker割当・completed ReportはAWOP-09-22-C0 attempt 1として回収済み。その同一成果を引き継ぎ、正式TicketとSummaryはAWOP-09-23に統一した。Report artifactは実行履歴として元IDのまま保持する。

## Web PR

[通常PR #24](https://github.com/awop-work/awop-web/pull/24)はdevelop宛てでOPEN。Head `084992b40c50941069ac8d1e5075adb4233dc7ca`、13ファイル、[Web CI check #77（run 36729086579）](https://github.com/awop-work/awop-web/actions/runs/36729086579)成功。Control Plane PR #120の先行統合条件は満たされている。

## 2026-09-30 レビュー修正・先行Gate解消

REQ-02 §4.3／REQ-03 §6.1のRequest作成Role要件に対し、Webはserver-computed `REQUEST_CREATE`を参照し、権限不明・403・Project不一致をfail-closedにする。レビュー時点ではControl Plane PR #120のHead `6752655908859f853e6d0bfafc810cd652cd1a4b`の[CI run 36721176552](https://github.com/awop-work/awop-control-plane/actions/runs/36721176552)でCritical DB Gateが失敗していたため、AWOP-09-21-C1の先行認可をFormal dependencyとし、親Ticketを一時BLOCKEDにした。最終Head `3e62adc9117b6eff7d70d07c83c9881818b419b1`では[CI run 36742563202](https://github.com/awop-work/awop-control-plane/actions/runs/36742563202)のCritical DB Gateが24 pass／0 fail／0 skipとなり、2026-09-30T17:06:02Zにmerge commit `d513d206e070a7f09d356200e9901c5997d3e729`でdevelopへ統合されたため、先行条件を受け入れ、TicketをDONEへ戻した。

## 構造確認

表示・リンク・初期タブ・Navigationの変更に限定され、新しいAPI Route、状態契約、不要な抽象化、別Ticketの製品Source変更はない。Web PR #24の検証とAWOP-09-21-C1／Control Plane #120の先行Gateが受け入れ済みで、親の全ACを満たす。
