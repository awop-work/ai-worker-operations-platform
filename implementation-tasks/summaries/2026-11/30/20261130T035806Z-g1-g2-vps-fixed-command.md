# G1・G2 Staging VPS 固定コマンドの検証

- Worker: Coordinator
- Attempt: 手動記録
- Outcome: partial
- Execution Repository: control-plane、spec
- Updated At: 2026-11-30T04:36:04Z

## 配布対象

[Control Plane PR #174](https://github.com/awop-work/awop-control-plane/pull/174) の9ファイルを `develop` に取り込んだ。VPS向けコミット `c81dc98f` と検証コミット `b18edfb2` の Git ツリーは `7c82ef100516c2eca94a5f4700882f78b7adfe9c` で一致した。

PRの通常CI、Rustの契約・DB検証、必須DB検証は成功。初回の通常CIでは既存のGitプロセス終了確認1件が失敗した。同じテストをCIと同じローダーで単独実行して成功し、同じコミットのCI再実行でも成功した。[CI実行](https://github.com/awop-work/awop-control-plane/actions/runs/46344070289)

## VPSで実行した試験

- **固定スクリプト** — [awop-demo PR #1](https://github.com/awop-work/awop-demo/pull/1) のマージコミット `9c41d9d7` から2ファイルを展開した。VPSの一般ユーザーでスクリプトのSHA-256を照合し、8.014秒で終了コード0を確認した。一時ファイルは削除した。
- **Control Plane と PostgreSQL** — VPS内に現用DBと別のクラスターを起動し、配布済みのRust版 `awop-db` で移行80件を適用した。PRのLinux amd64テストバイナリで `fixed_receipt_claim_lease_and_result` を実行し、1件成功、失敗・スキップ0件。承認済みの試験データからRustのHTTPハンドラを通して、受領、重複受領、コマンド配信、Lease照会、結果保存を検証した。不正な認証、コミット不一致、実行許可取消し時の拒否も通過した。試験結果メッセージはテストが送信した。隔離DBは停止・削除し、Macの専用Dockerビルドボリュームも削除した。
- **共有Stagingの開始状態** — 旧稼働版 `f72d5ef1` でHTTPS 200、DB移行80件一致、排出検査8項目すべて0件を確認した。署名済みMac Runnerから `awop-demo` の認証付きタスク一覧取得に成功した。許可済みRunnerは1台、PAUSED。登録コミットは `504a6944`。依頼、承認、受領可能タスク、解析割当、コードマップの草案・確定版はいずれも0件だった。

## 共有Stagingへの配布と事後確認

初回の中央配布はビルド用Nodeランタイムのコピーで権限エラーとなった。対象のDockerイメージとユーザー権限で同じコピーを単独検証し、成功を確認した。配布の再実行では、11月30日04:08:55 UTC（日本時間13:08:55）にVPSへの配布ステップが成功した。稼働リリースは `control-plane-c81dc98fc376-95352d33b0b1472a`。再実行全体は、配布後の本番昇格用アーティファクトをGitHubに保存するステップで容量上限に達して失敗した。[中央配布のステップ結果](https://github.com/awop-work/ai-worker-operations-platform/actions/runs/46348103617/job/141621230853)

systemdの実プロセスが新リリースのRustバイナリを実行していることと、VPSの配布記録が成功であることを照合した。配布マニフェストの85ファイルすべてのSHA-256、Cargo.lock、バイナリが出力する97件の操作定義が一致した。VPS内からのHTTP・HTTPSはいずれも200。現用DBの移行80件は一致し、排出検査8項目はすべて0件だった。署名済みMac Runnerから新リリースへの認証付き一覧取得が成功した。対象リポジトリの実行許可は1台に維持され、登録SHA・依頼・承認・タスク・マップの件数は配布前と同じだった。

### Deploy Staging の失敗箇所と復旧条件

11月30日04:41 UTC時点で、実行 `46348103617` の2回目は `failure`。本番昇格用の `awop-rust-control-plane-2` を作成する際にGitHubが保存容量の上限を返した。GitHub APIで確認したAWOPの登録5リポジトリと `awop-demo` のActions成果物はそれぞれ0件だった。組織の月間ストレージ使用量は累積値であり、現在の空き容量は特定できなかった。

GitHubの11月分 `actions_storage` 明細では、中央リポジトリが350.84 GB時間、Control Planeが21.16 GB時間。中央リポジトリは11月1〜9日の各日に38.25 GB時間を記録しており、1日平均約1.59 GBに相当する。日次明細から当時の個別ファイル名や、11月30日にGitHubが適用した停止条件は特定できない。10月19日に同じエラーを理由に配布証跡のアップロードを外し、11月28日にRust版の本番昇格用としてアップロードを再び必須にした。[10月の配布変更](https://github.com/awop-work/ai-worker-operations-platform/pull/253)・[Rust昇格用成果物の追加](https://github.com/awop-work/ai-worker-operations-platform/pull/260)

復旧確認には、再実行が `success` で完了し、その実行回に対応する成果物を取得できることが必要。本番昇格のワークフローは、成功したStaging実行のIDと実行回から対象を選ぶ。[本番昇格の照合処理](https://github.com/awop-work/ai-worker-operations-platform/blob/c5043cd6731b4af17fae0d1a3f622297753b639f/.github/workflows/deploy-production.yml#L205-L240)

11月30日16:10 UTCに予定していた旧ジョブの再試行は解除した。手動で `retain_for_promotion` を選んだ場合だけ保存する修正を中央リポジトリのmainへマージした（`86312bb6`）。ローカルの配布設定検査と配布テスト128件、PRの検証ジョブが成功した。[PR #262](https://github.com/awop-work/ai-worker-operations-platform/pull/262)

11月30日05:45 UTC、修正後の通常のStaging配布が成功した。実行 `46359685764` の初回でControl Plane `c81dc98f` のVPS配布ステップは `success`、昇格用保存ステップは `skipped`、実行に紐づくGitHub Actions成果物は0件。手動昇格は配布テストで検証した。今回の実環境検証は通常のStaging配布を対象とした。[実行結果](https://github.com/awop-work/ai-worker-operations-platform/actions/runs/46359685764/job/141653355381)

## 実タスクの残作業

既存の登録を維持したまま、コードマップがない状態でGitHubの最新SHAを再検証して登録へ反映する操作が必要。固定内容の契約を依頼者の承認へ渡し、正規に割り当てる操作も残る。現在の受領処理は、その承認・割当が成立したタスクが対象。署名済みRunnerと専用VMによる実行・取消し・再接続の受入は未完了。[事前の実装と検証](20261130T025218Z-g1-g2-staging-demo.md)・[受付とコードマップの実装調査](20261130T030838Z-vps-staging-fixed-intake-review-slot-1-attempt-01.md)
