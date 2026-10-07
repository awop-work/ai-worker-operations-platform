# AWOP-09-19-C19-R5: ローカルWebプロキシのECONNRESET原因調査

- 状態：DONE
- 所有Repository：ai-worker-operations-platform（読み取り調査、製品変更なし）
- Environment Profile：none
- 優先度：P1
- 見積もり：0.3人日
- 対応要件：利用者の頻発するFailed to proxy /api/projects、read ECONNRESETの原因調査依頼
- 依存：なし

## 目的

WebからControl PlaneへのECONNRESETを発生機序まで調査し、事実と未確定の仮説を分離して報告する。

## Write Scope

- `implementation-tasks/09-interface-and-artifacts/tickets/AWOP-09-19-C19-R5-proxy-reset-diagnosis.md`

## 対象

- [ ] 調査のみ。製品Sourceと既存Testを編集しない。Write Scopeは調査境界として宣言し、変更不要。
- [ ] インストール済みNext 16.3.4のproxy-request/httpxyコードとNode 24.14.0を読む。Web api-client、Control Plane projects Routeと起動構成を照合。
- [ ] 認証情報なしの安全なローカルGET、必要なら一時的なTypeScript実験で切断を再現する。通常checkoutの3000/3001は起動済み。再起動しない。

## 対象外

- 製品修正、GitHub等の外部接続、認証情報読取・表示、Commit、サーバー再起動、DB変更。
- sudo、パケット本文、ブラウザCookieの採取。

## 受け入れ条件

- [ ] 接続切断の機序をコードと再現Evidenceで説明する。再現できない場合は、確定できない境界と追加で必要な観測を具体化する。
- [x] keepAlive仮説を鵜呑みにしない。NextのhttpAgentOptionsとhttpxy独自のAgentを区別し、実際に呼ばれるProxyServer.web経路を確認する。
- [ ] 初期確認ではプロセスは継続稼働、直前直後のControl Plane APIは200、Proxyエラーは7msで起きていた。API clientにAbortControllerはない。再起動や例外の証拠は得られていない。

## 検証

- [ ] 調査Commandと結果をReportへ記載。再現と仮説を区別し、原因未確定ならcompletedを使わずpartialとして返す。

## 実装メモ

固定Workerで独立調査する。既存R3-W/R4の差分を保持する。ローカル絶対Path、認証情報、Raw Logを外部へ送信しない。Host Report以外の進捗JSONは作らない。

Workerは仕様Repositoryから兄弟のawop-webとawop-control-planeを読む。正式Ticketは編集せず、Reportだけを返す。仕様Repositoryは調査中にmainへ切り替わっており、dirtyのためCoordinatorは切り戻さない。製品変更をしない調査としてspecへ割り当てる。

## Coordinator調査記録

Worker attempt-01を回収。Source変更なし、Worker環境ではloopback接続とlistenが拒否され再現できなかったためpartial、TicketはIN_PROGRESSを保持。Coordinatorはhttpxy通常経路の共有keepAlive Agentを確認し、redirect経路のagent指定を通常経路と誤認した説明を訂正した。稼働中Webの短時間診断で接続再利用を確認したが、接続再利用そのものを原因とは断定しない。本文・Cookie・認証情報は記録していない。

Coordinator追加観測：稼働中Webを最大5分観測し、対象リクエスト1973件、既存接続再利用1945件、接続エラー0件。診断処理の自動解除を確認。原因は未確定。

## 利用者による完了確認（2026-10-07）

利用者の「残る対象は指定9件で、その他は完了済み」という明示確認を根拠に、正式状態をDONEへ同期した。過去の実装・検証・attempt記録は当時の履歴として保持する。今回、新しい実装・テスト・受入Evidenceを作成したものではない。残作業・再Dispatch候補から除外する。
