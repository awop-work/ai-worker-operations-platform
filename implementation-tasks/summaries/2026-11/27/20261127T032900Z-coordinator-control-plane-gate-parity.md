# Control Plane の Map 承認表示と旧形式 Gate の照合

- Worker: `coordinator`
- Attempt: 手動記録
- Outcome: `partial`
- Execution Repository: `control-plane`、`spec`
- Updated At: 2026-11-27T03:29:00Z

固定旧版 `26d945574c212d03804845a25b5774eaf7e9a23f` の検証済み Impact、統合 Evidence、Map Change Set、承認 Gate のデータを隔離 PostgreSQL に作った。旧版の Map 関連リポジトリを使い、Analyzer の出力のみ合成した。旧版と Rust は同じ DB 上の Session と Project 権限を使用した。

- Dashboard と Task Detail の14応答を照合した。担当者、現承認者、Project 内の Task、別 Project の Task 参照など、12応答は HTTP ステータスと JSON が一致。別 Project の Task は404だった。
- 承認担当外の閲覧者について、旧版との2応答の差は Human Gate と Map Change Approval の公開範囲に限定されていた。現行要件 §14.2 は現在の承認者、Task 担当者、未割当 OPEN Gate に対する担当設定権限のある Project Admin に承認詳細を限定するため、Rust の非開示を確認した。[公開範囲の要件](../../../../requirements/09-interface-and-artifacts.md#142-project-dashboard)
- 独立した Human Gate 一覧で、`approverId` に保存された本人宛ての Gate が欠ける差を再現し、修正した。明示的な未割当と曖昧なデータも個別 HTTP 試験で確認した。[修正と試験](../../tickets/09-interface-and-artifacts/AWOP-09-19-C34/20261127T032900Z-coordinator-rust-legacy-human-gate-approver.md)

Browser HTTP の通し試験では、コメント試験が作った簡略な APPROVED の契約も Request 一覧の対象に入り、503となった。同じ隔離 DB でその合成 Request を一覧の対象から外し、Request 一覧と詳細の個別 HTTP 試験を実行した。公開の承認済み Request、本人限定の下書き、他人の Request の拒否、非公開 Evidence の除外を確認した。通し試験全体の成功は未確認。

現時点で残るのは、旧版と未照合の API 条件、通常添付の自動削除に必要な参照解除履歴、固定依存を使う Linux amd64 版の生成。CI、VPS、実 Runner・Web と接続する結合試験は移植後の工程。[直前のローカル記録](20261127T031400Z-coordinator-control-plane-local-reference-and-read-parity.md)
