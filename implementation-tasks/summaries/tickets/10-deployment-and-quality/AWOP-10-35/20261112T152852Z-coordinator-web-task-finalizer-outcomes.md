# Web Finalizerの応答整理

- 対象: WebのTask Finalizer APIと画面。
- API失敗をエラーメッセージから判定せず、成功値または失敗コードとして画面へ渡す。CSRF検証、403時の非表示、再送防止、変更後の再読込、古い応答の排除を維持した。外部入力の解析失敗は`INVALID_RESPONSE`、API呼び出し自体の例外は`UNAVAILABLE`として扱う。
- 対象35テスト、テスト用TypeScript検査、対象Lint、適用後の差分形式検査が成功。製品用TypeScript検査も実行した。実ブラウザでの確認は最終の横断検証に残る。
