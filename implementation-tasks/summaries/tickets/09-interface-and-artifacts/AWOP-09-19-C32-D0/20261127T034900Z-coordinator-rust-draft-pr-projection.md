# AWOP-09-19-C32-D0 Draft PR URL の表示互換

- Worker: `coordinator`
- Attempt: 手動記録
- Outcome: `completed`
- Execution Repository: `control-plane`
- Updated At: 2026-11-27T03:49:00Z

固定旧版 `26d945574c212d03804845a25b5774eaf7e9a23f` と同じ保存済み Finalizer 結果を使い、Dashboard と Task Detail を比較した。末尾に空のクエリ・フラグメント区切りがある URL で、修正前の Rust は Draft PR を表示しなかった。固定 Protocol が受理する空の区切りを表示時も扱うようにし、保存された URL を維持した。

通常 URL、番号不一致、結果不明の安全停止、値入りクエリ、空の区切りの5ケースで、新旧の HTTP ステータスと JSON が一致した。値入りフラグメント、番号不一致、非 HTTPS、資格情報付き URL を引き続き拒否する。単体の URL 検査と隔離 PostgreSQL の公開応答で確認した。
