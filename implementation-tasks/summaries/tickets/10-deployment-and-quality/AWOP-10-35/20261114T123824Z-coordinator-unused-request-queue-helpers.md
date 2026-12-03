# Request と Queue の未使用関数

- 呼び出しのない Request の状態確認・再承認判定と Queue の Project ID 変換の薄い補助関数を削除した。現行の状態遷移・再承認・Queue 判定と使用中のエラー処理は維持した。
- Request の Clarifying、再承認、Queue の FIFO・競合判定の関連ユニットテスト 50 件、対象 Lint、参照検索、差分検査が成功した。全体の型検査は最終横断確認にまとめる。
