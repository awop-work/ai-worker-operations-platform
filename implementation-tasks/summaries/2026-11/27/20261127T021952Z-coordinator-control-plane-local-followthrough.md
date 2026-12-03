# Control Plane C1〜C10 ローカル作業の実行記録

- Worker: `coordinator`
- Attempt: 手動記録
- Outcome: `partial`
- Execution Repository: `control-plane`、`spec`
- Updated At: 2026-11-27T02:19:52Z

[ローカル残作業一覧](20261127T014012Z-coordinator-control-plane-local-remaining.md) を基準に、旧版 `26d945574c212d03804845a25b5774eaf7e9a23f` と Protocol `529b0604741e1a0a2aecc2216fad9d601eb772d6` を使った。固定旧版の利用範囲に対する Protocol の差分は Lease 照会の追加だった。

| 作業 | 確認結果 |
| --- | --- |
| C2・C7 Dashboard、Task Detail | 同じ隔離 DB の合成データに対し、旧版・Rust の許可時 HTTP 200 と応答 JSON が一致。範囲外 Project の HTTP 404 と応答 JSON も両操作で一致。現在の Execution と Map 選択は Rust の DB 試験でも確認した。 |
| C4・C9 Runner のコマンド取得 | 旧版の認証・永続化経路と Rust ルートを同じ隔離 DB で照合。有効 Session で空キュー `200 EMPTY`、古い Session で `401 RUNNER_AUTHENTICATION_FAILED` が一致。保存済み結果からの再開と同時取得は [既存の隔離 DB 試験](../../tickets/04-workflow/AWOP-04-13-C1/20261126T170245Z-coordinator-rust-command-poll-recovery.md) に記録した。 |
| C6 自動 Finalizer | Rust の HTTP 入口と隔離 DB で、自動 Commit が OFF のときに `DISABLED`、ON のときは Push／Draft PR の未定義フィールドを `503 FINALIZER_SETTINGS_EXECUTION_INPUT_INVALID` で拒否することを確認。拒否前後の指示・監査・Task 行は同一。通常のキュー登録と同一再送は既存 Rust DB 試験が通過した。 |
| C8 Backup／Restore、添付保持 | 手動 CLI と新しい DB・ボリュームへの復元まで通過。[取得・復元の実行記録](../../tickets/10-deployment-and-quality/AWOP-10-03-R2/20261127T021952Z-coordinator-rust-local-backup-restore.md)。60日・90日、参照復帰、失敗後の再試行の既存保持試験も通過した。 |
| C10 ローカル回帰 | 中央配布テスト 123 件、`cargo fmt --check`、差分チェックが通過。固定 Cargo から最新の Linux amd64 を作る検証は依存不足で止まっている。 |

固定旧版の画面・担当・会話・Finalizer の試験は 25 件、Rust の通常試験は 137 件、隔離 DB 試験は 12 件通過。Rust は手元のコンパイル済み依存を使った。全体試験用の隔離コピーでは異なるビルド由来の HTTP 型を合わせるため、OAuth、メール、GitHub 照会の呼び出しを調整した。対象モジュールは現行の作業ツリーと照合した。Cargo から固定依存を解決する試験とは独立した結果として扱う。

## 受入に残る点

- 固定依存のローカルソースに `rustls 0.23.46` などが不足。オフラインでの固定ワークスペースビルドと公式 Clippy 呼び出しを開始できず、今回の差分を含む Linux amd64 配布物の再作成・起動検証が残る。
- 操作一覧の `partial` 13 件について、今回確認したケースと既存の成功ケース以外に旧版照合が残る。特に古い版での担当変更と取得競合、会話結果の入口をまたぐ再送、Finalizer の期限切れ・取消し・再開、Runner 結果の分岐を同じ入力と保存行で対照する。
- 通常添付の自動保持に必要な有効参照の解消時刻は、旧版と現行の参照更新経路から確定できない。Task の終端時刻だけで削除を開始する要件はない。保持処理を定期実行に接続するには、各参照の解除を記録する入口が必要。
