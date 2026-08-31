# AWOP-12-05: Runner切断、Checkpoint、Cancel試験

- 状態：TODO
- 優先度：P0
- 見積もり：4人日
- 対応要件：[12](../../../requirements/12-acceptance-scenarios.md) AC-07、AC-08、AC-18、[13](../../../requirements/13-decisions.md) B-03
- 対応AC：AC-07、AC-08、AC-18
- 依存：AWOP-05、AWOP-07、B-03 Revision 1

## 目的

Runner切断、強制停止、Checkpoint再開、Offline中Cancelを実macOSで通し、B-03 Revision 1のCancel後ローカル後処理を検証する。

## 対象

- [ ] Heartbeat、Lease、停止猶予の各時間境界を再現する
- [ ] TERM無視processを強制終了する
- [ ] Cancel中に再接続し、旧processとWorktreeを処理する
- [ ] 再接続直後1回、失敗時5秒間隔3回の合計4 attempt、PAUSED、CANCEL_CLEANUP_FAILED、Heartbeat、手動再試行を検証する
- [ ] stale Result／再開拒否、Worktree破棄対象化、固定Titleと安全な表示項目を検証する
- [ ] Worktree自動削除、PR／Remote操作、Revert、Task retry、新しいCheckpoint／Test／Diff作成を行わないことを検証する

## 対象外

- 別Runnerへの自動引き継ぎ

## 受け入れ条件

- [ ] Offline時にTaskを別Runnerへ移さない
- [ ] 新Executionだけが再開後の更新を送れる
- [ ] Cancel済みTaskを再開しない
- [ ] 全段階完了後だけAVAILABLEへ戻し、上限後もRunner接続とHeartbeatを維持する
- [ ] 画面操作を「再試行」「手順を表示」に限定し、絶対Path、Raw Log、Command出力、Secretを表示しない

## 検証

- [ ] 実macOS Network遮断Test
- [ ] process group強制停止Test
- [ ] Checkpoint破損と結果不明CommandのTest
- [ ] B-03の4 attempt、5秒間隔、PAUSED、理由Code、手動再試行、秘密情報非表示のEnd-to-End Test

## 実装メモ

領域05のRunner Harnessと制御可能なClockを再利用する。待ち時間を実時間で再現しない。Cancel ReviewのRemote操作とB-03のローカル後処理を別シナリオとして記録する。
