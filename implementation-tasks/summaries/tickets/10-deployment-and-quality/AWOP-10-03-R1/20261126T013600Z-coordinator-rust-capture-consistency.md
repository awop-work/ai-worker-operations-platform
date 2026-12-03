# AWOP-10-03-R1 実行Summary

- Worker: Coordinator
- Attempt: 手動記録
- Outcome: `partial`
- Execution Repository: `control-plane`
- Updated At: 2026-11-26T01:36:00Z

## 実行結果

Worker の取得境界を確認し、旧版の同じ整合点での再読取を追加した。DB と Artifact の識別子、世代、Version、取得 bytes、削除記録を照合する。同じラベルで内容だけが変わった場合や、削除済み Artifact に body がある場合は失敗する。

## 変更Path

- `crates/awop-control-plane/src/backup.rs`
- `crates/awop-control-plane/src/backup_capture.rs`
- `README.md`

## 検証

- 対象テスト3件が成功した。実 bytes の SHA-256、削除記録、欠落・重複・世代違い、再読取中の内容変更を確認した。
- fmt、全ターゲットの Clippy、ライブラリ99件とDB不要のHTTPテスト3件が成功した。

## Follow-up

- 運用サービスで実データを読み出す取得元の接続、別鍵での永続化と復元の通し確認が残る。
