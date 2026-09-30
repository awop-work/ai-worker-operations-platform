# AWOP-09-23 親受入Summary（追加Role認可待ち）

- Outcome: blocked
- 状態: BLOCKED
- 子Ticket: AWOP-09-23-C0（BLOCKED）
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

新しいTestは内容変更なく`tests/task-creation-navigation.test.ts`へ配置し、developの既存`tests/project-navigation-label.test.ts`を保持した。最終SourceはWorker検証済みと同じ。狭い画面の折り返し、実リンク、focus-visibleを差分と対象Testで確認した。

## 未実施・対象外

実Browserでの目視確認とStaging Deployは未実施。通常CI対象外のconsole-navigation全体には、今回と無関係なhome-route期待値矛盾1件が残る。今回の対象Request renderは成功している。全体回帰は最終PR CIが所有する。

## ID訂正

利用者の指示で正式IDをAWOP-09-23へ変更した。元のWorker割当・completed ReportはAWOP-09-22-C0 attempt 1として回収済み。その同一成果を引き継ぎ、正式TicketとSummaryはAWOP-09-23に統一した。Report artifactは実行履歴として元IDのまま保持する。

## Web PR

[通常PR #24](https://github.com/awop-work/awop-web/pull/24)はdevelop宛てでOPEN。Head `084992b40c50941069ac8d1e5075adb4233dc7ca`、13ファイル、[Web CI check #77（run 36729086579）](https://github.com/awop-work/awop-web/actions/runs/36729086579)成功。Control Plane PR #120が先行依存のため、現時点でWeb PRをMergeしない。

## 2026-09-30 レビュー修正・残るGate

REQ-02／03のRequest作成Role要件に対し、Webはserver-computed `REQUEST_CREATE`を参照し、権限不明・403・Project不一致をfail-closedにする。しかし現行Control Plane developはAdmin／Memberの標準Roleで同permissionを許可するため、AWOP-09-21-C1の追加Role認可が先行する。[Control Plane PR #120](https://github.com/awop-work/awop-control-plane/pull/120)のHead `6752655908859f853e6d0bfafc810cd652cd1a4b`は[CI run 36721176552](https://github.com/awop-work/awop-control-plane/actions/runs/36721176552)でCritical DB Gate失敗、通常check成功。Gate成功とdevelop統合まで親TicketをBLOCKEDとし、Web PR #24は未統合のまま保持する。

## 構造確認

表示・リンク・初期タブ・Navigationの変更に限定され、新しいAPI Route、状態契約、不要な抽象化、別Ticketの製品Source変更はない。UI受入は完了したが、AWOP-09-21-C1による追加Role認可は未統合のため、親全ACの受入は保留する。
