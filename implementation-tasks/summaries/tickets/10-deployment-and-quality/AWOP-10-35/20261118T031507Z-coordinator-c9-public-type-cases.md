# Map承認の公開型の追加照合

- Worker: coordinator
- Outcome: 基準版・修正前・現行の型比較を実施。正式な指摘の修正確認は別途判定。
- Execution Repository: web
- Updated At: 2026-11-18T03:15:07Z

## 照合結果

- 各版の実ソースから承認actionと公開submission型の宣言を抽出し、同じ4つの入力をTypeScriptで個別に検査した。型検査済みの一時TypeScriptツールを使用し、製品コードは変更していない。
- RETURN項目を省いた入力、任意項目を含むAPPROVE、任意項目を含むREJECTは、基準版と現行版で受理された。修正前はそれぞれ型エラーとなった。4項目を備えたRETURNは3版すべてで受理された。
- 基準版・修正前・現行のlogic SHA-256はそれぞれ `9f4d6432508a11ba5da814db64daea93f62e493d97a8227a5ebb172ec1fdc693`、`a66a644b915ba1d9d142850ae7b65105afea0ff077f358139afe319eef555b68`、`0c4c6446693104b9df7462c6a88081786c63a7d1dcffb16fd7378779d3760b5b`。

## 留保

- これは実ソースの公開型宣言についての局所コンパイル比較であり、Web全体の型検査、実行時の送信、ブラウザE2Eまたは正式受入を意味しない。
