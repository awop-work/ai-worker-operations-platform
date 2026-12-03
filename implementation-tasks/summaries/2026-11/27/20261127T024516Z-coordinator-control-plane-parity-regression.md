# Control Plane C1〜C10 のローカル照合と回帰

- Worker: `coordinator`
- Attempt: 手動記録
- Outcome: `partial`
- Execution Repository: `control-plane`、`spec`
- Updated At: 2026-11-27T02:45:16Z

[前回の実行記録](20261127T021952Z-coordinator-control-plane-local-followthrough.md) から、固定旧版 `26d945574c212d03804845a25b5774eaf7e9a23f` と固定 Protocol `529b0604741e1a0a2aecc2216fad9d601eb772d6` を使って追加確認した。

| 対象 | 今回の確認 |
| --- | --- |
| C2・C7 Dashboard と Task Detail | 専用 DB の HTTP 試験で認証、見える Project、Map、Task、Gate を再確認。前回の同一 DB に対する旧版応答照合も有効。 |
| C3 会話の承認・配送・結果 | 既存の承認、失効、Runner 交代に加え、`results` の受理後に `delivery` へ同じ結果を送ると `DUPLICATE`。異内容は409で、保存結果は1件。 |
| C4 担当変更とコマンド取得 | 担当解除と実 HTTP のコマンド取得を競合させ、解除と取得の同時確定が起きないこと、FIFO・監査・Claim／Lease が整合することを確認。旧版の担当・自己受領・受領枠の既存テスト48件が通過。 |
| C4 Runner の Task 受領 | 固定旧版の受領用データを使い、旧版の初回・再送と Rust の同時送信がそれぞれ `ACCEPTED` と `DUPLICATE`。Rust の有効 Claim、Lease、Execution、指示は各1件。旧版形式の保存行を使い、異内容と旧 Session の拒否も確認。 |
| C5・C9 Runner 結果 | 保存済み EXPLORE 結果は同時ポーリングで次の指示を一度だけ生成し、再送は204。異内容再送は409で、継続処理の件数は変わらなかった。 |
| C6 Finalizer | 同時再送の503を修正。期限切れ、失効 Snapshot、結果不明、取消しとの到着順も試験した。[Finalizer の記録](../../tickets/09-interface-and-artifacts/AWOP-09-19-C11-D2/20261127T024516Z-coordinator-rust-finalizer-delivery-replay.md) |
| C8 Artifact・復元 | Task の終端と参照解消の遅い方を使う保持試験、暗号化添付の新旧双方向、途中の Project 削除の再開、旧 Browser／Runner Session・Credential・Execution・Lease・指示の失効を確認。[添付保持の記録](../../tickets/09-interface-and-artifacts/AWOP-09-08-R2/20261127T024516Z-coordinator-rust-retention-authoritative-clock.md) |
| C9・C10 実行と配布 | SQL 79件の適用、排他と途中失敗、現行差分での macOS ローカル起動・Health・97操作の一覧・正常停止が通過。Rust 通常試験137件、対象の DB／HTTP 統合試験、整形と差分確認も通過。 |

Rust の検証・起動には手元のコンパイル済み依存を使用した。全体を組み立てるため、隔離コピー側の OAuth、メール、GitHub 照会では依存由来の HTTP 型だけを調整した。上表の変更対象は作業ツリーと一致する。

最新差分から Linux amd64 を作る固定 Cargo ワークスペースビルドは、ローカルに `rustls 0.23.46` などのソースがないため未確認。ローカルの Cargo 依存キャッシュ、保管済みソース、Docker のビルドキャッシュを照合した。通常添付の定期削除は、有効参照が解消したことを全入口について証明できる履歴が不足しているため未接続。操作一覧の `partial` 13件は維持し、未照合の分岐に受入の印は付けていない。
