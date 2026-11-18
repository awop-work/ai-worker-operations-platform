# Runner受領条件とQueue入力の整理

- RunnerのProject・Repository・所有者・状態の照合と実行枠の検査を分け、QueueはTaskの識別子・状態・保留・依存を個別に検査する。
- 関連Unitと変更前後比較の計24件、型検査、ESLint、差分チェックが成功。Runner状態、実行枠の境界値、FIFOと拒否時の読み取り順を比較した。
- 実DBの受領・競合検証は最終段階に残る。
