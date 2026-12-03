# Control PlaneのMap・Finalizerエラー

- Map Nodeの状態検証とFinalizer Commitの入力検証から独自エラー生成を外し、標準の `Error` を直接送出する。Mapの識別子変更と自動Commit無効の判定は、本番の呼び出し先も更新して維持した。
- 対象の型検査、Lint、関連58件のユニット・モック統合テスト、差分チェックが成功。自動Commit無効時に後続処理と外部操作が実行されないケースも追加した。
- 実DBを使うFinalizer統合テストは型検査のみで、実行していない。
