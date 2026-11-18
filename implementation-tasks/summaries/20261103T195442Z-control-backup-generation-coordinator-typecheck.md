# Backup Generation の型検査

- 対象: Backup Generation・Captureの変更を参照するUnit、Integration、Loadの各テスト。
- 結果: 既存のTypeScript設定を使った対象限定の`--noEmit`型検査が成功した。依存関係やリポジトリ内の設定は変更していない。
- 注意点: 対象限定の検査であり、Control Plane全体の型検査や実DBを使う検証ではない。変更内容のレビューと、定数文字列を不要に埋め込む箇所の修正が残る。
