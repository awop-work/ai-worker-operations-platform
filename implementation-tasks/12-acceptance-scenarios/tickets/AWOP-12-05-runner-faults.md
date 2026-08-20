# AWOP-12-05: Runner切断、Checkpoint、Cancel試験

- 状態：TODO
- 優先度：P0
- 見積もり：4人日
- 対応要件：[12](../../../requirements/12-acceptance-scenarios.md) AC-07、AC-08、AC-18
- 対応AC：AC-07、AC-08、AC-18
- 依存：AWOP-05、AWOP-07

## 目的

Runner切断、強制停止、Checkpoint再開、Offline中Cancelを実macOSで通して検証する。

## 対象

- [ ] Heartbeat、Lease、停止猶予の各時間境界を再現する
- [ ] TERM無視processを強制終了する
- [ ] Cancel中に再接続し、旧processとWorktreeを処理する

## 対象外

- 別Runnerへの自動引き継ぎ

## 受け入れ条件

- [ ] Offline時にTaskを別Runnerへ移さない
- [ ] 新Executionだけが再開後の更新を送れる
- [ ] Cancel済みTaskを再開しない

## 検証

- [ ] 実macOS Network遮断Test
- [ ] process group強制停止Test
- [ ] Checkpoint破損と結果不明CommandのTest

## 実装メモ

領域05のRunner Harnessと制御可能なClockを再利用する。待ち時間を実時間で再現しない。
