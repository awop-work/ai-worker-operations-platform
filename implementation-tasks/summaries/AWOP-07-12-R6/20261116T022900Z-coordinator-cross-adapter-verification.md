# Remote CancelのRunner・Control Plane横断検証

- Task: AWOP-07-12-R6
- Outcome: 横断検証成功。タスク全体の受入は未完了。
- Execution Repository: runner、control-plane、protocol

## 検証

現在のRunner、Control Plane、Protocolを隔離コピーへ取り込み、専用テストDBの一時スキーマで本番RouteとRunnerのHTTP Adapter・Finalizer・Journalを接続した。登録、Session、並行Claim、古いResultの拒否、Close、Delete、重複Result、TaskとReservationの終端を検証し、1件成功、失敗・スキップはなかった。Gitと外部通信は模擬した。

準備済みテストを現行のJournalとSession確認のAPIに合わせ、対象テストの型検査とRunnerのビルドも確認した。検証前後の入力Fingerprintは一致した。

## 残る範囲

Resultの応答消失後にClaim期限が切れた場合の受理済み・未受理の区別は、この検証では扱っていない。Hosted CIと、最後にまとめるBrowser・Native・実Gitの検証は未実施。
