# Control Plane の添付保持と旧版表示の照合

- Worker: `coordinator`
- Attempt: 手動記録
- Outcome: `partial`
- Execution Repository: `control-plane`、`spec`
- Updated At: 2026-11-27T03:14:00Z

- C2・C5・C7。固定旧版 `26d945574c212d03804845a25b5774eaf7e9a23f` の Dashboard 結合試験データを隔離 PostgreSQL に投入し、実 HTTP 入口の Dashboard と Task Detail を照合した。担当者／承認者別に Queue、Task Group、取消進捗、Gate、添付と検証結果があるケース、および現在の Map と Evidence があるケースの計6応答で HTTP 200 と JSON が一致した。非公開の添付とその Evidence は旧版・Rust とも公開応答に含まれなかった。
- C8・C9。証明できる有効参照が戻ったときに添付の削除予定と古い保持起点を取り消す処理を既存の Worker に接続した。隔離 PostgreSQL で3件の保持試験が通過した。[添付保持の詳細](../../tickets/09-interface-and-artifacts/AWOP-09-08-R2/20261127T031400Z-coordinator-rust-artifact-reference-recovery.md)
- C1・C10。Rust の通常試験137件、ライブラリの Clippy、整形、現行処理を含む macOS 用のローカル起動、Health、97操作の一覧、正常停止が通過した。手元のコンパイル済み依存を使用した。隔離コピーの OAuth・メール・GitHub 照会でのみ依存由来の HTTP 型を合わせた。手元にあった5種類の reqwest コンパイル済みライブラリでも、作業ツリーそのままでは依存の型またはメタデータが一致しなかった。

残るローカル項目は通常添付の自動削除の候補選定、13操作のうち未照合の条件、最新版 Linux amd64 配布物の再生成。固定依存の `rustls 0.23.46` などがローカルに揃っておらず、固定版の生成物は検証できていない。CI、VPS、実 Runner・Web との結合試験は今回の範囲外。[ローカル残作業一覧](20261127T014012Z-coordinator-control-plane-local-remaining.md) [直前の回帰結果](20261127T024516Z-coordinator-control-plane-parity-regression.md)
