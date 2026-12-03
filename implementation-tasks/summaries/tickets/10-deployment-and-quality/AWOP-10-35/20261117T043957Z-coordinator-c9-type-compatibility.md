# Map承認の送信型の互換性確認

- Worker: coordinator
- Outcome: requirement discrepancy confirmed; fix decision pending
- Execution Repository: web、spec
- Updated At: 2026-11-17T04:39:57Z

## 調査結果

- C9の正式Ticketは、外部へexportする `MapChangeApprovalSubmission` の差し戻し項目を任意のまま保ち、実行時の検証条件を変えないよう明記している。
- 現行型では、`RETURN` の不足情報、必要作業、Evidence、再提出条件が型上必須になっている。Webはprivate packageであり、現時点で外部利用者の実害は確認していない。
- 同一のTypeScript入力を隔離コピーで比較した。4項目を省いた `RETURN` 型の値は基準版では型検査に成功し、現行版では4項目不足の型エラーになった。基準版と現行版の実装SHA-256はそれぞれ `9f4d6432508a11ba5da814db64daea93f62e493d97a8227a5ebb172ec1fdc693`、`a66a644b915ba1d9d142850ae7b65105afea0ff077f358139afe319eef555b68`。比較入力は両方とも `1bfa7b11cb7784d363b1de30e3b02442f62899c079234ee59d86269fd5ef76f1`。
- 過去の構造整理では、公開型を任意のまま保ち、検証済みの内部Payloadだけを選択肢別にする方針が報告されている。その後のSummaryにはAdapterまで選択肢別型を維持したとあるが、C9の正式Ticketを変更する根拠は確認できていない。

## 留保

- これは型の受理範囲の比較であり、実際に不正な差し戻しを送れることや、既存の画面操作が失敗することを示すものではない。実行時の検証を緩める修正は行っていない。
