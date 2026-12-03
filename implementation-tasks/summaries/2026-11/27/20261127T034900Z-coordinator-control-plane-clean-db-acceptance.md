# Control Plane の空 DB 通し試験と互換差の修正

- Worker: `coordinator`
- Attempt: 手動記録
- Outcome: `partial`
- Execution Repository: `control-plane`、`spec`
- Updated At: 2026-11-27T03:49:00Z

migration 79件を適用した空の PostgreSQL を複製し、Browser HTTP の通し試験を最終差分で実行した。Cookie／CSRF、Project 権限、Task 担当変更、Lease、Request、Map、Human Gate、招待、結果の継続と再送など、既存シナリオが最後まで通過した。Rust の通常試験137件、ライブラリの Clippy、整形も通過した。

- Dashboard と Task Detail の Draft PR の表示を固定旧版と照合し、URL 末尾の空区切りの互換差を修正した。Map Change Approval の閲覧範囲は現行要件を適用する。ローカルの操作一覧では両 GET を実装済みへ更新し、全97操作の内訳は実装済み86、部分対応11となった。[Draft PR の確認](../../tickets/09-interface-and-artifacts/AWOP-09-19-C32-D0/20261127T034900Z-coordinator-rust-draft-pr-projection.md) [Map 承認の確認](20261127T032900Z-coordinator-control-plane-gate-parity.md)
- Supervisor の不正な出力を旧版と同じ409で拒否するよう修正し、Gate 解決後の DONE と同一結果の再送を確認した。[Explore 完了の確認](../../tickets/04-workflow/AWOP-04-13-C1/20261127T034900Z-coordinator-rust-explore-supervisor-ingress.md)
- C8 の通常添付削除について、旧版の本番コード全体を検索した。通常保持の処理は呼び出し元が提供する参照状態と解除時刻を受け取る。保持起点を決める呼び出し元と、全参照の最終解除時刻を確定できる保存履歴は見つからなかった。添付保全とバックアップ／復元は検証済み。通常添付の定期削除の候補判定は残る。[添付保全](../../tickets/09-interface-and-artifacts/AWOP-09-08-R2/20261127T031400Z-coordinator-rust-artifact-reference-recovery.md) [バックアップと復元](../../tickets/10-deployment-and-quality/AWOP-10-03-R2/20261127T021952Z-coordinator-rust-local-backup-restore.md)

手元のコンパイル済み依存を使い、OAuth・メール・GitHub 照会の HTTP 型は隔離コピーで合わせた。検証した変更箇所は作業ツリーと一致する。C10 の `cargo fetch --locked --offline` は `rustls 0.23.46` のソースが不足しているため未達。固定依存を使った最新 Linux amd64 の生成、部分対応11操作に残る旧版照合が未完了。CI、VPS、実 Runner・Web と接続する結合試験は移植後の工程。
