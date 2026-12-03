# AWOP-09-08-C1 の Rust プレビュー入力互換

Runner `84ab9b8` の既存プレビューを参照して、Rust の `crates/awop-runner/src/artifacts/preview.rs` を補正した。Media type は旧実装と同じ UTF-16 長と空白・制御文字の判定を使い、日時は JavaScript の有限な ISO 文字列を符号付き年まで受理する。変更はプレビュー時の入力検証と、その回帰テストに限定した。

- 旧ファイルで互換ケース2件の失敗を再現した。修正を適用した作業ツリーで `cargo +stable test --offline --locked -p awop-runner artifacts::preview` を実行し、合成データによる6件が成功した。選択した内容の検査、明示確認と送信の順序、送信結果が不明な場合の扱いも確認した。
- 担当スロットは候補にアクセスできず、変更を適用できなかった。Coordinator が対象の元ファイルを照合してから、検証済み候補を直接適用した。 [担当試行](20261124T142610Z-slot-1-attempt-02.md)
