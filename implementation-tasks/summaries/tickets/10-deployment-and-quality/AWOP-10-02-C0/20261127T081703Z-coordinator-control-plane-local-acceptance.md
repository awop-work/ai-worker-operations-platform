# AWOP-10-02-C0 Control Plane のローカル受入結果

- Worker: `coordinator`
- Attempt: 手動記録
- Outcome: `completed`
- Execution Repository: `control-plane`、`spec`
- Updated At: 2026-11-27T08:17:03Z

## 実行結果

会話結果の再送と自動 Finalizer のロールバックを反映した Control Plane を、固定依存で Linux amd64 向けにビルドした。配布候補の SHA-256 は `34681b2bcacab1598460e79be113990b31a7e3c16e36f8a76fb0834c27a7ddf8`。成果物は共通基盤のランタイムに保存した。[対象 Ticket](../../../../10-deployment-and-quality/tickets/AWOP-10-02-C0-deploy-sequence-contract.md)

## 検証

| 操作 | ローカルで確認した結果 |
| --- | --- |
| `/api/runner/v1/conversation/delivery`、`/results` | 共有処理で予約期限前の拒否、期限後の一回限りの適用、同一結果の重複、内容変更の拒否を確認した。両入口をまたぐ再送は前回の同じ契約の HTTP 試験で確認した。[今回の再開試験](../../09-interface-and-artifacts/AWOP-09-21-C14/20261127T080958Z-coordinator-rust-conversation-reservation-recovery.md) [HTTP 通し試験](20261127T080148Z-coordinator-rust-runner-compat-release.md) |
| `/api/runner/v1/finalizer` | 競合する操作 ID を拒否した直後の取得、同じ指示の再送、Commit・Push・Draft PR、設定切替を隔離 PostgreSQL で確認した。[ロールバックの検証](../../09-interface-and-artifacts/AWOP-09-19-C11-D2/20261127T081356Z-coordinator-rust-finalizer-rejected-command-rollback.md) |
| `/api/runner/v1/messages` | 停止結果を永続化した後に Worker を再起動し、Result と Lease の解放が一度だけ反映されることを確認した。Workflow 結果の受付と再送は前回の HTTP 試験で確認した。[HTTP 通し試験](20261127T080148Z-coordinator-rust-runner-compat-release.md) |

Rust 通常試験143件、Clippy、整形、差分検査、隔離 PostgreSQL の対象4件が通過した。停止試験は初回に必要な Runner Session がない合成 DB を使って失敗し、正しい合成 DB に替えて通過した。自動 Finalizer の同時再送は3回追加で実行し、すべて通過した。

Linux amd64 のビルド、配布物2回のバイト比較、マニフェストと SHA-256 の照合が通過した。配布物から空の PostgreSQL に migration 79件を適用し、Health、4入口の入力エラー、正常停止を確認した。

## Findings

配布物の操作一覧は97件で、上記4入口は部分対応の表示を維持している。実 Runner・Web、ホスト型 CI、VPS を使う結合の受入は、ユーザー指定の後工程に属する。
