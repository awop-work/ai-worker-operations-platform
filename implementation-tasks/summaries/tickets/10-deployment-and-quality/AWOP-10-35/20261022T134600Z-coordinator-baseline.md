# AWOP-10-35 CI初期計測

- Worker: coordinator
- Attempt: 初期調査
- Outcome: partial
- Execution Repository: spec
- Updated At: 2026-10-22T13:46:00Z

## 実行結果

利用者指定の2026-10-22リファクタリング計画を確認し、最優先のCI改善を開始した。GitHub読み取りは利用者承認済み。外部変更、Commit、Push、CI再実行は行っていない。

以下はGitHub ActionsのJob開始〜完了時間。Run全体の時間やStep時間、キュー待ちとは区別する。異なる日時・Commit・ホスト条件の一標本なので、短縮率の証拠にはしない。

| Repository／区分 | Run | Commit | Job | 時間 | 結果 |
| --- | --- | --- | --- | ---: | --- |
| Control Plane／直近成功PR | 39153517656 | 6b85e97 | check | 651秒 | success |
| 同上 | 同上 | 同上 | Critical database gates | 411秒 | success |
| Control Plane／PR #154 | 39708169496 | 93ca4c4 | check | 392秒 | success |
| 同上 | 同上 | 同上 | Critical database gates | 157秒 | failure |
| Control Plane／PR #154 Human Gate | 39708169490 | 93ca4c4 | Real DB Human Gate fence | 112秒 | success |
| Control Plane／直近成功定期実行 | 35920785578 | 234847c | check | 291秒 | success |
| 同上 | 同上 | 同上 | foundation／product／workflow | 161／188／195秒 | success |
| Protocol／直近成功PR | 37843145192 | 4d3c33f | protocol | 57秒 | success |
| Protocol／main | 37862898728 | f438ece | protocol | 99秒 | success |
| Runner／直近成功PR | 37849171781 | c03d178 | validate | 495秒 | success |
| Runner／main | 37862881066 | 7ca261c | validate | 899秒 | failure |
| Web／直近成功PR | 37866547742 | bbe397a | check | 182秒 | success |
| Web／main | 37866983212 | a4f0938 | check | 491秒 | success |

出典は各Repositoryの `actions/runs/<Run>` とJob API。PR #154は未マージ。Job時間をStep合計と混同しない。

## 変更Path

- `implementation-tasks/10-deployment-and-quality/tickets/AWOP-10-35-ci-optimization.md`
- `implementation-tasks/10-deployment-and-quality/tickets/AWOP-10-35-C0-control-plane-ci.md`

## 検証

GitHub APIのPR状態・Run／Job／Stepメタデータと必要な失敗箇所を確認した。製品Testはこの調査では未実行。

## Findings

- PR #154のCritical Gateは89件中88 pass、1 fail、0 skip。DB準備と縮小ビルドは成功したが、Demo fixtureが `dist/repository-remaining/scripts/demo/create-demo-project.js` を起動した際にMODULE_NOT_FOUNDとなった。出典: Control Plane Run 39708169496、Job 119594939834、Head 93ca4c4。
- 同PRの通常checks Stepは328秒、縮小ビルドは7秒、Human GateのPrisma生成は3秒。比較元PRのCritical Gate全体ビルドは182秒。条件の異なる単発実行であり、改善率は未確定。
- Runner成功PRはIntegration Step 308秒、Unit 76秒、Build 22秒。mainではIntegrationが失敗し、Native Build／配布検証は未実行。まず既存障害と変更影響を区別する。
- Web成功PRのchecks Stepは109秒、UI Integration用コンパイルと実行は15秒。mainでは328秒と91秒。ホスト負荷による差かは未確認。
- Protocol成功PRの独立Typecheck Stepは4秒、Unit（内部Buildを含む）は22秒。mainでは11秒と30秒。同一tsconfigを二度検査する構成を確認した。
- 最近のControl Plane定期実行は失敗が続いている。直近Run 39677828259の時刻メタデータにはJobとStepの時刻の不整合があり、所要時間の比較には使わない。
- 4 Repositoryのmainの必須Status Checks取得はHTTP 403（プラン制限）だった。必須チェックが存在しないとは判断しない。既存チェック名・起動条件を維持する。
- Runner Release Workflowに成功Runは取得できなかった。正式署名・notarization・Release配布物の成功Evidenceは未取得。
- CPU／Memory／同時実行負荷はActionsのJobメタデータから測定できていない。テスト件数は失敗Gate以外未集計。Release・Staging／Productionデプロイの比較Baselineも未取得。

## Follow-up

AWOP-10-35-C0でDemo生成物不足を修正する。並行する読み取り専用調査のReportを検証し、Runner／Protocol／Webの最小Scopeを確定する。Jev計画3項目が低確信度だったため、具体的な依存と検証Evidenceを補い、該当項目だけ再評価する。実装の着手Gateを省略しない。
