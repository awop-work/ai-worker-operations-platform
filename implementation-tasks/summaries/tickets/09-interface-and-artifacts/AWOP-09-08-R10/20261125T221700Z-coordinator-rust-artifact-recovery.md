# AWOP-09-08-R10 実行Summary

- Worker: Coordinator
- Attempt: 手動記録
- Outcome: `partial`
- Execution Repository: `control-plane`
- Updated At: 2026-11-25T22:17:00Z

## 実行結果

Rust プレビューで、保存途中の Artifact 本体を復元世代、所属Project、永続化済み所有情報から照合する処理を追加した。保存済み Metadata がある本体は保護する。保存されていない本体の回収は容量と内容ダイジェストを照合し、失敗時の翌日再試行と監査を既存テーブルへ保存する。処理は合成環境向けの明示設定で有効になる。

## 変更Path

- `crates/awop-control-plane/src/{artifact_recovery,artifact_volume,artifacts,db,lib,main,runner_session}.rs`
- `README.md`

## 検証

- fmt、clippy、ライブラリ77件、DB不要のHTTPテスト3件が成功した。鍵の更新前に暗号化された本体、不一致を検出したときの保持、すでに回収済みの本体の再試行を合成ファイルで確認した。
- PostgreSQL を使う起動、競合、監査書込みは未実施。

## Follow-up

- 既存の保持 API は参照状態と時刻を入力として受け取る。添付の60日・90日保持を稼働中に確定するには、有効参照と最後の参照消失時刻の取得境界が必要となる。
