# Task transport のエラー処理整理

- Protocol の独自エラー生成を廃止し、標準の `Error` を直接生成するよう変更した。HTTP入力エラーとその他の障害を区別するため、発行元の識別は維持した。公開エラー型と生成関数の削除は利用者の指示に従った。
- Protocol 217件、Runner 38件、Control Plane 23件の対象テスト、型検査・パッケージ検証が成功した。Protocol の `git diff --check` も成功した。
- Protocol を再ビルドし、Control Plane・Runner・Web のローカル依存を更新した。
- 読み取りレビューでは今回の変更による認証・HTTP分類の回帰は見つからなかった。既存の一部入力検証と内部障害の分類は変更していない。実DB integration はコンパイルのみで未実行。
