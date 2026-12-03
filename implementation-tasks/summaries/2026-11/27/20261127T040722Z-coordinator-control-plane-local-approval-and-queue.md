# Control Plane C1〜C10 のローカル確認

- Worker: `coordinator`
- Attempt: 手動記録
- Outcome: `partial`
- Execution Repository: `control-plane`、`spec`
- Updated At: 2026-11-27T04:07:22Z

## 実行結果

操作一覧の97件のうち91件が実装済み、6件が部分対応。前回から5操作を更新した。

- C3。CLI 承認を同時に受けても承認・指示を各1件だけ保存する。指示の保存だけが失敗しても承認を保持し、受付再開後に同じ操作 ID で指示を1件保存する。[承認の検証](../../tickets/09-interface-and-artifacts/AWOP-09-21-C3/20261127T040550Z-coordinator-rust-cli-approval-acceptance.md)
- C4・C9。担当変更、Task 受領、指示取得を実装済みとした。指示取得の旧版比較7ケースに、取得順、失効後の再取得、Session・復元世代・Binding の失効を含む。[担当・受領・指示取得](../../tickets/06-task-assignment/AWOP-06-02-C0/20261127T040235Z-coordinator-rust-claim-route-acceptance.md)
- C6。Finalizer 結果配送を実装済みとした。取消しとの到着順、同一・異内容再送、結果不明、配送受理後の継続と Worker 再起動を受入根拠とした。[Finalizer の結果配送](../../tickets/09-interface-and-artifacts/AWOP-09-19-C11-D2/20261127T040438Z-coordinator-rust-finalizer-delivery-acceptance.md)

## 最終確認

Rust の通常試験137件、DB 試験14件、HTTP 契約3件、migration 79件を適用した空 DB の HTTP 通し試験、ライブラリの Clippy、fmt、差分チェックが通過した。復元専用の DB 試験は前回の成功記録を使った。[バックアップと復元](../../tickets/10-deployment-and-quality/AWOP-10-03-R2/20261127T021952Z-coordinator-rust-local-backup-restore.md)

手元のコンパイル済み依存で検証した。OAuth・メール・GitHub 照会で依存型を合わせる調整は試験用コピーに限った。検証対象の差分を作業ツリーへ反映し、ファイルの一致を確認した。

## 残作業

- C3 の `conversation/delivery` と `conversation/results`。会話結果の種類ごとに、旧版と公開応答・計画・意図確認の保存を照合する。
- C5 の `messages`。現行の Workflow 結果を旧版と照合する。C6 の Browser Finalizer 開始、Runner Finalizer 開始・取得は、Snapshot の状態や設定を変えた場合の旧版照合が残る。
- C8 の通常添付の定期削除。Task 終端と全参照の最終解除時刻を照合できる保存履歴が必要。[保持の検証](../../tickets/09-interface-and-artifacts/AWOP-09-08-R2/20261127T024516Z-coordinator-rust-retention-authoritative-clock.md)
- C10 の現行差分による固定 Linux amd64 配布物の再生成。オフラインの `cargo fetch --locked --offline` は、固定 `rustls 0.23.46` がローカルにないため失敗する。CI・VPS・実 Runner・Web の統合は移植後の工程。
