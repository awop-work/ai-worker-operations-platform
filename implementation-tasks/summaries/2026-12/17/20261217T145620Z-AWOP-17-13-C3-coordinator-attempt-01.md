# Codex・Claudeの受領から工程解放と結果返却までの結合確認

- Worker: `coordinator`
- Attempt: 手動記録／AWOP-17-13-C3 01
- Outcome: `completed`
- Execution Repository: `runner`
- Updated At: 2026-12-17T14:56:20Z

## 実行結果

[Workerの再検証](../../tickets/17-phase-2/AWOP-17-13-C3/20261217T145045Z-slot-1-attempt-02.md)の後、通常のポーリングを使う試験を同じ版で再実行した。未受領のまま作業は開始できず、受領後は選択したCLIが実行し、結果通知まで完了した。

## 変更Path

- `awop-runner` の `crates/awop-runner/tests/stages/receipt.rs`（4c4cca5eecff）。通常の実行経路と実プロセスを照合。固定契約は27a09ae898fe。

## 検証

- Macの専用HTTPS試験と隔離プロセス試験で、調査・実装・評価、承認済みテスト、停止・拒否を模擬環境で照合。
- Linux ARM64 GNU版を再ビルドし、親・AI・テストを隔離。両CLIそれぞれの調査と実装から評価・検証までの計4ケースに合格。結果には観測したモデル、工程とTaskを対応付け、新項目を現行の送信内容に含めない。

## Findings

各回の親は成功。子は制御接続を閉じたときに終了値1を返す。接続を閉じる前に工程解放と通知完了を検査し、処理中の切断と区別した。

## Follow-up

Linuxの通常起動時の新規受領はAWOP-17-08-C5、実認証はAWOP-17-08-C7・AWOP-17-13-C6、実サーバーへの追加情報送信はAWOP-17-13-C5に残す。
