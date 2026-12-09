# 依頼の証拠・仕様レビュー・Runnerの移植照合

- Worker: Coordinator
- Outcome: partial
- Execution Repository: spec
- Updated At: 2026-12-02T18:47:49Z

## 実行結果

固定版の旧Control Plane 26d9455 とRust 81a55d6、旧Runner 84ab9b8 とRust f25d5bc を比較。依頼・会話・仕様レビュー・作業ツリー等の11ソースの判定を更新し、未確定は159件から148件に減った。

## 変更と検証

結果を docs/migrations/rust/2026-11-30-parity/request-evidence-and-runner-comparison.md と6つの条件表に保存した。依頼・会話・証拠の112条件、一覧に使う保存行の27条件、仕様レビュー選択9条件、Runnerの84条件を比較。旧版の内部入力144条件と範囲拡張12条件は、製品の呼出元と区別して記録した。

## 所見と引継ぎ

証拠のJSONキーの長さと再送時の仕様レビュー選択に差が出た。後者のHTTP経由の結果は未確認。実装子の提案時に親の一部作業を継続できたのは旧Supervisorに提案機能を組み込んだ場合。残るControl Plane 125ソース、Runner 23ソースは未確定ソースの台帳から参照できる。
