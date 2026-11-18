# C6 復元イメージの取得と専用 VM の起動確認

- Worker: coordinator
- Attempt: 手動検証
- Outcome: partial
- Execution Repository: runner、control-plane
- Updated At: 2026-11-18T05:48:31Z

## 実行結果

利用者の許可を得て Apple 公式の macOS 26.6.2（25G83）復元イメージを取得した。Virtualization.framework でオフライン検証し、ホストが対応していることと、イメージが要求する CPU 数・メモリ量が C6 の VM 設定に収まることを確認した。

専用 VM は以前の保存状態を復元できなかった。UTM が保存状態を外した後に通常起動し、ゲストのログイン画面まで到達した。UTM の CLI とメニューの正常終了要求を試したが、VM は稼働状態を維持した。

## 変更Path

- 製品ソースの変更なし。復元イメージとテスト起動用スクリプトは共通基盤の作業領域に保存した。

## 検証

- 現行の C6 テストを含む Control Plane のテストビルドと import 書換えが成功した。
- C6 の診断テスト23件が成功。失敗・スキップ0件。専用ゲストを使うケースは未実行。

## Findings

- ゲストのログイン画面に電源メニューがある。画面操作ツールからはゲスト画面内の座標を選択できず、利用者にゲストの正常終了を依頼した。

## Follow-up

- 専用 VM の正常停止を確認後、停止済みディスクから使い捨てゲストを作る。現行の[テスト用署名済み Runner と VM ホスト](20261118T052325Z-coordinator-c6-local-inputs.md)を使い、隔離した PostgreSQL とループバック TLS で C6 実環境テストを実行する。
